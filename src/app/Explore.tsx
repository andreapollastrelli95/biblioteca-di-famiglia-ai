import { Chat } from "./Study";
import { gpuPreference, gpuSelect } from "@/lib/ai";
import { backupView } from "@/lib/portions";
import { useState } from "react";
import {
  ArrowRight,
  Gift,
  Headphones,
  ChevronLeft,
  BookOpen,
} from "lucide-react";
import { related, search, norm, split, mmss } from "@/lib/reading";
import { api, download, type Save } from "@/lib/client";
import { view, type Book, type Session } from "@/lib/schema";
export const areas = [
  "Universo della conoscenza",
  "Duello tra autori",
  "Percorsi del sapere",
  "Quotidiano culturale",
  "Palazzo della memoria",
  "Diario di famiglia",
  "Il nostro anno in libri",
  "Impostazioni",
];
export default function Explore({
  s,
  open,
  save,
  play,
  page,
  goto,
  replay,
  logout,
}: {
  s: Session;
  open: (b: Book) => void;
  save: Save;
  play: (b: Book) => void;
  page: string;
  goto: (p: string) => void;
  replay: () => void;
  logout: () => void;
}) {
  const [gpu, setGpu] = useState(gpuPreference);
  const [batch, setBatch] = useState(-1);
  const [query, setQuery] = useState(""),
    [asked, setAsked] = useState(""),
    [chosen, setChosen] = useState<string[]>([]),
    [minutes, setMinutes] = useState(5),
    [days, setDays] = useState(7),
    [status, setStatus] = useState(""),
    [zoom, setZoom] = useState(1),
    [answer, setAnswer] = useState(false),
    [selected, setSelected] = useState(0);
  const books = s.books,
    subset = chosen.length ? books.filter((b) => chosen.includes(b.id)) : books,
    matches = search(subset, asked),
    all = books.flatMap((b) => b.topics.map((t) => ({ b, t })));
  const select = (
    <details>
      <summary>
        {chosen.length
          ? chosen.length + " libri scelti"
          : "Scegli uno o più libri"}
      </summary>
      {books.map((b) => (
        <label key={b.id} className="check row">
          <input
            type="checkbox"
            checked={chosen.includes(b.id)}
            onChange={() =>
              setChosen(
                chosen.includes(b.id)
                  ? chosen.filter((x) => x !== b.id)
                  : [...chosen, b.id],
              )
            }
          />
          {b.title}
        </label>
      ))}
    </details>
  );
  const row = (b: Book, note = "") => (
    <div key={b.id} className="line">
      <button className="left" onClick={() => open(b)}>
        <strong>{b.title}</strong>
        <small>{note || b.author}</small>
      </button>
      {b.audio && (
        <button aria-label={"Ascolta " + b.title} onClick={() => play(b)}>
          <Headphones />
        </button>
      )}
    </div>
  );
  const today = Math.floor(new Date().getTime() / 86400000);
  const day = books[today % books.length];
  async function backup() {
    setStatus("Raccolta delle copertine…");
    try {
      const { zipSync, strToU8 } = await import("fflate");
      const volume = backupView(s, batch);
      const data: Record<string, Uint8Array> = {
        "catalogo.json": strToU8(JSON.stringify(volume)),
      };
      let total = data["catalogo.json"].length;
      for (const b of volume.books)
        for (const e of [b, ...b.history])
          for (const path of [
            e.cover && e.cover + ".jpg",
            e.audio && e.audio + ".mp3",
            e.podcast && e.podcast + ".mp3",
          ]) {
            if (!path || data[path]) continue;
            const r = await fetch("/api/file?id=" + path, {
              cache: "no-store",
            });
            if (!r.ok) throw Error();
            data[path] = new Uint8Array(await r.arrayBuffer());
            total += data[path].length;
            if (total >= 249000000) {
              setStatus(
                "Backup troppo grande per il ripristino. Scegli un gruppo di dieci libri e ripeti per ogni gruppo.",
              );
              return;
            }
          }
      download(
        batch < 0
          ? "biblioteca-privata.zip"
          : "biblioteca-parte-" + (batch + 1) + ".zip",
        new Blob([new Uint8Array(zipSync(data, { level: 1 }))]),
      );
      if (batch < 0)
        await save({ me: { ...s.me, backup: new Date().toISOString() } });
      setStatus("Download richiesto. Conserva il file in un luogo privato.");
    } catch {
      setStatus("Backup interrotto. Verifica la connessione.");
    }
  }
  async function restore(f: File) {
    try {
      setStatus("Verifica del backup…");
      const { unzipSync, strFromU8 } = await import("fflate");
      let size = 0;
      const data = unzipSync(new Uint8Array(await f.arrayBuffer()), {
        filter: (e) => {
          size += e.originalSize;
          return (
            size < 250000000 &&
            (e.name === "catalogo.json" ||
              /^[a-f0-9]{64}\.(jpg|mp3)$/.test(e.name))
          );
        },
      });
      if (size >= 250000000) throw Error();
      const db = view.parse(JSON.parse(strFromU8(data["catalogo.json"])));
      const items = db.books.filter(
        (b) =>
          !books.some((x) => x.id === b.id || (b.isbn && x.isbn === b.isbn)),
      );
      if (
        !confirm(
          "Importare " +
            items.length +
            " schede mancanti e i progressi assenti di questo profilo? Le schede presenti restano invariate.",
        )
      ) {
        setStatus("Annullato");
        return;
      }
      for (const b of items) {
        for (const e of [b, ...b.history]) {
          if (e.cover) {
            const bytes = data[e.cover + ".jpg"];
            if (!bytes) throw Error();
            e.cover = (
              await api<{ id: string }>(
                "cover",
                new Blob([new Uint8Array(bytes)]),
              )
            ).id;
          }
          if (e.podcast) {
            const bytes = data[e.podcast + ".mp3"];
            if (
              !bytes ||
              e.podcast !==
                (
                  await api<{ id: string }>(
                    "restore-audio",
                    new Blob([new Uint8Array(bytes)]),
                  )
                ).id
            )
              throw Error();
          }
          if (e.audio) {
            const bytes = data[e.audio + ".mp3"];
            if (
              !bytes ||
              e.audio !==
                (
                  await api<{ id: string }>(
                    "restore-audio",
                    new Blob([new Uint8Array(bytes)]),
                  )
                ).id
            )
              throw Error();
          }
        }
      }
      const result = await save({
        books: [...items, ...books],
        diary: [
          ...s.diary,
          ...db.diary.filter((d) => !s.diary.some((x) => x.id === d.id)),
        ],
        me: { ...s.me, states: { ...db.me.states, ...s.me.states } },
      });
      if (result)
        setStatus(
          "Ripristino completato. Le schede già presenti restano invariate.",
        );
      else setStatus("Ripristino non completato.");
    } catch {
      setStatus("Backup non valido o incompleto. Controlla il file.");
    }
  }
  const card = all[selected % all.length];
  const year = new Date().getFullYear();
  const current = books.filter((b) => b.added.startsWith(String(year)));
  const stats = (
    <>
      <p>
        {current.length} libri aggiunti nel {year} ·{" "}
        {
          books.filter((b) =>
            s.me.states[b.id]?.readAt?.startsWith(String(year)),
          ).length
        }{" "}
        completati
      </p>
      <p>
        {new Set(books.map((b) => b.author).filter(Boolean)).size} autori in
        biblioteca · {Math.round(s.me.listened / 60)} minuti di ascolto
        registrati in totale ·{" "}
        {Object.values(s.me.states).reduce(
          (a, p) => a + (p.learned?.length || 0),
          0,
        )}{" "}
        parole ripassate.
      </p>
    </>
  );
  return (
    <section className="narrow">
      {page !== "Esplora" && (
        <button onClick={() => goto("Esplora")}>
          <ChevronLeft />
          Esplora
        </button>
      )}
      <h1>{page}</h1>
      {page === "Esplora" && (
        <>
          {areas.map((x, i) => (
            <button key={x} className="line" onClick={() => goto(x)}>
              <span className="ordinal">0{i + 1}</span>
              <strong>{x}</strong>
              <ArrowRight />
            </button>
          ))}
        </>
      )}
      {page === "Il Bibliotecario" && (
        <>
          {select}
          <Chat key={chosen.join(",")} s={s} books={subset} />
          <h2>Trova un passaggio</h2>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              setAsked(query);
              void save({
                me: {
                  ...s.me,
                  queries: [
                    query,
                    ...s.me.queries.filter((x) => x !== query),
                  ].slice(0, 20),
                },
              });
            }}
          >
            <input
              placeholder="Quale idea cerchi?"
              aria-label="Domanda"
              maxLength={300}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              required
            />
            <button className="primary">Cerca</button>
          </form>
          {asked && !matches.length && (
            <p>Nessun passaggio corrispondente. Prova con un’altra parola.</p>
          )}
          {matches.map(({ b, line }) => (
            <article key={b.id} className="paper">
              {b.guide && !b.text && !b.summary && (
                <small>Presentazione AI da fonti editoriali</small>
              )}
              <p className="quote">
                {line || "Corrispondenza nei dati bibliografici"}
              </p>
              {row(b, b.source.join(" · "))}
            </article>
          ))}
          {s.me.queries.length > 0 && (
            <>
              <h2>Ricerche recenti</h2>
              {s.me.queries.map((q) => (
                <button
                  key={q}
                  className="chip"
                  onClick={() => {
                    setQuery(q);
                    setAsked(q);
                  }}
                >
                  {q}
                </button>
              ))}
            </>
          )}
        </>
      )}
      {page === "Quanto tempo hai?" && (
        <>
          <div className="row wrap">
            {[1, 3, 5, 10, 15, 30, 60].map((n) => (
              <button
                className="chip"
                key={n}
                aria-pressed={minutes === n}
                onClick={() => setMinutes(n)}
              >
                {n} min
              </button>
            ))}
          </div>
          <h2>Per la tua pausa</h2>
          {books
            .filter((b) => (b.duration || 0) <= minutes * 60)
            .sort((a, b) => (b.duration || 0) - (a.duration || 0))
            .slice(0, 6)
            .map((b) =>
              row(
                b,
                b.duration ? "Ascolto · " + mmss(b.duration) : "Scheda breve",
              ),
            )}
          {!books.length && (
            <button onClick={() => goto("Aggiungi")}>
              Aggiungi il primo libro
            </button>
          )}
        </>
      )}
      {page === areas[0] && (
        <>
          <div className="row">
            <input
              aria-label="Filtra universo"
              placeholder="Filtra per titolo o idea"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button onClick={() => setZoom(Math.max(0.8, zoom - 0.2))}>
              −
            </button>
            <button onClick={() => setZoom(Math.min(2, zoom + 0.2))}>+</button>
          </div>
          <div style={{ fontSize: zoom + "em" }}>
            {books
              .filter((b) =>
                norm(b.title + " " + b.topics.join(" ")).includes(norm(query)),
              )
              .map((b) => (
                <article key={b.id} className="branch">
                  <button onClick={() => open(b)}>
                    <BookOpen />
                    {b.title}
                  </button>
                  <div>
                    {books
                      .filter((x) => related(b, x).length)
                      .map((x) => (
                        <button
                          className="chip"
                          key={x.id}
                          onClick={() => open(x)}
                        >
                          {related(b, x)[0]} → {x.title}
                        </button>
                      ))}
                  </div>
                </article>
              ))}
          </div>
          <p>I collegamenti nascono da autori, categorie e parole in comune.</p>
        </>
      )}
      {page === areas[1] && (
        <>
          {select}
          {chosen.length < 2 ? (
            <p>Seleziona almeno due opere per affiancare gli estratti.</p>
          ) : (
            <>
              <Chat duel key={chosen.join(",")} s={s} books={subset} />
              <h2>Parole in comune</h2>
              <p>
                {subset[0].topics
                  .filter((t) => subset.every((x) => x.topics.includes(t)))
                  .join(", ") || "Nessuna parola chiave comune."}
              </p>
              <div className="pair">
                {subset.map((b) => (
                  <div className="paper" key={b.id}>
                    <h2>{b.author || b.title}</h2>
                    <p>
                      {b.summary ||
                        (b.guide
                          ? "Guida AI · " + b.guide.description
                          : "Nessun estratto.")}
                    </p>
                    {row(b)}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {page === areas[2] && (
        <>
          {select}
          <div className="row">
            {[7, 15, 30].map((n) => (
              <button
                key={n}
                className="chip"
                aria-pressed={n === days}
                onClick={() => setDays(n)}
              >
                {n} giorni
              </button>
            ))}
          </div>
          {!!subset.length &&
            Array.from({ length: days }, (_, i) => {
              const b = subset[i % subset.length];
              return (
                <div key={i}>
                  {row(
                    b,
                    "Giorno " +
                      (i + 1) +
                      " · " +
                      (b.topics[
                        Math.floor(i / subset.length) % b.topics.length
                      ] || "Ripasso della scheda"),
                  )}
                </div>
              );
            })}
        </>
      )}
      {page === areas[3] && day && (
        <>
          <p className="eyebrow">
            {new Date().toLocaleDateString("it-IT", { dateStyle: "long" })}
          </p>
          <h2>{day.title}</h2>
          <p className="quote">
            {day.summary ||
              (day.guide ? "Guida AI · " + day.guide.description : day.author)}
          </p>
          {row(day)}
          <h2>Da affiancare</h2>
          {books
            .filter((b) => related(day, b).length > 0)
            .map((b) => row(b, related(day, b).join(", ")))}
        </>
      )}
      {page === areas[4] &&
        (card ? (
          <div className="paper">
            <p className="eyebrow">
              {["Ingresso", "Studio", "Galleria", "Giardino"][selected % 4]} ·{" "}
              {card.b.title}
            </p>
            <h2>{card.t}</h2>
            <p>
              {card.b.guide && !card.b.summary
                ? "Che cosa ricordi dalla guida alla lettura?"
                : "Quale passaggio ricordi?"}
            </p>
            {answer ? (
              <p>
                {split(card.b.text).find((l) => norm(l).includes(card.t)) ||
                  card.b.summary ||
                  card.b.guide?.description}
              </p>
            ) : (
              <button className="primary" onClick={() => setAnswer(true)}>
                Scopri la risposta
              </button>
            )}
            <button
              onClick={() => {
                setAnswer(false);
                setSelected(selected + 1);
              }}
            >
              Prossima carta <ArrowRight />
            </button>
          </div>
        ) : (
          <p>Aggiungi un estratto per iniziare il ripasso.</p>
        ))}
      {page === areas[5] && (
        <>
          {!s.diary.length && (
            <p>Apri una scheda e condividi la prima riflessione.</p>
          )}
          {s.diary.map((d) => {
            const b = books.find((x) => x.id === d.book);
            return (
              <article key={d.id} className="paper">
                <small>
                  {s.names[d.by]} ·{" "}
                  {new Date(d.date).toLocaleDateString("it-IT")}
                </small>
                {d.gift ? (
                  <details>
                    <summary>
                      <Gift /> Apri il regalo
                    </summary>
                    <p>{d.message}</p>
                    {b && row(b)}
                  </details>
                ) : (
                  <>
                    <p>{d.message}</p>
                    {b && row(b)}
                  </>
                )}
              </article>
            );
          })}
        </>
      )}
      {page === areas[6] && (
        <>
          {stats}
          {current.map((b) => row(b))}
          <button className="primary" onClick={() => print()}>
            Stampa o salva PDF
          </button>
        </>
      )}
      {page === areas[7] && (
        <>
          <h2>Preferenze di {s.names[s.user]}</h2>
          <div className="row wrap">
            {(["avorio", "seppia", "notte"] as const).map((x) => (
              <button
                key={x}
                className="chip"
                aria-pressed={s.me.theme === x}
                onClick={() => save({ me: { ...s.me, theme: x } })}
              >
                {x}
              </button>
            ))}
          </div>
          <label className="check row">
            <input
              type="checkbox"
              checked={s.me.simple}
              onChange={() => save({ me: { ...s.me, simple: !s.me.simple } })}
            />
            Modalità semplice con testo grande
          </label>
          <label className="check row">
            <input
              type="checkbox"
              checked={gpu}
              onChange={(e) => setGpu(gpuSelect(e.target.checked))}
            />
            Prova ad accelerare l’AI con la GPU
          </label>
          <p className="fine">
            Opzione sperimentale per questo browser. Se il dispositivo non è
            compatibile, l’app prova la CPU. Disattiva l’opzione se il modello
            si blocca.
          </p>
          {s.gift && (
            <button className="line" onClick={replay}>
              <Gift />
              Rivivi la dedica
              <ArrowRight />
            </button>
          )}
          <button className="line" onClick={logout}>
            Esci dalla biblioteca
            <ArrowRight />
          </button>
          <h2>{s.user === 2 ? "Archivio di famiglia" : "Archivio privato"}</h2>
          <p>
            Lo ZIP include catalogo, diario, copertine, audio e{" "}
            {s.user === 2
              ? "gli appunti e i progressi comuni"
              : "i tuoi dati personali"}
            . I file scaricati restano sul dispositivo dopo l’uscita. Conservali
            al sicuro.
          </p>
          {books.length > 10 && (
            <>
              <label>
                Contenuto dello ZIP
                <select
                  value={batch}
                  onChange={(e) => setBatch(Number(e.target.value))}
                >
                  <option value={-1}>Tutta la raccolta</option>
                  {Array.from(
                    { length: Math.ceil(books.length / 10) },
                    (_, i) => (
                      <option key={i} value={i}>
                        Parte {i + 1} · libri {i * 10 + 1}–
                        {Math.min((i + 1) * 10, books.length)}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <p className="fine">
                Per raccolte grandi scegli una parte alla volta, dalla più
                vecchia. Scaricale tutte senza modificare il catalogo.
                Ripristina i file separatamente.
              </p>
            </>
          )}
          <div className="row wrap">
            <button className="primary" onClick={backup}>
              Scarica backup
            </button>
            {s.user !== 2 && (
              <label className="pick">
                Ripristina da ZIP
                <input
                  type="file"
                  accept=".zip"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void restore(f);
                  }}
                />
              </label>
            )}
            <button
              onClick={() =>
                download(
                  "catalogo.json",
                  JSON.stringify(view.parse(s), null, 2),
                )
              }
            >
              Esporta JSON
            </button>
          </div>
          {s.me.backup && (
            <p>
              Ultimo download richiesto il{" "}
              {new Date(s.me.backup).toLocaleString("it-IT")}.
            </p>
          )}
          {s.user === 0 && (
            <>
              <h2>Stato del sistema</h2>
              {stats}
              <p>
                {s.local ? "Archivio locale" : "Vercel Blob privato"} ·{" "}
                {books.filter((b) => b.audio).length} audio ·{" "}
                {books.filter((b) => !b.audio).length} in attesa.{" "}
                {books.filter((b) => b.study?.parts.length === 4).length} schede
                AI complete.{" "}
                {s.remote
                  ? "Provider facoltativo disponibile."
                  : "IA sul dispositivo · nessuna API generativa esterna attiva."}
              </p>
              <button
                className="chip"
                onClick={async () => {
                  try {
                    const r = await api<{
                      local?: boolean;
                      bytes: number;
                      count: number;
                    }>("status");
                    setStatus(
                      r.local
                        ? "Archivio locale"
                        : r.count +
                            " file · " +
                            (r.bytes / 1e6).toFixed(2) +
                            " MB (" +
                            (r.bytes / 10000000).toFixed(1) +
                            "% di 1 GB). La quota Hobby è condivisa con il team, il residuo effettivo può essere inferiore.",
                    );
                  } catch {
                    setStatus("Misura non disponibile.");
                  }
                }}
              >
                Misura lo spazio
              </button>
            </>
          )}
          <p role="status">{status}</p>
          <h2>Installazione</h2>
          <p>
            Su iPhone apri Condividi in Safari e scegli “Aggiungi alla schermata
            Home”. Su Android o computer usa “Installa” nel menu del browser.
          </p>
        </>
      )}
      {areas.slice(0, 5).includes(page) && !books.length && (
        <button className="primary" onClick={() => goto("Aggiungi")}>
          Aggiungi un libro
        </button>
      )}
    </section>
  );
}
