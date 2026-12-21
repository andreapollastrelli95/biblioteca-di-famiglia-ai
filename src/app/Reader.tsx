import { useState, useRef, useEffect } from "react";
import { modes, sections, lengthOf, type Mode } from "@/lib/essay";
import type { Book } from "@/lib/schema";
import { file } from "@/lib/client";
export function Cover({ b }: { b: Book }) {
  return b.cover ? (
    <img className="jacket" src={file(b.cover)} loading="lazy" alt="" />
  ) : (
    <span className="missing">Copertina non disponibile</span>
  );
}
const cache = new Map<string, string>();
const pending = new Map<string, Promise<string>>();
let generation = 0;
export function clearAudio() {
  generation++;
  for (const url of cache.values()) URL.revokeObjectURL(url);
  cache.clear();
  pending.clear();
}
function getTrack(id: string) {
  const cached = cache.get(id);
  if (cached) return Promise.resolve(cached);
  const previous = pending.get(id);
  if (previous) return previous;
  const epoch = generation;
  const task = (async () => {
    const r = await fetch("/api/audio", {
      method: "POST",
      headers: { "X-Biblioteca": "1", "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
      cache: "no-store",
      signal: AbortSignal.timeout(65000),
    });
    if (!r.ok) {
      if (r.status === 401) location.reload();
      throw Error(
        (await r.json().catch(() => ({}))).error ||
          "Audio non disponibile. Riprova.",
      );
    }
    const bytes = await r.blob();
    if (epoch !== generation || bytes.type !== "audio/mpeg" || !bytes.size)
      throw Error("Audio interrotto.");
    const url = URL.createObjectURL(bytes);
    cache.set(id, url);
    return url;
  })().finally(() => pending.delete(id));
  pending.set(id, task);
  return task;
}
function AudioButton({ id }: { id: string }) {
  const [url, set] = useState(() => cache.get(id)),
    [busy, wait] = useState(() => pending.has(id)),
    [error, fail] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const work = pending.get(id);
    if (work)
      work
        .then(set)
        .catch(() => fail("Generazione interrotta. Riprova."))
        .finally(() => wait(false));
  }, [id]);
  async function play() {
    wait(true);
    fail("");
    try {
      set(await getTrack(id));
    } catch (e) {
      fail(
        e instanceof TypeError || e instanceof DOMException
          ? "Connessione interrotta. Riprova."
          : (e as Error).message,
      );
    } finally {
      wait(false);
    }
  }
  return url ? (
    <div className="listen">
      <audio
        controls
        ref={player}
        src={url}
        preload="metadata"
        controlsList="nodownload"
        aria-label="Sintesi in italiano"
      />
      <select
        aria-label="Velocità di riproduzione"
        onChange={(e) => {
          if (player.current)
            player.current.playbackRate = Number(e.target.value);
        }}
        defaultValue="1"
      >
        {[0.75, 1, 1.25, 1.5, 2].map((n) => (
          <option key={n} value={n}>
            {n}×
          </option>
        ))}
      </select>
    </div>
  ) : (
    <>
      <button className="primary full" disabled={busy} onClick={play}>
        {busy
          ? "Generazione MP3 in corso…"
          : "🎧 Genera MP3 – Ascolta il libro in 2 minuti"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export default function Reader({ b }: { b: Book }) {
  const [mode, choose] = useState<Mode>(modes[0]),
    e = b.essay;
  const guide = b.guide;
  return (
    <article className="reader">
      <header>
        <Cover b={b} />
        <div>
          <span className="eyebrow">{b.category}</span>
          <h1>
            {b.title.includes("\uFFFD") ? "Titolo non leggibile" : b.title}
          </h1>
          <p>{b.author}</p>
          <small>
            {[b.publisher, b.year, b.pages && b.pages + " pagine"]
              .filter(Boolean)
              .join(" · ")}
          </small>
          {e && (
            <small>
              Opera originale · {e.original}
              <br />
              Scheda · {Math.ceil(lengthOf(e, mode) / 205)} min di lettura
            </small>
          )}
        </div>
      </header>
      {e ? (
        <>
          <AudioButton id={b.id} />
          <select
            className="switch"
            aria-label="Modalità di lettura"
            value={mode}
            onChange={(ev) => choose(ev.target.value as Mode)}
          >
            {modes.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          {sections(e, mode).map(([title, items]) => (
            <section key={title}>
              <h2>{title}</h2>
              {[e.actions, e.memory, e.concepts].includes(items) ? (
                <ol>
                  {items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ol>
              ) : (
                items.map((t) => <p key={t}>{t}</p>)
              )}
            </section>
          ))}
          <footer>
            <h2>Fonti consultate</h2>
            <p>
              {e.access}. {e.scope}
            </p>
            {e.sources.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
                {s.name} ↗
              </a>
            ))}
          </footer>
        </>
      ) : (
        <>
          {b.original && <small>Opera originale · {b.original}</small>}
          <p className="notice">Elaborazione completa ancora da pubblicare.</p>
          {guide ? (
            <>
              <h2>Guida editoriale</h2>
              <p>{guide.description}</p>
              <p>{guide.deep}</p>
              <p>{guide.why}</p>
              <footer>
                <h2>Fonti della guida</h2>
                {guide.sources.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    {new URL(url).hostname} ↗
                  </a>
                ))}
              </footer>
            </>
          ) : b.reference ? (
            <a href={b.reference} target="_blank" rel="noreferrer">
              Fonte bibliografica ↗
            </a>
          ) : (
            !b.title.includes("\uFFFD") &&
            b.summary &&
            !/aggiungi|materiali|carica|estratti/i.test(b.summary) && (
              <p>{b.summary}</p>
            )
          )}
        </>
      )}
    </article>
  );
}
