import { streamJSON } from "@/lib/codec";
import { manage } from "@/lib/keys";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  age,
  config,
  identify,
  issueChallenge,
  familyAccess,
} from "@/lib/access";
import { begin, current, revoke } from "@/lib/sessions";
import { load, read, save, Conflict, local, capacity } from "@/lib/storage";
import { editEntry, entry } from "@/lib/library-admin";
import { project } from "@/lib/schema";
export const runtime = "nodejs";
export const maxDuration = 240;
const cookie = process.env.VERCEL ? "__Host-lettura" : "lettura";
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (s: string, status = 400) => json({ error: s }, status);
const rates = new Map<string, { n: number; end: number }>();
function limited(key: string, n: number, ms = 60000) {
  const now = Date.now();
  if (rates.size > 4096)
    for (const [k, v] of rates) if (v.end < now) rates.delete(k);
  let val = rates.get(key);
  if (!val || val.end <= now) {
    val = { n: 0, end: now + ms };
    rates.set(key, val);
  }
  return ++val.n > n;
}
async function handle(req: NextRequest) {
  const act = req.nextUrl.pathname.split("/").pop()!;
  const post = req.method === "POST";
  const origin = req.headers.get("origin");
  const scheme = process.env.VERCEL ? "https:" : req.nextUrl.protocol;
  if (
    post &&
    (req.headers.get("x-biblioteca") !== "1" ||
      (origin !== null && origin !== scheme + "//" + req.headers.get("host")) ||
      req.headers.get("sec-fetch-site") === "cross-site")
  )
    return fail("Origine non valida.", 403);
  if (Number(req.headers.get("content-length")) > 3800000)
    return fail("File troppo grande.", 413);
  if (
    !process.env.FAMILY_CONFIG ||
    (process.env.VERCEL && process.env.VERCEL_ENV !== "production")
  )
    return fail("Accessi non ancora configurati.", 503);
  const credential = req.cookies.get(cookie)?.value;
  const challengeCookie = cookie + "-accesso";
  const opts = {
    secure: !!process.env.VERCEL,
    httpOnly: true,
    sameSite: "strict" as const,
    path: "/",
  };
  if (post && act === "challenge") {
    if (limited("challenge:" + (req.headers.get("x-real-ip") || "local"), 24))
      return fail("Attendi un minuto e riprova.", 429);
    const { nonce, ticket } = issueChallenge();
    const reply = json({ nonce, familySalt: familyAccess()?.salt });
    reply.cookies.set(challengeCookie, ticket, { ...opts, maxAge: 90 });
    return reply;
  }
  if (post && ["login", "logout"].includes(act)) {
    const logout = act === "logout";
    if (
      !logout &&
      limited("access:" + (req.headers.get("x-real-ip") || "local"), 12)
    )
      return fail("Troppi tentativi. Attendi un minuto.", 429);
    const form = logout
      ? null
      : z
          .object({
            nonce: z.string().length(64),
            proof: z.string().length(64),
            family: z.boolean().optional(),
          })
          .strict()
          .parse(await req.json());
    const ticket = req.cookies.get(challengeCookie)?.value || "";
    const user = form
      ? identify(form.nonce, form.proof, ticket, form.family)
      : -1;
    const session =
      form && user >= 0 ? await begin(user, form.nonce, ticket) : undefined;
    if (logout) await revoke(credential);
    const res =
      !logout && !session
        ? fail("Controlla il codice di accesso.", 401)
        : json({ ok: true });
    res.cookies.set(challengeCookie, "", { ...opts, maxAge: 0 });
    if (!logout && !session) return res;
    res.cookies.set(cookie, session || "", {
      secure: !!process.env.VERCEL,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: logout ? 0 : age,
    });
    return res;
  }
  const user = await current(credential);
  if (user < 0) {
    const response = fail("Accedi alla biblioteca.", 401);
    if (act === "library" && !post && familyAccess())
      response.headers.set("X-Biblioteca-Famiglia", "1");
    return response;
  }
  if (post && limited("write" + user, 75))
    return fail("Attendi un minuto e riprova.", 429);

  if (act === "storage-status" && !post) {
    if (user !== 0) return fail("Solo amministratore.", 403);
    return json(await capacity());
  }
  if (act === "entry" && (user !== 0 || !post))
    return fail("Solo amministratore.", 403);
  if (act === "gemini") {
    if (user !== 0) return fail("Solo amministratore.", 403);
    if (post && limited("keys", 6)) return fail("Attendi un minuto.", 429);
    return json(await manage(post ? await req.json() : { op: "status" }));
  }
  if (act === "voice-settings") {
    if (user !== 0) return fail("Solo amministratore.", 403);
    if (post && limited("voice-settings", 6))
      return fail("Attendi un minuto.", 429);
    const { voiceSettings } = await import("@/lib/voice-key");
    const input = post ? await req.json() : { op: "status" };
    try {
      return json(await voiceSettings(input));
    } catch {
      return fail(
        "Operazione non riuscita. Verifica la chiave e il piano Free.",
        422,
      );
    }
  }
  if (act === "file" && !post) {
    const name = req.nextUrl.searchParams.get("id") || "";
    if (!/^[a-f0-9]{64}\.jpg$/.test(name)) return fail("File non valido.");
    const item = await read(name);
    return item
      ? new Response(new Uint8Array(item.data), {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "private, no-store",
          },
        })
      : fail("Copertina assente.", 404);
  }
  if (!(
    (act === "library" && !post) ||
    (act === "opened" && post && user === 1) ||
    (act === "entry" && post && user === 0) ||
    (act === "audio" && post)
  ))
    return fail("Risorsa non disponibile.", 404);
  const { db, etag } = await load();
  if (act === "entry") {
    const result = editEntry(db, entry.parse(await req.json()));
    if (result === "revision")
      return fail("La biblioteca è cambiata. Ricarica prima di salvare.", 409);
    if (result === "duplicate") return fail("Il libro è già presente.", 409);
    if (result === "edition")
      return fail("Crea una scheda separata per un’altra edizione.", 409);
    if (result === "missing") return fail("Scheda assente.", 404);
    if (result === "full") return fail("Catalogo pieno.", 413);
    if (result === "title") return fail("Controlla il titolo.", 400);
    if (result === "written") await save(db, etag);
  }
  if (act === "audio") {
    const { id, voice } = z
      .object({
        id: z.union([z.uuid(), z.literal("prova")]),
        voice: z.enum(["nicola", "mespeak", "eleven"]).default("nicola"),
      })
      .strict()
      .parse(await req.json());
    const script =
      id === "prova" && user === 0
        ? "La biblioteca è un luogo per leggere, ascoltare e scoprire nuove idee."
        : db.books.find((b) => b.id === id)?.essay?.script;
    if (!script) return fail("Copione ancora da pubblicare.", 404);
    if (limited("voice" + user, 5))
      return fail("Attendi un minuto prima di generare un altro audio.", 429);
    let data: Buffer;
    try {
      if (voice === "mespeak") {
        const { mp3 } = await import("@/lib/voice");
        data = mp3(script);
      } else if (voice === "eleven") {
        const { externalVoice } = await import("@/lib/voice-key");
        data = await externalVoice(script);
      } else {
        const { nicola } = await import("@/lib/nicola");
        data = await nicola(script);
      }
    } catch {
      return fail(
        "Voce non disponibile. Riprova o scegli una voce alternativa.",
        503,
      );
    }
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, no-store",
        "Content-Length": String(data.byteLength),
      },
    });
  }
  if (act === "opened" && user === 1 && !db.profiles[1].opened) {
    db.profiles[1].opened = true;
    db.rev++;
    await save(db, etag);
  }
  const { me } = project(db, user);
  return streamJSON({
    user,
    rev: db.rev,
    me: { opened: me.opened },
    gift: user === 1 && !me.opened ? config().gift : "",
    local,
    books: db.books.map(
      ({
        id,
        title,
        original,
        alias,
        reference,
        author,
        isbn,
        year,
        pages,
        publisher,
        category,
        cover,
        essay,
        extension,
        guide,
        summary,
      }) => ({
        id,
        title,
        original,
        alias,
        reference,
        author,
        isbn,
        year,
        pages,
        publisher,
        category,
        cover,
        essay,
        extension,
        guide:
          essay || !guide
            ? undefined
            : {
                description: guide.description,
                deep: guide.deep,
                why: guide.why,
                sources: guide.sources,
              },
        summary:
          essay || guide || title.includes("\uFFFD") ? undefined : summary,
      }),
    ),
  });
}
async function safe(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    if (e instanceof Conflict)
      return fail("La biblioteca è cambiata. Ricarica prima di salvare.", 409);
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return fail("Dati incompleti o troppo lunghi.");
    if (e instanceof Error && e.message === "Capienza")
      return fail("Catalogo pieno. Esegui un backup.", 413);
    return fail("Archivio non raggiungibile. Riprova tra poco.", 503);
  }
}
export { safe as GET, safe as POST };
