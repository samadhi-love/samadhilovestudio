// The AI providers, behind one small switch, so the library never depends on any one company.
//   Thinking (answers): Anthropic's Claude. Search by meaning: Voyage AI embeddings.
// Keys live only in Replit Secrets (ANTHROPIC_API_KEY, VOYAGE_API_KEY) and never leave the server.
// Model names can be changed in Secrets without touching the code (GUIDE_MODEL_FAST, GUIDE_MODEL_DEEP, EMBED_MODEL).

export const models = {
  fast: () => process.env.GUIDE_MODEL_FAST || "claude-haiku-5-5",
  deep: () => process.env.GUIDE_MODEL_DEEP || "claude-sonnet-5-5",
  embed: () => process.env.EMBED_MODEL || "voyage-4",
};
export const EMBED_DIMS = 512;

// US dollars per million tokens, from the providers' published prices (Dec 3, 2026). Used to count spending.
const PRICES = {
  "claude-haiku-5-5": { in: 0.10, out: 0.50, cacheRead: 0.01 },
  "claude-sonnet-5-5": { in: 2, out: 10, cacheRead: 0.10 },
  "claude-opus-5-5": { in: 4, out: 20, cacheRead: 0.20 },
  "voyage-4": { in: 0.06 },
};
export function costOf(model, { input = 0, output = 0, cacheRead = 0, cacheWrite = 0 } = {}) {
  const p = PRICES[model] || PRICES["claude-sonnet-5-5"];
  return (input * p.in + cacheWrite * p.in * 1.25 + cacheRead * (p.cacheRead ?? p.in * 0.1) + output * (p.out || 0)) / 1e6;
}

export const keys = { anthropic: () => process.env.ANTHROPIC_API_KEY || "", voyage: () => process.env.VOYAGE_API_KEY || "" };

class ProviderError extends Error {
  constructor(provider, status, message) { super(message); this.provider = provider; this.status = status; }
}
export { ProviderError };

async function failText(res) {
  try { const j = await res.json(); return j?.error?.message || j?.detail || JSON.stringify(j).slice(0, 200); } catch { return `HTTP ${res.status}`; }
}

// ---------- Voyage AI: search by meaning ----------
// Keys made at voyageai.com use api.voyageai.com; keys made in MongoDB Atlas use ai.mongodb.com. Both are tried.
const VOYAGE_HOSTS = () => (process.env.VOYAGE_BASE_URL ? [process.env.VOYAGE_BASE_URL] : ["https://api.voyageai.com/v1", "https://ai.mongodb.com/v1"]);
let voyageHost = null;

export async function embed(texts, inputType) {
  const key = keys.voyage();
  if (!key) throw new ProviderError("voyage", 0, "The Voyage AI key is not in Replit Secrets yet (VOYAGE_API_KEY).");
  const body = JSON.stringify({ input: texts, model: models.embed(), input_type: inputType, output_dimension: EMBED_DIMS });
  const hosts = voyageHost ? [voyageHost] : VOYAGE_HOSTS();
  let last;
  for (const host of hosts) {
    const res = await fetch(`${host}/embeddings`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body, signal: AbortSignal.timeout(60_000) });
    if (res.ok) {
      voyageHost = host;
      const j = await res.json();
      const vectors = [...j.data].sort((a, b) => a.index - b.index).map((d) => d.embedding);
      return { vectors, tokens: j.usage?.total_tokens || 0, model: models.embed() };
    }
    last = new ProviderError("voyage", res.status, `Voyage AI: ${await failText(res)}`);
    if (![401, 403, 404].includes(res.status)) break; // only a key or address problem is worth trying the other address
  }
  throw last;
}

// ---------- Anthropic: the guide's answers, streamed word by word ----------
// onText(text) receives each piece of the answer as it arrives. Returns the full text and the token counts.
export async function streamAnswer({ model, system, messages, maxTokens = 1200, onText }) {
  const key = keys.anthropic();
  if (!key) throw new ProviderError("anthropic", 0, "The Anthropic key is not in Replit Secrets yet (ANTHROPIC_API_KEY).");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, messages, stream: true }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok || !res.body) throw new ProviderError("anthropic", res.status, `Anthropic: ${await failText(res)}`);
  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  let text = "", buffer = "", stop = "";
  const decoder = new TextDecoder();
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let nl;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      let ev;
      try { ev = JSON.parse(line.slice(5)); } catch { continue; }
      if (ev.type === "message_start") {
        const u = ev.message?.usage || {};
        usage.input = u.input_tokens || 0; usage.cacheRead = u.cache_read_input_tokens || 0; usage.cacheWrite = u.cache_creation_input_tokens || 0;
        usage.output = u.output_tokens || 0;
      } else if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") {
        text += ev.delta.text;
        await onText?.(ev.delta.text);
      } else if (ev.type === "message_delta") {
        if (ev.usage?.output_tokens != null) usage.output = ev.usage.output_tokens;
        if (ev.delta?.stop_reason) stop = ev.delta.stop_reason;
      } else if (ev.type === "error") {
        throw new ProviderError("anthropic", 500, `Anthropic: ${ev.error?.message || "stream error"}`);
      }
    }
  }
  return { text, usage, stop, model };
}
