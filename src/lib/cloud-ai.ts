import { z } from "zod";

// Disattivato finché non viene abilitato esplicitamente un piano gratuito.
// Nessun recupero di note, archivio, credenziali utente o allegati.
export function external() {
  if (
    process.env.AI_FREE_PROVIDER === "cloudflare" &&
    process.env.CF_AI_TOKEN &&
    /^[0-9a-f]{32}$/.test(process.env.CF_AI_ACCOUNT || "")
  )
    return "cloudflare";
  if (process.env.AI_FREE_PROVIDER === "groq" && process.env.GROQ_API_KEY)
    return "groq";
  return undefined;
}
const job = z
  .object({
    id: z.enum(["cloudflare", "groq"]),
    consent: z.literal(true),
    system: z.string().max(600),
    prompt: z.string().min(1).max(5000),
    tokens: z.number().int().min(1).max(300),
  })
  .strict();
export async function complete(raw: unknown) {
  const input = job.parse(raw);
  if (input.id !== external()) return { status: 403 };
  const cf = input.id === "cloudflare";
  const endpoint = cf
    ? "https://api.cloudflare.com/client/v4/accounts/" +
      process.env.CF_AI_ACCOUNT +
      "/ai/run/@cf/qwen/qwen3.8-27b"
    : "https://api.groq.com/openai/v1/chat/completions";
  const key = cf ? process.env.CF_AI_TOKEN : process.env.GROQ_API_KEY;
  try {
    const r = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(42000),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify({
        ...(cf
          ? { chat_template_kwargs: { enable_thinking: false } }
          : { model: "qwen/qwen3.8-27b", reasoning_effort: "none" }),
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.prompt },
        ],
        max_tokens: input.tokens,
        temperature: 0.2,
      }),
    });
    if (!r.ok) return { status: r.status === 429 ? 429 : 503 };
    const body = await r.json();
    const text = cf
      ? (body.result?.response ?? body.result?.choices?.[0]?.message?.content)
      : body.choices?.[0]?.message?.content;
    if (typeof text === "string" && text.trim())
      return { status: 200, text: text.slice(0, 3500) };
  } catch {}
  return { status: 503 };
}
