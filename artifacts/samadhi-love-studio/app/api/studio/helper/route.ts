import { privateWorkspace } from "../../../studio-access";
import { serverStorage as env } from "../../../server/storage";
import { privateHeaders } from "../store";
import { readBoundedText, recoverableRoute } from "../request-errors";
import { hasExplicitWords, cleanWordsMessage } from "../../../clean-content";
import { actionFromTool, cleanConversation, defaultReplyFor, helperDailyLimit, helperModel, helperSystemPrompt, helperTools, usageKey, type HelperAction, type HelperReply } from "../../../helper/helper-core";

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: privateHeaders });
const helperKey = () => (env as Cloudflare.Env & { ANTHROPIC_API_KEY?: string }).ANTHROPIC_API_KEY?.trim() || "";

async function usedToday(owner: string) {
  const saved = await env.BUCKET?.get(usageKey(owner));
  const value = saved ? await saved.json<{ count?: unknown }>().catch(() => null) : null;
  return typeof value?.count === "number" && value.count >= 0 ? value.count : 0;
}
async function countMessage(owner: string, count: number) {
  await env.BUCKET?.put(usageKey(owner), JSON.stringify({ count }), { httpMetadata: { contentType: "application/json" } });
}

/** Is the Helper switched on, and how many messages are left today? */
export const GET = recoverableRoute(async () => {
  const owner = (await privateWorkspace())?.id;
  if (!owner) return reply({ error: "Sign in to use Helper." }, 401);
  return reply({ available: !!helperKey(), remaining: Math.max(0, helperDailyLimit - await usedToday(owner)), limit: helperDailyLimit });
}, "Helper could not load.");

export const POST = recoverableRoute(async (request: Request) => {
  const owner = (await privateWorkspace())?.id;
  if (!owner) return reply({ error: "Sign in to use Helper." }, 401);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({ error: "Open the Studio directly to use Helper." }, 403);
  if (request.headers.get("X-Studio-Workspace") !== owner) return reply({ error: "Your signed-in account changed. Reload the page." }, 409);
  const key = helperKey();
  if (!key) return reply({ error: "Helper isn't switched on yet." }, 503);
  const input = JSON.parse(await readBoundedText(request, 60000));
  const messages = cleanConversation(input?.messages);
  if (!messages) return reply({ error: "Type a message for Helper." }, 400);
  const latest = messages[messages.length - 1].content;
  if (hasExplicitWords(latest)) return reply({ error: cleanWordsMessage }, 422);
  const used = await usedToday(owner);
  if (used >= helperDailyLimit) return reply({ error: `You've used today's ${helperDailyLimit} Helper messages. Helper is back tomorrow.`, remaining: 0 }, 429);
  await countMessage(owner, used + 1);
  const screen = typeof input?.screen === "string" ? input.screen.replace(/[^\w -]/g, "").slice(0, 40) : "";

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: helperModel, max_tokens: 1800, system: helperSystemPrompt(screen), tools: helperTools, messages }),
    signal: AbortSignal.timeout(45000),
  }).catch(() => null);
  if (!response?.ok) {
    console.error(JSON.stringify({ level: "warn", event: "helper.provider", status: response?.status ?? 0 }));
    return reply({ error: "Helper couldn't answer just now. Try again in a moment.", remaining: Math.max(0, helperDailyLimit - used - 1) }, 502);
  }
  const data = await response.json().catch(() => null) as { content?: { type: string; text?: string; name?: string; input?: unknown }[] } | null;
  let words = "", action: HelperAction | undefined;
  for (const block of data?.content ?? []) {
    if (block.type === "text" && block.text) words += (words ? "\n" : "") + block.text;
    if (block.type === "tool_use" && !action) action = actionFromTool(block.name, block.input);
  }
  if (action?.kind === "create" && hasExplicitWords(action.title ?? "", action.idea, action.lyrics ?? "")) action = undefined;
  const body: HelperReply = { reply: (words.trim() || (action ? defaultReplyFor(action) : "Sorry, I didn't catch that. Could you say it another way?")).slice(0, 4000), remaining: Math.max(0, helperDailyLimit - used - 1) };
  if (action) body.action = action;
  return reply(body);
}, "Helper couldn't answer just now.");
