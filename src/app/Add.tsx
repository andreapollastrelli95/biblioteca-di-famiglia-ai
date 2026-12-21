import { enrich, notice } from "./Study";
import { source as studySource } from "@/lib/ai";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Images,
  FileUp,
  RotateCw,
  Crop,
  X,
  ArrowRight,
  Check,
  BookOpen,
} from "lucide-react";
import { api, type Save } from "@/lib/client";
import { duplicate, extract, isbn, script } from "@/lib/reading";
import type { Book, Session } from "@/lib/schema";
type Photo = { url: string; raw: Blob; angle: number; crop: boolean };
type Match = Pick<
  Book,
  "title" | "author" | "publisher" | "pages" | "year" | "isbn"
> & { source: string; work: string };
const levels = [
  "Copertina o scheda",
  "Copertina e retro",
  "Indice o estratti",
  "Testo integrale fornito",
];
export default function Add({
  s,
  previous,
  save,
  open,
  generate,
}: {
  s: Session;
  previous?: Book;
  save: Save;
  open: (b: Book) => void;
  generate: (s: Session, id: string) => Promise<Session | undefined>;
}) {
  function choice(key: string, initial: boolean) {
    try {
      return sessionStorage.getItem("lettura." + s.user + "." + key) === null
        ? initial
        : sessionStorage.getItem("lettura." + s.user + "." + key) === "1";
    } catch {
      return initial;
    }
  }
  function remember(key: string, value: boolean) {
    try {
      sessionStorage.setItem(
        "lettura." + s.user + "." + key,
        value ? "1" : "0",
      );
    } catch {}
  }
  const [auto, setAuto] = useState(() => choice("studio", false)),
    [voice, setVoice] = useState(() => choice("audio", true));
  const processing = useRef<AbortController | null>(null);
  useEffect(() => () => processing.current?.abort(), []);
  const [pics, setPics] = useState<Photo[]>([]),
    [files, setFiles] = useState<File[]>([]),
    [text, setText] = useState(""),
    [title, setTitle] = useState(previous?.title || ""),
    [author, setAuthor] = useState(previous?.author || ""),
    [code, setCode] = useState(previous?.isbn || ""),
    [link, setLink] = useState(""),
    [lookup, setLookup] = useState(true),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(""),
    [drafts, setDrafts] = useState<Book[]>([]),
    [matches, setMatches] = useState<Match[]>([]);
  useEffect(
    () => () => {
      pics.forEach((p) => URL.revokeObjectURL(p.url));
    },
    [pics],
  );
  function previews(list: Photo[]) {
    setPics(list.map((p) => ({ ...p, url: URL.createObjectURL(p.raw) })));
  }
  async function select(input: HTMLInputElement) {
    const selected = Array.from(input.files || []);
    input.value = "";
    if (!selected.length) return;
    setMessage("");
    setBusy("Preparazione delle immagini…");
    try {
      if (selected.length + pics.length > 10)
        throw Error("Puoi elaborare fino a dieci immagini alla volta.");
      const { photo } = await import("@/lib/scan");
      const next = [...pics];
      for (const file of selected) {
        if (file.size > 25000000) throw Error("Immagine oltre 25 MB.");
        next.push({ url: "", raw: await photo(file), angle: 0, crop: false });
      }
      previews(next);
    } catch {
      setMessage(
        "Verifica che i file siano immagini leggibili, massimo 10 foto da 25 MB.",
      );
    } finally {
      setBusy("");
    }
  }
  function revise(i: number, changes: Partial<Book>) {
    setDrafts(drafts.map((b, k) => (k === i ? { ...b, ...changes } : b)));
  }
  function findDuplicate(b: Book) {
    return s.books.find((x) => x.id !== b.id && duplicate(b, x));
  }
  async function prepare() {
    setBusy("Esame dei materiali…");
    setMessage("");
    setMatches([]);
    try {
      const { photo, ocr, docs } = await import("@/lib/scan");
      const images = await Promise.all(
        pics.map((p) => photo(p.raw, p.angle, p.crop)),
      );
      const { texts, code: found } = await ocr(images, setBusy);
      const documents = await docs(files, setBusy);
      if (files.length && !documents.length)
        throw Error(
          "Nessuna analisi leggibile. Seleziona un file con titolo e testo.",
        );
      if (previous && documents.length > 1)
        throw Error("Aggiungi un documento per volta a questa scheda.");
      const items = documents.length ? documents : [{ text: "", title: "" }];
      const list: Book[] = [];
      for (const item of items) {
        const input = [item.text, text, ...texts]
          .filter(Boolean)
          .join("\n")
          .trim();
        const lines = input
          .split(/\n+/)
          .map((x) => x.trim())
          .filter(Boolean);
        const label = (re: RegExp) =>
          lines
            .find((l) => re.test(l))
            ?.replace(re, "")
            .trim() || "";
        const guess = (
          title ||
          item.title ||
          label(/^(?:titolo|libro)\s*[:–-]\s*/i) ||
          lines.find(
            (l) => l.length > 3 && l.length < 118 && !/^isbn/i.test(l),
          ) ||
          ""
        ).trim();
        const writer = author || label(/^autore\s*[:–-]\s*/i);
        const id = isbn(code || found || input);
        if (code && !id)
          throw Error("Il codice ISBN non è valido. Verifica le cifre.");
        const source = [
          ...(previous?.source || []),
          ...texts.map((t, i) =>
            /indice|sommario/i.test(t)
              ? "Indice fotografato"
              : i === 0
                ? "Foto · copertina selezionata"
                : "Foto · materiale aggiuntivo",
          ),
          ...(item.text ? ["Documento importato"] : []),
          ...(text ? ["Testo inserito"] : []),
          ...(!input && !images.length ? ["Dati inseriti a mano"] : []),
        ];
        if (link) {
          if (!/^https:\/\/[^ ]+$/i.test(link))
            throw Error("Il link deve iniziare con https://");
          source.push("Segnalato, non consultato · " + link);
        }
        const full = [previous?.text, input].filter(Boolean).join("\n");
        if (full.length > 180000)
          throw Error(
            "Limite di 180.000 caratteri per scheda. Seleziona un estratto.",
          );
        const content = [
          previous?.text,
          ...texts.slice(
            previous || /indice|sommario/i.test(texts[0] || "") ? 0 : 1,
          ),
          item.text,
          text,
        ]
          .filter(Boolean)
          .join("\n");
        const now = new Date().toISOString();
        const b: Book = {
          id: previous?.id || crypto.randomUUID(),
          title: guess,
          author: writer,
          isbn: id,
          category: previous?.category || "",
          publisher: previous?.publisher || label(/^editore\s*:\s*/i),
          pages: previous?.pages || "",
          year: previous?.year || label(/^anno\s*:\s*/i),
          cover: previous?.cover,
          by: previous?.by ?? s.user,
          added: previous?.added || now,
          updated: now,
          level: Math.max(
            previous?.level || 1,
            item.text ||
              text ||
              texts.length > 2 ||
              /indice|sommario/i.test(input)
              ? 3
              : texts.length > 1
                ? 2
                : 1,
          ),
          source,
          text: full,
          description: previous?.description,
          guide: previous?.guide,
          ...extract(content),
          history: previous ? [...previous.history, previous].slice(-10) : [],
        };
        if (
          lookup &&
          items.length === 1 &&
          (id || ((title || images.length) && guess.length > 2))
        ) {
          setBusy("Verifica su Open Library…");
          try {
            const choices = await api<Match[]>("catalog", {
              q: id || guess.slice(0, 125),
            });
            if (choices.length === 1 && id)
              Object.assign(b, {
                ...choices[0],
                source: Array.from(
                  new Set([
                    ...source,
                    choices[0].source,
                    "https://openlibrary.org" + choices[0].work,
                  ]),
                ),
              });
            else if (choices.length) setMatches(choices);
            else
              setMessage(
                "Nessuna corrispondenza in catalogo. Controlla il titolo prima di salvare.",
              );
          } catch (e) {
            setMessage((e as Error).message);
          }
        }
        list.push(b);
      }
      if (!images.length && !inputValid())
        throw Error("Inserisci un titolo, un ISBN, del testo o un file.");
      if (
        list.length === 1 &&
        !previous &&
        !files.length &&
        list[0].title &&
        list[0].isbn &&
        list[0].source.some((x) => x.startsWith("https://openlibrary.org")) &&
        !findDuplicate(list[0])
      )
        await commit(list, images[0]);
      else setDrafts(list);
    } catch (e) {
      setMessage((e as Error).message || "Lettura interrotta. Riprova.");
    } finally {
      setBusy("");
    }
  }
  function inputValid() {
    return title.trim() || text.trim() || code || files.length;
  }
  async function commit(list: Book[], cover?: Blob) {
    setBusy("Salvataggio nella biblioteca…");
    try {
      const { photo } = await import("@/lib/scan");
      const p = pics[0];
      if (p && !previous?.cover && list.length === 1) {
        const jpg = await photo(
          cover || (await photo(p.raw, p.angle, p.crop)),
          0,
          false,
          760,
        );
        list[0].cover = (await api<{ id: string }>("cover", jpg)).id;
      }
      for (const b of list) {
        const work = b.source.find((x) =>
          /^https:\/\/openlibrary.org\/works\/OL\d+W$/.test(x),
        );
        if (lookup && work && !b.description) {
          setBusy("Recupero della descrizione pubblica…");
          const info = await api<{ description: string }>("description", {
            work: new URL(work).pathname,
          }).catch(() => null);
          if (info?.description) {
            b.description = info.description;
            const extra = extract(info.description);
            if (!b.summary) b.summary = extra.summary;
            b.topics = Array.from(
              new Set([...b.topics, ...extra.topics]),
            ).slice(0, 10);
          }
        }
      }
      for (const b of list)
        if (previous?.audio && script(previous) === script(b)) {
          b.audio = previous.audio;
          b.duration = previous.duration;
          if (b.summary === previous.summary) {
            b.podcast = previous.podcast;
            b.podcastDuration = previous.podcastDuration;
          }
        }
      let result = await save({
        books: [
          ...list,
          ...s.books.filter((x) => !list.some((b) => b.id === x.id)),
        ],
      });
      if (!result) return;
      const task = new AbortController();
      processing.current = task;
      for (const b of list) {
        if (task.signal.aborted) break;
        if (auto && studySource(b).length >= 70) {
          try {
            result = await enrich(
              result,
              b,
              "locale",
              save,
              generate,
              setBusy,
              task.signal,
              voice,
            );
          } catch (e) {
            setMessage(
              "Libro salvato. " +
                (e as Error).message +
                " Apri la scheda per riprovare.",
            );
            setDrafts([]);
            return;
          }
        } else if (voice && !b.audio) {
          setBusy("Libro salvato · preparazione della voce italiana…");
          const next = await generate(result, b.id);
          if (!next) break;
          result = next;
        }
      }
      processing.current = null;
      open(result.books.find((x) => x.id === list[0].id)!);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  const invalid = drafts.some(
    (b, i) =>
      !b.title.trim() ||
      findDuplicate(b) ||
      drafts.slice(0, i).some((n) => duplicate(n, b)) ||
      (!!b.isbn && isbn(b.isbn) !== b.isbn),
  );
  return (
    <section className="narrow">
      <p className="eyebrow">
        Acquisizione · {previous ? "Nuova versione" : "Nuova scheda"}
      </p>
      <h1>
        {drafts.length
          ? "Controlla i dati"
          : previous
            ? "Aggiungi materiali"
            : "Aggiungi un libro"}
      </h1>
      {!drafts.length ? (
        <>
          <p>
            Inizia dalla copertina. Aggiungi anche il retro o un estratto per
            ottenere un ripasso da ascoltare.
          </p>
          <div className="upload">
            <label className="pick featured">
              <Camera size={35} />
              Fotografa
              <input
                type="file"
                capture="environment"
                accept="image/*"
                onChange={(e) => select(e.target)}
              />
            </label>
            <label className="pick">
              <Images size={31} />
              Galleria
              <input
                type="file"
                multiple
                accept="image/*,.heic,.heif"
                onChange={(e) => select(e.target)}
              />
            </label>
            <label className="pick">
              <FileUp size={31} />
              Documenti
              <input
                type="file"
                multiple
                accept=".txt,.md,.pdf,.docx,.json,.html,.htm"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
            </label>
          </div>
          {pics.length > 0 && (
            <div className="row wrap">
              {pics.map((p, i) => (
                <div key={p.url}>
                  <div
                    className="preview"
                    style={{ aspectRatio: p.crop ? "0.69" : "1" }}
                  >
                    <img
                      src={p.url}
                      style={{
                        transform: "rotate(" + p.angle + "deg)",
                        objectFit: p.crop ? "cover" : "contain",
                      }}
                      alt={"Foto " + (i + 1)}
                    />
                  </div>
                  <div className="row">
                    <button
                      aria-label="Ruota"
                      onClick={() =>
                        previews(
                          pics.map((x) =>
                            x === p ? { ...p, angle: p.angle + 90 } : x,
                          ),
                        )
                      }
                    >
                      <RotateCw />
                    </button>
                    <button
                      aria-label="Ritaglia al centro"
                      aria-pressed={p.crop}
                      onClick={() =>
                        previews(
                          pics.map((x) =>
                            x === p ? { ...p, crop: !p.crop } : x,
                          ),
                        )
                      }
                    >
                      <Crop />
                    </button>
                    <button
                      aria-label="Rimuovi foto"
                      onClick={() => previews(pics.filter((x) => x !== p))}
                    >
                      <X />
                    </button>
                  </div>
                  {i > 0 && (
                    <button
                      onClick={() =>
                        previews([p, ...pics.filter((x) => x !== p)])
                      }
                    >
                      Usa per prima
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {files.length > 0 ? (
            <p>
              {files.map((f) => f.name).join(" · ")}{" "}
              <button onClick={() => setFiles([])}>Rimuovi</button>
            </p>
          ) : (
            <small>
              PDF, Word (.docx), Markdown, testo, HTML o JSON di ChatGPT. Un
              documento per libro. Scegli solo analisi da condividere.
            </small>
          )}
          <details open={!pics.length && !files.length}>
            <summary>Inserisci dati o incolla un testo</summary>
            <div className="pair">
              <label>
                Titolo
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                Autore
                <input
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                />
              </label>
            </div>
            <div className="pair">
              <label>
                ISBN
                <input value={code} onChange={(e) => setCode(e.target.value)} />
              </label>
              <label>
                Link editoriale
                <input
                  value={link}
                  maxLength={280}
                  onChange={(e) => setLink(e.target.value)}
                />
              </label>
            </div>
            <label>
              Testo, indice o analisi
              <textarea
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
          </details>
          <label className="row check">
            <input
              type="checkbox"
              checked={lookup}
              onChange={() => setLookup(!lookup)}
            />
            Cerca titolo o ISBN su Open Library
          </label>
          <label className="row check">
            <input
              type="checkbox"
              checked={auto}
              onChange={() => {
                remember("studio", !auto);
                setAuto(!auto);
              }}
            />
            Genera anche la scheda AI sul dispositivo
          </label>
          {auto && (
            <p className="fine">
              {notice} È necessario un brano leggibile o una descrizione
              pubblica.
            </p>
          )}
          <label className="row check">
            <input
              type="checkbox"
              checked={voice}
              onChange={() => {
                remember("audio", !voice);
                setVoice(!voice);
              }}
            />
            Salva anche gli MP3
          </label>
          <p className="fine">
            Le opzioni AI e MP3 restano valide in questa scheda del browser. La
            famiglia vedrà copertina e testo estratto. Puoi usare solo materiali
            che hai diritto di condividere.
          </p>
          <button disabled={!!busy} className="primary full" onClick={prepare}>
            <BookOpen />
            Elabora libro
            <ArrowRight />
          </button>
        </>
      ) : (
        <>
          {drafts.length === 1 && matches.length > 0 && (
            <>
              <h2>Quale edizione riconosci?</h2>
              <p>
                Se non compare, mantieni i dati inseriti. Il catalogo può
                raggruppare più edizioni.
              </p>
              {matches.map((m) => (
                <button
                  key={m.source}
                  className="line"
                  onClick={() => {
                    revise(0, {
                      ...m,
                      source: [...drafts[0].source, m.source],
                    });
                    setMatches([]);
                  }}
                >
                  {m.title} · {m.author}
                  <ArrowRight />
                </button>
              ))}
            </>
          )}
          {drafts.map((b, i) => (
            <article key={b.id} className="paper">
              <div className="pair">
                {(
                  [
                    ["title", "Titolo"],
                    ["author", "Autore"],
                    ["isbn", "ISBN"],
                    ["category", "Categoria"],
                    ["publisher", "Editore"],
                    ["year", "Anno"],
                    ["pages", "Pagine"],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field}>
                    {label}
                    <input
                      maxLength={320}
                      value={b[field]}
                      onChange={(e) => revise(i, { [field]: e.target.value })}
                    />
                  </label>
                ))}
                <label>
                  Materiale disponibile
                  <select
                    value={b.level}
                    onChange={(e) =>
                      revise(i, { level: Number(e.target.value) })
                    }
                  >
                    {levels.map((x, k) => (
                      <option
                        key={x}
                        value={k + 1}
                        disabled={k === 3 && !b.text}
                      >
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <details>
                <summary>
                  Testo riconosciuto · {b.text.length} caratteri
                </summary>
                <textarea
                  aria-label="Testo riconosciuto"
                  rows={8}
                  value={b.text}
                  onChange={(e) =>
                    revise(i, {
                      text: e.target.value,
                      ...extract(e.target.value),
                    })
                  }
                />
              </details>
              {b.summary && <p className="quote">{b.summary.slice(0, 370)}</p>}
              {findDuplicate(b) && (
                <button
                  className="line"
                  onClick={() => open(findDuplicate(b)!)}
                >
                  Già in biblioteca · Apri scheda <ArrowRight />
                </button>
              )}
              {drafts.length > 1 && (
                <button
                  onClick={() => setDrafts(drafts.filter((d) => d !== b))}
                >
                  Escludi dalla selezione
                </button>
              )}
            </article>
          ))}
          {invalid && (
            <p role="alert">
              Verifica titoli mancanti, ISBN senza trattini o duplicati.
            </p>
          )}
          <div className="row wrap">
            <button onClick={() => setDrafts([])}>Indietro</button>
            <button
              className="primary"
              disabled={invalid || !!busy}
              onClick={() => commit(drafts)}
            >
              <Check />
              Salva in biblioteca{" "}
              {drafts.length > 1 ? "(" + drafts.length + ")" : ""}
            </button>
          </div>
        </>
      )}
      {busy && (
        <div role="status" className="working">
          <span className="spin" />
          {busy}
          {auto && (
            <button
              className="chip"
              onClick={() => processing.current?.abort()}
            >
              Interrompi lo studio
            </button>
          )}
        </div>
      )}
      {message && <p role="alert">{message}</p>}
    </section>
  );
}
