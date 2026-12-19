import { privateWorkspace } from "../../../studio-access";
import { serverStorage as env } from "../../../server/storage";
import { privateHeaders } from "../store";
import { readBoundedText, recoverableRoute } from "../request-errors";
import { hasExplicitWords, cleanWordsMessage } from "../../../clean-content";
import { helperDailyLimit, usageKey } from "../../../helper/helper-core";
import { directorMaxIdea, directorModel, directorSystemPrompt, directorTool, planFromTool, type DirectorReply } from "../../../helper/director-core";

/**
 * Creative Director (Dec 19 2026): one idea → a plan for the song and its video.
 * Same rules as Helper: signed in, same-origin, counted against Helper's daily messages, one provider
 * call per press, never retried by the server, and it only returns a plan — nothing is made or charged.
 */
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: privateHeaders });
const key = () => (env as Cloudflare.Env & { ANTHROPIC_API_KEY?: string }).ANTHROPIC_API_KEY?.trim() || "";

async function usedToday(owner: string) {
  const saved = await env.BUCKET?.get(usageKey(owner));
  const value = saved ? await saved.json<{ count?: unknown }>().catch(() => null) : null;
  return typeof value?.count === "number" && value.count >= 0 ? value.count : 0;
}

export const POST = recoverableRoute(async (request: Request) => {
  const owner = (await privateWorkspace())?.id;
  if (!owner) return reply({ error: "Sign in to plan with the Creative Director." }, 401);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({ error: "Open the Studio directly to plan." }, 403);
  if (request.headers.get("X-Studio-Workspace") !== owner) return reply({ error: "Your signed-in account changed. Reload the page." }, 409);
  const apiKey = key();
  if (!apiKey) return reply({ error: "The Creative Director isn't switched on yet." }, 503);
  const input = JSON.parse(await readBoundedText(request, 8000));
  const idea = typeof input?.idea === "string" ? input.idea.replace(/\u0000/g, "").trim().slice(0, directorMaxIdea) : "";
  if (idea.length < 3) return reply({ error: "Tell me your idea in a few words." }, 400);
  if (hasExplicitWords(idea)) return reply({ error: cleanWordsMessage }, 422);
  const used = await usedToday(owner);
  if (used >= helperDailyLimit) return reply({ error: `You've used today's ${helperDailyLimit} Helper messages. Planning is back tomorrow.`, remaining: 0 }, 429);
  await env.BUCKET?.put(usageKey(owner), JSON.stringify({ count: used + 1 }), { httpMetadata: { contentType: "application/json" } });
  const remaining = Math.max(0, helperDailyLimit - used - 1);

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: directorModel, max_tokens: 2000, system: directorSystemPrompt(),
      // Newer Claude models reject a forced tool_choice ("tool"/"any") with a 400 — found live on 19 Dec 2026. The prompt requires the tool instead.
      tools: [directorTool], tool_choice: { type: "auto" },
      messages: [{ role: "user", content: `My idea: ${idea}` }],
    }),
    signal: AbortSignal.timeout(60000),
  }).catch(() => null);
  if (!response?.ok) {
    console.error(JSON.stringify({ level: "warn", event: "director.provider", status: response?.status ?? 0 }));
    return reply({ error: "The Creative Director couldn't plan just now. Try again in a moment.", remaining }, 502);
  }
  const data = await response.json().catch(() => null) as { content?: { type: string; name?: string; input?: unknown }[] } | null;
  const block = data?.content?.find(b => b.type === "tool_use");
  const plan = block ? planFromTool(block.name, block.input) : undefined;
  if (!plan) {
    console.error(JSON.stringify({ level: "warn", event: "director.unusable-plan" }));
    return reply({ error: "The plan came back incomplete. Try again, or add a little more detail to your idea.", remaining }, 502);
  }
  if (hasExplicitWords(plan.song.title ?? "", plan.song.idea, plan.video.choice.story, plan.summary)) return reply({ error: cleanWordsMessage, remaining }, 422);
  const body: DirectorReply = { plan, remaining };
  return reply(body);
}, "The Creative Director couldn't plan just now.");
