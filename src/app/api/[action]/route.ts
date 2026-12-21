import { unpack, streamJSON } from "@/lib/codec";
import { external, complete } from "@/lib/cloud-ai";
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
import { load, read, save, asset, Conflict, local } from "@/lib/storage";
import { project, view } from "@/lib/schema";
import { dialogue, script, isbn } from "@/lib/reading";
export const runtime = "nodejs";
export const maxDuration = 60;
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
const headers = {
  "User-Agent":
    "BibliotecaDiFamiglia/1.0 (https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai)",
};
async function catalog(q: string) {
  const code = isbn(q);
  const query = code ? "isbn=" + code : "q=" + encodeURIComponent(q);
  const r = await fetch(
    "https://openlibrary.org/search.json?" +
      query +
      "&limit=5&fields=key,title,author_name,first_publish_year",
    { headers, signal: AbortSignal.timeout(8500), next: { revalidate: 86400 } },
  );
  if (!r.ok) throw Error("catalogo");
  const data = z
    .object({
      docs: z.array(
        z.object({
          key: z.string().regex(/^\/works\/OL\d+W$/),
          title: z.string(),
          author_name: z.array(z.string()).optional(),
        }),
      ),
    })
    .parse(await r.json());
  const matches = data.docs.map((x) => ({
    title: x.title.slice(0, 340),
    author: (x.author_name || []).slice(0, 2).join(", ").slice(0, 340),
    isbn: code,
    source: "https://openlibrary.org" + x.key,
    work: x.key,
    publisher: "",
    year: "",
    pages: "",
  }));
  if (code && matches.length === 1) {
    const res = await fetch("https://openlibrary.org/isbn/" + code + ".json", {
      headers,
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 86400 },
    }).catch(() => null);
    if (res?.ok) {
      const e = await res.json();
      Object.assign(matches[0], {
        publisher: String(e.publishers?.[0] || "").slice(0, 300),
        year: String(e.publish_date || "").slice(0, 60),
        pages: String(e.number_of_pages || ""),
        source: "https://openlibrary.org/isbn/" + code,
      });
    }
  }
  return matches;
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
  if (act === "generate" && post) {
    if (!external()) return fail("Servizio non attivo.", 403);
    if (limited("ai", 8)) return fail("Attendi un minuto.", 429);
    const result = await complete(await req.json());
    return result.text
      ? json({ text: result.text })
      : fail("Servizio non disponibile.", result.status);
  }
  if (act === "description" && post) {
    const work = z
      .string()
      .regex(/^\/works\/OL\d{1,13}W$/)
      .parse((await req.json()).work);
    if (limited("description", 1, 1100))
      return fail("Attendi due secondi e riprova.", 429);
    try {
      const response = await fetch("https://openlibrary.org" + work + ".json", {
        headers,
        signal: AbortSignal.timeout(6200),
        next: { revalidate: 86400 },
      });
      if (!response.ok) return json({ description: "" });
      const doc = await response.json();
      const raw =
        typeof doc.description === "string"
          ? doc.description
          : doc.description?.value;
      const description =
        typeof raw === "string"
          ? raw
              .replace(/<[^>]*>/g, "")
              .trim()
              .slice(0, 3200)
          : "";
      return json({ description });
    } catch {
      return json({ description: "" });
    }
  }
  if (act === "catalog" && post) {
    const q = z
      .string()
      .trim()
      .min(2)
      .max(130)
      .parse((await req.json()).q);
    if (limited("catalog", 1, 1100))
      return fail("Attendi due secondi e riprova.", 429);
    try {
      return json(await catalog(q));
    } catch {
      return fail(
        "Catalogo esterno non raggiungibile. Puoi salvare i dati disponibili.",
        503,
      );
    }
  }
  if (act === "restore-audio" && post) {
    const bytes = Buffer.from(await req.arrayBuffer());
    if (
      bytes.length > 2500000 ||
      bytes.length < 12 ||
      bytes[0] !== 255 ||
      (bytes[1] & 224) !== 224
    )
      return fail("Traccia non valida.");
    return json({ id: await asset(bytes, "mp3") });
  }
  if (act === "cover" && post) {
    const bytes = Buffer.from(await req.arrayBuffer());
    if (
      bytes.length > 950000 ||
      bytes.length < 12 ||
      bytes.readUInt16BE() !== 0xffd8 ||
      bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
    )
      return fail("Serve una copertina JPEG entro 950 kB.");
    return json({ id: await asset(bytes, "jpg") });
  }
  if (act === "file" && !post) {
    const name = req.nextUrl.searchParams.get("id") || "";
    if (!/^[a-f0-9]{64}\.(jpg|mp3)$/.test(name))
      return fail("File non valido.");
    const res = await read(name);
    if (!res) return fail("File non trovato.", 404);
    const n = res.data.length;
    const requestRange = req.headers.get("range");
    const range = requestRange?.match(/^bytes=(\d*)-(\d*)$/);
    const suffix = range?.[1] === "";
    const start = suffix
        ? Math.max(0, n - Number(range?.[2]))
        : Number(range?.[1] || 0),
      end = suffix ? n - 1 : Math.min(n - 1, Number(range?.[2] || n - 1));
    if ((requestRange !== null && !range) || start >= n || end < start)
      return new Response(null, {
        status: 416,
        headers: {
          "Content-Range": "bytes */" + n,
          "Cache-Control": "private, no-store",
        },
      });
    return new Response(new Uint8Array(res.data.subarray(start, end + 1)), {
      status: range ? 206 : 200,
      headers: {
        "Content-Type": name.endsWith("mp3") ? "audio/mpeg" : "image/jpeg",
        "Cache-Control": "private, no-store",
        "Accept-Ranges": "bytes",
        "Content-Length": String(end - start + 1),
        ...(range
          ? { "Content-Range": "bytes " + start + "-" + end + "/" + n }
          : {}),
      },
    });
  }
  if (act === "status" && !post && user === 0) {
    if (local) return json({ local: true });
    const { list } = await import("@vercel/blob");
    let bytes = 0,
      count = 0,
      cursor: string | undefined;
    do {
      const result = await list({ cursor, limit: 1000 });
      for (const x of result.blobs) {
        bytes += x.size;
        count++;
      }
      cursor = result.cursor;
    } while (cursor);
    return json({ bytes, count });
  }
  if (act === "opened" && (user !== 1 || !post))
    return fail("Risorsa non disponibile.", 404);
  if (act !== "library" && act !== "audio" && act !== "opened")
    return fail("Risorsa non disponibile.", 404);
  const { db, etag } = await load();
  const settings = config();
  const names =
    user === 2
      ? ["Lettore 1", "Lettore 2", "Famiglia"]
      : [...settings.names, "Famiglia"];
  const gift = user === 2 ? "" : settings.gift;
  if (
    act === "library" &&
    !post &&
    req.headers.get("x-biblioteca-versione") === user + "." + db.rev
  )
    return new Response(null, {
      status: 204,
      headers: {
        "Cache-Control": "private, no-store",
        Vary: "Cookie, X-Biblioteca-Versione",
      },
    });
  // La conferma usa la versione corrente sul server. Una modifica avvenuta
  // durante la lettura della dedica non deve sovrascrivere il profilo.
  if (act === "opened" && !db.profiles[user].opened) {
    db.profiles[user].opened = true;
    db.rev++;
    await save(db, etag);
  }
  if ((act === "library" && !post) || act === "opened")
    return streamJSON({
      ...project(db, user),
      user,
      names,
      gift,
      local,
      remote: external(),
    });
  if (!post) return fail("Metodo non valido.", 405);
  let data;
  if (
    act === "library" &&
    req.headers.get("content-type") === "application/gzip"
  ) {
    try {
      const bytes = Buffer.from(await req.arrayBuffer());
      if (bytes.length > 3800000)
        return fail("Caricamento troppo grande.", 413);
      data = unpack(bytes);
    } catch {
      return fail("Archivio compresso non valido.", 400);
    }
  } else data = await req.json();
  if (data?.rev !== db.rev) throw new Conflict();
  if (data.user !== user)
    return fail("Il profilo è cambiato. Accedi di nuovo.", 403);
  if (act === "audio") {
    const b = db.books.find((x) => x.id === data.id);
    if (!b) return fail("Scheda assente.", 404);
    if (!b.audio) {
      const { mp3 } = await import("@/lib/voice");
      const buf = mp3(script(b));
      b.audio = await asset(buf, "mp3");
      b.duration = Math.round(buf.length / 8000);
      const parts = dialogue(b);
      if (parts.length) {
        try {
          const episode = mp3(parts);
          b.podcast = await asset(episode, "mp3");
          b.podcastDuration = Math.round(episode.length / 8000);
        } catch {
          console.warn("Ripasso a due voci non completato");
        }
      }
    }
  } else {
    const next = view.parse(data);
    if (data.patch === true) {
      const changed = new Set(next.books.map((b) => b.id));
      next.books = [
        ...next.books,
        ...db.books.filter((b) => !changed.has(b.id)),
      ];
      next.diary = [...next.diary, ...db.diary];
    }
    const incoming = new Set(next.books.map((b) => b.id));
    const journal = new Map(next.diary.map((d) => [d.id, JSON.stringify(d)]));
    if (
      db.books.some((b) => !incoming.has(b.id)) ||
      db.diary.some((d) => journal.get(d.id) !== JSON.stringify(d))
    )
      return fail("Ripristino solo per aggiunta. Nessun dato eliminato.", 409);
    if (
      new Set(next.books.map((b) => b.id)).size !== next.books.length ||
      new Set(next.diary.map((d) => d.id)).size !== next.diary.length
    )
      return fail("ID duplicati.");
    const owners = new Map(db.books.map((b) => [b.id, b.by]));
    const known = new Set(db.diary.map((d) => d.id));
    for (const b of next.books) b.by = owners.get(b.id) ?? user;
    for (const d of next.diary) if (!known.has(d.id)) d.by = user;
    db.books = next.books;
    db.diary = next.diary;
    // Solo la conferma esplicita nella schermata del regalo cambia questo campo.
    if (user === 2) {
      next.me.opened = false;
      db.family = next.me;
    } else {
      next.me.opened = db.profiles[user].opened;
      db.profiles[user] = next.me;
    }
  }
  db.rev++;
  await save(db, etag);
  return streamJSON({
    ...project(db, user),
    user,
    names,
    gift,
    local,
    remote: external(),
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
    console.error("Archivio", e instanceof Error ? e.name : "errore");
    return fail("Archivio non raggiungibile. Riprova tra poco.", 503);
  }
}
export { safe as GET, safe as POST };
