"use client";
import { useState, useEffect, useRef } from "react";
import {
  Home,
  LibraryBig,
  Plus,
  Clock3,
  Headphones,
  Compass,
  BookOpen,
  Search,
  KeyRound,
  ArrowRight,
  LockKeyhole,
  Eye,
  EyeOff,
  Heart,
  List,
  LayoutGrid,
  GalleryHorizontalEnd,
  Bookmark,
  Play,
  ArrowLeft,
  Gift,
  Check,
  MessageCircle,
  Settings,
  BookMarked,
  Camera,
  Feather,
  X,
} from "lucide-react";
import { accessProof } from "@/lib/proof";
import { patch } from "@/lib/patch";
import {
  api,
  decode,
  download,
  file,
  type Save,
  type Update,
} from "@/lib/client";
import { empty, type Book, type Session } from "@/lib/schema";
import { categories, shelfMatch, related, mmss, split } from "@/lib/reading";
import { Collections, GuidePanel, guideText } from "./Guide";
import Add from "./Add";
import { StudyPanel, Chat } from "./Study";
import Player from "./Player";
import Sync from "./Sync";
import Explore from "./Explore";
function Mark() {
  return (
    <svg
      className="mark"
      viewBox="0 0 90 76"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M45 66Q30 54 9 56V21Q31 20 45 37Q59 20 81 21V56Q60 54 45 66V37M3 27v35q22-3 42 8 20-11 42-8V27M30 11l6 10m24-10-6 10M20 14l10 7m40-7-10 7" />
      <path
        fill="currentColor"
        stroke="none"
        d="M45 1l3 11 8 3-8 3-3 12-3-12-8-3 8-3z"
      />
    </svg>
  );
}
const brand = (
  <span className="brand">
    <Mark />
    <span>
      La Biblioteca
      <small>
        DI FAMIGLIA <b>AI</b>
      </small>
    </span>
  </span>
);
function Cover({ b }: { b: Book }) {
  return (
    <div className={"cover shade" + (b.title.length % 4)}>
      {b.cover ? (
        <img src={file(b.cover)} alt="" />
      ) : (
        <>
          <Mark />
          <strong>{b.title}</strong>
          <small>{b.author}</small>
        </>
      )}
    </div>
  );
}
function Login({
  start,
  err,
  shared,
}: {
  start: (code: string, family: boolean) => Promise<void>;
  err: string;
  shared: boolean;
}) {
  const [show, setShow] = useState(false),
    [personal, setPersonal] = useState(false),
    [busy, setBusy] = useState(false);
  const family = shared && !personal;
  return (
    <main className="entrance">
      <div className="salon">
        <div className="inner">
          <div className="crest">
            <Mark />
          </div>
          <div className="ornament">✦</div>
          <h1>
            La Biblioteca
            <br />
            <i>di Famiglia</i> <sup>AI</sup>
          </h1>
          <p>Il sapere di oggi, da condividere domani.</p>
        </div>
      </div>
      <div className="door">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const input = e.currentTarget.querySelector("input")!;
            const code = input.value;
            input.value = "";
            await start(code, family);
            setBusy(false);
          }}
        >
          <span className="eyebrow">
            <LockKeyhole size={15} /> Accesso privato
          </span>
          <h2>{family ? "Benvenuti" : "Bentornato"}</h2>
          <p>
            {family
              ? "Un solo codice per i libri, gli ascolti e il diario di tutta la famiglia."
              : "Inserisci il tuo codice personale per aprire la biblioteca."}
          </p>
          <label htmlFor="code">
            {family ? "Codice di famiglia" : "Codice personale"}
          </label>
          <div className="code">
            <KeyRound size={20} />
            <input
              key={family ? "famiglia" : "personale"}
              autoComplete="current-password"
              autoCapitalize={family ? "none" : "characters"}
              spellCheck={false}
              id="code"
              placeholder={family ? "Codice comune" : "Il tuo codice"}
              required
              type={show ? "text" : "password"}
              maxLength={70}
            />
            <button
              type="button"
              aria-label={show ? "Nascondi codice" : "Mostra codice"}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {err && <p role="alert">{err}</p>}
          <button
            disabled={busy || err.startsWith("Accessi non ancora")}
            className="primary full"
          >
            {busy ? "Apertura…" : "Entra in biblioteca"}
            <ArrowRight />
          </button>
          {shared && (
            <button
              className="full"
              type="button"
              disabled={busy}
              onClick={() => {
                setShow(false);
                setPersonal(!personal);
              }}
            >
              {family ? "Usa un codice personale" : "Usa il codice di famiglia"}
            </button>
          )}
          <div className="ornament">✦</div>
          <small>
            {family
              ? "Per la dedica di Natale e i tuoi appunti privati scegli l’accesso personale."
              : "Su un dispositivo condiviso, ricorda di uscire dopo la lettura."}
          </small>
        </form>
      </div>
    </main>
  );
}
const nav = [
  ["Home", Home],
  ["Biblioteca", LibraryBig],
  ["Aggiungi", Plus],
  ["Audioteca", Headphones],
  ["Il Bibliotecario", MessageCircle],
] as const;
const levels = [
  "",
  "Copertina o scheda",
  "Copertina e retro",
  "Indice ed estratti",
  "Testo integrale indicato dal lettore",
];
const date = (v: string) =>
  new Date(v).toLocaleDateString("it-IT", { dateStyle: "long" });
export default function App() {
  const [s, setS] = useState<Session>(),
    [shared, setShared] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [page, setPage] = useState("Home"),
    [active, setActive] = useState(""),
    [player, setPlayer] = useState(""),
    [gift, setGift] = useState(false),
    [offline, setOffline] = useState(false),
    [waiting, setWaiting] = useState(false);
  const [query, setQuery] = useState(""),
    [mode, setMode] = useState(0),
    [filter, setFilter] = useState("Tutti"),
    [sort, setSort] = useState("Recenti"),
    [limit, setLimit] = useState(20);
  const bus = useRef<BroadcastChannel | null>(null);
  const lock = useRef(false),
    [note, setNote] = useState(""),
    [msg, setMsg] = useState(""),
    [asGift, setAsGift] = useState(false),
    [safe, setSafe] = useState(false),
    [quiz, setQuiz] = useState("");
  function goto(path: string) {
    setPage(path);
    setFilter("Tutti");
    setQuery("");
    setLimit(20);
    setError("");
    window.scrollTo(0, 0);
  }
  function open(book: Book) {
    setActive(book.id);
    setNote(s?.me.states[book.id]?.note || "");
    setMsg("");
    setAsGift(false);
    setSafe(false);
    setQuiz("");
    goto("Scheda");
  }
  function chooseShelf(value: string) {
    goto("Biblioteca");
    setFilter(value);
  }
  function ready(data: Session) {
    setS(data);
    setLoading(false);
    setError("");
    setGift(!!data.gift && data.user === 1 && !data.me.opened);
  }
  useEffect(() => {
    let alive = true;
    fetch("/api/library", { cache: "no-store" })
      .then(async (r) => {
        if (r.ok) {
          const data = await decode<Session>(r);
          if (alive) ready(data);
        } else if (r.status === 503 && alive)
          setError(
            "Accessi non ancora configurati. Riprova dopo la configurazione.",
          );
        else if (r.status === 401 && alive)
          setShared(r.headers.get("X-Biblioteca-Famiglia") === "1");
        else if (alive) setError("Archivio non raggiungibile. Riprova.");
      })
      .catch(() => {
        if (alive) setError("Verifica la connessione.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    const network = () => setOffline(!navigator.onLine);
    const history = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    network();
    window.addEventListener("pageshow", history);
    window.addEventListener("offline", network);
    window.addEventListener("online", network);
    const channel =
      "BroadcastChannel" in window ? new BroadcastChannel("biblioteca") : null;
    bus.current = channel;
    if (channel) channel.onmessage = () => location.reload();
    return () => {
      alive = false;
      channel?.close();
      window.removeEventListener("pageshow", history);
      window.removeEventListener("offline", network);
      window.removeEventListener("online", network);
    };
  }, []);
  async function start(code: string, family: boolean) {
    try {
      const { nonce, familySalt } = await api<{
        nonce: string;
        familySalt?: string;
      }>("challenge", {});
      if (family && !familySalt)
        throw Error("Ricarica la pagina per aggiornare gli accessi.");
      await api("login", {
        nonce,
        proof: await accessProof(code, nonce, family ? familySalt : undefined),
        ...(family ? { family: true } : {}),
      });
      ready(await api("library"));
      if ("BroadcastChannel" in window) bus.current?.postMessage("cambio");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function logout() {
    try {
      await api("logout", {});
      setS(undefined);
      setPlayer("");
      if ("BroadcastChannel" in window) bus.current?.postMessage("uscita");
      location.replace("/");
    } catch {
      setError("Uscita non completata. Riconnettiti e riprova.");
    }
  }
  if (loading)
    return (
      <div className="splash">
        <Mark />
        Apertura della biblioteca…
      </div>
    );
  if (!s) return <Login start={start} err={error} shared={shared} />;
  const { me, user, names, books } = s;
  const state = (b: Book) => me.states[b.id] || empty;
  async function post(path: string, data: object) {
    if (lock.current) {
      setError("È in corso un salvataggio, riprova tra un attimo.");
      return;
    }
    lock.current = true;
    setWaiting(true);
    try {
      const result = await api(path, data);
      setS(result);
      setError("");
      return result;
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setWaiting(false);
    }
  }
  const save: Save = async (change) => post("library", patch(s, change));
  const update: Update = (b, changes) =>
    save({
      me: {
        ...me,
        states: { ...me.states, [b.id]: { ...state(b), ...changes } },
      },
    });
  const generate = async (data: Session, id: string) =>
    post("audio", { rev: data.rev, user: data.user, id });
  async function closeGift() {
    if (user === 1 && !me.opened && !(await post("opened", {}))) return;
    setGift(false);
  }
  if (gift)
    return (
      <main className="gift">
        <div className="letter">
          <button disabled={waiting} onClick={closeGift} className="skip">
            Salta <X size={17} />
          </button>
          <Mark />
          <div className="ornament">✦</div>
          <p>{s.gift}</p>
          {error && (
            <div role="alert">
              Non ho potuto confermare l’apertura. Controlla la rete e riprova.
            </div>
          )}
          <button className="primary" disabled={waiting} onClick={closeGift}>
            Apri la tua biblioteca <ArrowRight />
          </button>
        </div>
      </main>
    );
  const day = books[Math.floor(new Date().getTime() / 86400000) % books.length];
  const sync = !player && (
    <Sync
      key={page}
      session={s}
      apply={setS}
      waiting={waiting}
      offline={offline}
    />
  );
  const episode = player.startsWith("dialogo-");
  const track = books.find(
      (b) => b.id === player || "dialogo-" + b.id === player,
    ),
    current = books.find((b) => b.id === active);
  const recent = books
    .filter((b) => b.audio && state(b).time > 0)
    .sort((a, b) => state(b).last.localeCompare(state(a).last))[0];
  const play = (b: Book) => setPlayer(b.id);
  const add = (
    <button className="primary" onClick={() => goto("Aggiungi")}>
      <Plus />
      Aggiungi un libro
    </button>
  );
  const cards = (list: Book[], display = 0) => (
    <div className={"shelves view" + display}>
      {list.map((b) => (
        <div key={b.id} className="tile">
          <button className="book" onClick={() => open(b)}>
            <Cover b={b} />
            <span>
              <strong>{b.title}</strong>
              <small>{b.author || "Autore non indicato"}</small>
              {display === 2 && (
                <small>
                  {[b.category, b.year, state(b).status]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              )}
            </span>
          </button>
          {page === "Audioteca" && b.audio ? (
            <button
              className="round"
              aria-label={"Ascolta " + b.title}
              onClick={() => play(b)}
            >
              <Play size={16} />
            </button>
          ) : (
            <button
              aria-pressed={state(b).star}
              aria-label={"Preferito " + b.title}
              className="love"
              onClick={() => update(b, { star: !state(b).star })}
            >
              <Heart size={17} fill={state(b).star ? "currentColor" : "none"} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
  const latest = s.diary.find((d) => d.by !== user && d.gift);
  const all = books
    .filter(
      (b) =>
        shelfMatch(b, query) &&
        (filter === "Tutti" ||
          filter === state(b).status ||
          (filter === "Preferiti" && state(b).star) ||
          (filter === "Playlist" && state(b).queue) ||
          (filter === "Cronologia" && state(b).last) ||
          filter === "Di " + names[b.by] ||
          b.guide?.collections.some((c) => filter === "Collezione · " + c) ||
          categories(b).some((c) => filter === "Tema · " + c)),
    )
    .sort((a, b) =>
      sort === "Recenti"
        ? b.added.localeCompare(a.added)
        : sort === "Autore"
          ? a.author.localeCompare(b.author)
          : a.title.localeCompare(b.title),
    );
  const list = all.filter((b) => page !== "Audioteca" || b.audio);
  const menu = (b: Book) => (
    <div className="row wrap">
      {b.audio ? (
        <button className="primary" onClick={() => play(b)}>
          <Play size={18} />
          {state(b).time ? "Riprendi" : "Ascolta"} · {mmss(b.duration || 0)}
        </button>
      ) : (
        <button
          className="primary"
          onClick={() => generate(s, b.id)}
          disabled={waiting}
        >
          <Headphones />
          Crea MP3
        </button>
      )}
      <button
        aria-pressed={state(b).star}
        className="chip"
        onClick={() => update(b, { star: !state(b).star })}
      >
        <Heart size={17} />
        Preferito
      </button>
      <button
        aria-pressed={state(b).queue}
        className="chip"
        onClick={() => update(b, { queue: !state(b).queue })}
      >
        <Bookmark size={17} />
        Playlist
      </button>
    </div>
  );
  const detail = (b: Book) => {
    const topic = b.topics.find((t) => t.length >= 5);
    const sentence = split(b.text).find(
      (x) => topic && x.toLowerCase().includes(topic),
    );
    const exp =
      "# " +
      b.title +
      "\n" +
      b.author +
      "\n\n" +
      guideText(b, books) +
      "\n\n" +
      (b.study?.parts.join("\n\n") || "") +
      "\n\n" +
      b.summary +
      "\n\n" +
      b.source.join("\n") +
      "\n\n" +
      state(b).note;
    return (
      <article className="narrow">
        <button onClick={() => goto("Biblioteca")}>
          <ArrowLeft /> Biblioteca
        </button>
        <div className="intro">
          <Cover b={b} />
          <div>
            <span className="eyebrow">
              {b.guide && b.level === 1
                ? "Edizione con guida alla lettura"
                : "Livello " + b.level + " · " + levels[b.level]}
            </span>
            <h1>{b.title}</h1>
            <h2>{b.author}</h2>
            <p>
              {[
                b.publisher,
                b.year,
                b.pages && b.pages + " pagine",
                b.category,
                b.isbn && "ISBN " + b.isbn,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {menu(b)}
            {b.podcast && !safe && (
              <button
                className="chip"
                onClick={() => setPlayer("dialogo-" + b.id)}
              >
                <Headphones size={18} />
                Due voci · {mmss(b.podcastDuration || 0)}
              </button>
            )}
            {b.podcast && !safe && (
              <small>
                {b.study?.parts[3] && !b.study.guided
                  ? "Dialogo generato dall’AI e letto a due tonalità."
                  : "Ripasso con domande guidate ed estratti letti a due tonalità."}
              </small>
            )}
            <div className="row wrap">
              <select
                aria-label="Stato di lettura"
                value={state(b).status}
                onChange={(e) =>
                  update(b, {
                    status: e.target.value as typeof empty.status,
                    readAt:
                      e.target.value === "Letto"
                        ? new Date().toISOString()
                        : undefined,
                  })
                }
              >
                {["Da leggere", "In lettura", "Letto"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <label className="check row">
                <input
                  type="checkbox"
                  checked={safe}
                  onChange={() => setSafe(!safe)}
                />
                Nascondi gli estratti
              </label>
            </div>
          </div>
        </div>
        <GuidePanel
          book={b}
          books={books}
          open={open}
          select={chooseShelf}
          safe={safe}
        />
        {!safe && (
          <StudyPanel key={b.id} s={s} b={b} save={save} generate={generate} />
        )}
        {(!b.guide || b.summary) && (
          <h2>{b.summary ? "Passaggi essenziali" : "La scheda del libro"}</h2>
        )}
        {safe ? (
          <p>Estratti nascosti per evitare anticipazioni.</p>
        ) : b.summary ? (
          <>
            <p className="fine">
              Sintesi estrattiva · frasi tratte dai materiali inseriti, anche da
              OCR. Verifica le trascrizioni sull’originale.
            </p>
            <p className="quote">{b.summary}</p>
            <div className="row wrap">
              {b.topics.map((t) => (
                <span className="tag" key={t}>
                  {t}
                </span>
              ))}
            </div>
          </>
        ) : b.guide ? null : (
          <p>
            Per ora puoi ascoltare i dati bibliografici. Aggiungi un estratto o
            una foto del retro per un ripasso più ricco.
          </p>
        )}
        <button className="chip" onClick={() => goto("Integra")}>
          <Camera />
          Aggiungi materiali
        </button>
        {!safe && (
          <details>
            <summary>Parla con il libro</summary>
            <Chat key={b.id} s={s} books={[b]} />
          </details>
        )}
        {!safe && sentence && topic && (
          <details>
            <summary>Quiz di memoria</summary>
            <p>
              {sentence.replace(
                new RegExp(topic.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"),
                "_____",
              )}
            </p>
            {b.topics
              .slice(0, 5)
              .sort()
              .map((t) => (
                <button
                  key={t}
                  className="chip"
                  onClick={() => {
                    setQuiz(t === topic ? "Esatto!" : "Riprova");
                    if (t === topic)
                      void update(b, {
                        learned: Array.from(
                          new Set([...(state(b).learned || []), t]),
                        ),
                      });
                  }}
                >
                  {t}
                </button>
              ))}
            <p role="status">{quiz}</p>
          </details>
        )}
        <details>
          <summary>Materiali, fonti e versioni</summary>
          {b.description && (
            <>
              <h3>Descrizione da Open Library</h3>
              <p>{b.description}</p>
            </>
          )}
          <p>
            Inserito da {names[b.by]} il {date(b.added)} · Aggiornato il{" "}
            {date(b.updated)}
          </p>
          {b.source.map((x, i) => (
            <p key={i}>
              {/^https:\/\/openlibrary.org\//.test(x) ? (
                <a href={x} target="_blank" rel="noreferrer">
                  {x}
                </a>
              ) : (
                x
              )}
            </p>
          ))}
          <small>
            I campi assenti non sono disponibili. Le informazioni inserite a
            mano o rilevate con OCR non sono verificate.
          </small>
          {!safe && (
            <>
              <p>{b.text}</p>
              {b.history.map((x) => (
                <details key={x.updated}>
                  <summary>
                    {date(x.updated)} · {x.title}
                  </summary>
                  <p>{x.text}</p>
                </details>
              ))}
            </>
          )}
        </details>
        <details>
          <summary>
            {user === 2 ? "Appunti di famiglia" : "Appunti privati"}
          </summary>
          <label>
            {user === 2
              ? "Visibili a chi usa il codice di famiglia"
              : "Visibili solo a te"}
            <textarea
              rows={5}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <button
            className="primary"
            onClick={() => update(b, { note })}
            disabled={state(b).note === note}
          >
            {state(b).note === note ? "Salvato" : "Salva appunti"}
          </button>
        </details>
        <details>
          <summary>Condividi nel diario di famiglia</summary>
          <textarea
            aria-label="Messaggio familiare"
            rows={4}
            maxLength={3000}
            placeholder="Questo libro mi ha fatto pensare a te…"
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
          />
          <label className="row check">
            <input
              type="checkbox"
              checked={asGift}
              onChange={() => setAsGift(!asGift)}
            />
            Presenta come un regalo
          </label>
          <button
            className="primary"
            disabled={!msg.trim()}
            onClick={async () => {
              if (
                await save({
                  diary: [
                    {
                      id: crypto.randomUUID(),
                      date: new Date().toISOString(),
                      by: user,
                      book: b.id,
                      message: msg,
                      gift: asGift,
                    },
                    ...s.diary,
                  ],
                })
              )
                goto("Diario di famiglia");
            }}
          >
            Pubblica nel diario
          </button>
        </details>
        <div className="row wrap">
          <button onClick={() => download("scheda.md", exp)}>Markdown</button>
          <button onClick={() => download("scheda.txt", exp)}>Testo</button>
          <button onClick={() => window.print()}>Stampa / PDF</button>
        </div>
        {books
          .filter((x) => (!b.guide || !x.guide) && related(b, x).length)
          .map((x) => (
            <button className="line" key={x.id} onClick={() => open(x)}>
              {x.title} · {related(b, x).join(", ")}
              <ArrowRight />
            </button>
          ))}
      </article>
    );
  };
  return (
    <div
      className={
        "app " +
        me.theme +
        (me.simple ? " simple" : "") +
        (track ? " hasplayer" : "")
      }
    >
      <header>
        <div className="head">
          <button onClick={() => goto("Home")}>{brand}</button>
          <nav>
            {nav.map(([title, Icon]) => (
              <button
                key={title}
                aria-current={page === title ? "page" : undefined}
                onClick={() => goto(title)}
              >
                <Icon size={20} />
                <span>
                  {title === "Il Bibliotecario" ? "Bibliotecario" : title}
                </span>
              </button>
            ))}
          </nav>
          <div className="row">
            <button onClick={() => goto("Esplora")}>
              <Compass size={21} />
              Esplora
            </button>
            <button
              className="avatar"
              aria-label="Impostazioni"
              onClick={() => goto("Impostazioni")}
            >
              {names[user][0]}
            </button>
          </div>
        </div>
      </header>
      {offline && (
        <div className="notice">
          Sei offline. Riconnettiti prima di salvare.
        </div>
      )}
      {error && (
        <div className="notice" role="alert">
          {error}
          <button onClick={() => location.reload()}>Ricarica</button>
          <button aria-label="Chiudi" onClick={() => setError("")}>
            <X />
          </button>
        </div>
      )}
      <main className="content">
        {user === 2 && (
          <div className="family-bar">
            <span>
              <strong>Accesso di famiglia</strong> · Appunti, ricerche e
              progressi sono condivisi.
            </span>
            <button onClick={logout}>Cambia accesso</button>
          </div>
        )}
        {page === "Home" ? (
          <>
            <section className="hero">
              <span className="eyebrow">
                <Feather size={17} /> La tua biblioteca
              </span>
              <h1>
                {user === 2 ? (
                  <>
                    La nostra <i>biblioteca</i>
                  </>
                ) : (
                  <>
                    Bentornato, <i>{names[user]}</i>
                  </>
                )}
              </h1>
              <p>
                {books.length
                  ? books.length +
                    " " +
                    (books.length === 1 ? "libro" : "libri") +
                    " in biblioteca · " +
                    books.reduce(
                      (n, b) => n + Number(!!b.audio) + Number(!!b.podcast),
                      0,
                    ) +
                    (books.reduce(
                      (n, b) => n + Number(!!b.audio) + Number(!!b.podcast),
                      0,
                    ) === 1
                      ? " traccia audio"
                      : " tracce audio")
                  : "Il sapere di oggi, da condividere domani."}
              </p>
              <div className="row wrap">
                {add}
                <button
                  className="ghost"
                  onClick={() => goto("Quanto tempo hai?")}
                >
                  <Clock3 size={20} />
                  Quanto tempo hai?
                </button>
              </div>
            </section>
            {sync}
            <Collections books={books} filter={filter} select={chooseShelf} />
            {latest && (
              <button
                className="line"
                onClick={() => goto("Diario di famiglia")}
              >
                <Gift />
                Un libro da {names[latest.by]}
                <ArrowRight />
              </button>
            )}
            {recent && (
              <button className="line" onClick={() => play(recent)}>
                <Play />
                Continua ad ascoltare · {recent.title}
                <span style={{ whiteSpace: "nowrap" }}>
                  {mmss(state(recent).time)}
                </span>
              </button>
            )}
            <div className="sectionTitle">
              <h2>
                {books.length ? "Ultimi libri aggiunti" : "Il primo scaffale"}
              </h2>
              {!!books.length && (
                <button onClick={() => goto("Biblioteca")}>
                  Vedi tutti
                  <ArrowRight />
                </button>
              )}
            </div>
            {books.length ? (
              cards(books.slice(0, 5))
            ) : (
              <section className="first">
                <span className="engraving">
                  <BookOpen strokeWidth={1} size={65} />
                  <span>✦</span>
                </span>
                <div>
                  <h3>Da quale libro cominciamo?</h3>
                  <p>
                    Fotografa la copertina o importa una lettura che vuoi
                    condividere.
                  </p>
                </div>
                <button className="chip" onClick={() => goto("Aggiungi")}>
                  <Camera size={19} />
                  Apri lo scanner
                </button>
              </section>
            )}
            {!me.simple && (
              <div className="pair suggestions">
                {day && (
                  <div>
                    <span className="eyebrow">Libro del giorno</span>
                    <h2>{day.title}</h2>
                    <p>
                      {day.summary.slice(0, 195) ||
                        (day.guide
                          ? "Guida AI · " + day.guide.description
                          : day.author)}
                    </p>
                    <button onClick={() => open(day)}>
                      Apri scheda <ArrowRight />
                    </button>
                  </div>
                )}
                <div>
                  <span className="eyebrow">Il Bibliotecario</span>
                  <h2>Un filo tra le letture</h2>
                  <button onClick={() => goto("Universo della conoscenza")}>
                    Esplora i collegamenti <ArrowRight />
                  </button>
                </div>
                <div>
                  <span className="eyebrow">Diario di famiglia</span>
                  <h2>Idee da condividere</h2>
                  <button onClick={() => goto("Diario di famiglia")}>
                    Sfoglia il diario <ArrowRight />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : page === "Biblioteca" || page === "Audioteca" ? (
          <>
            <div className="sectionTitle">
              <h1>{page}</h1>
              {add}
            </div>
            {sync}
            {page === "Biblioteca" && (
              <Collections books={books} filter={filter} select={chooseShelf} />
            )}
            <div className="filters">
              <label className="search">
                <Search />
                <input
                  placeholder="Titolo, autore, parola o ISBN"
                  aria-label="Cerca"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <select
                aria-label="Filtra"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {[
                  "Tutti",
                  "Preferiti",
                  "Da leggere",
                  "In lettura",
                  "Letto",
                  "Playlist",
                  "Cronologia",
                  ...names.map((n) => "Di " + n),
                  ...Array.from(
                    new Set(books.flatMap((b) => b.guide?.collections ?? [])),
                  ).map((c) => "Collezione · " + c),
                  ...Array.from(new Set(books.flatMap(categories))).map(
                    (c) => "Tema · " + c,
                  ),
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <select
                aria-label="Ordina"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                {["Recenti", "Autore", "Titolo"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <div className="row">
                {[GalleryHorizontalEnd, LayoutGrid, List].map((Icon, i) => (
                  <button
                    key={i}
                    aria-label={["Scaffale", "Griglia", "Elenco"][i]}
                    aria-pressed={i === mode}
                    onClick={() => setMode(i)}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
            </div>
            {list.length > 0 && (
              <p className="fine" role="status">
                {list.length} {list.length === 1 ? "risultato" : "risultati"}
                {filter !== "Tutti" && " · " + filter}
              </p>
            )}
            {!list.length && (
              <p>
                {page === "Audioteca"
                  ? "Nessuna traccia corrispondente. Apri una scheda in biblioteca per preparare il primo MP3."
                  : "Nessun libro corrispondente."}
              </p>
            )}
            {cards(list.slice(0, limit), mode)}
            {list.length > limit && (
              <button onClick={() => setLimit(limit + 20)}>Mostra altri</button>
            )}
            {page === "Audioteca" && (
              <>
                <p>
                  Le tracce italiane usano una voce sintetica. Ascolta i
                  passaggi disponibili o, per le sole copertine, i dati
                  bibliografici.
                </p>
                {books
                  .filter((b) => !b.audio)
                  .map((b) => (
                    <button
                      key={b.id}
                      className="line"
                      onClick={() => generate(s, b.id)}
                    >
                      Prepara audio · {b.title}
                      <Headphones />
                    </button>
                  ))}
              </>
            )}
          </>
        ) : page === "Scheda" && current ? (
          detail(current)
        ) : page === "Aggiungi" || page === "Integra" ? (
          <Add
            key={page}
            s={s}
            save={save}
            open={open}
            generate={generate}
            previous={page === "Integra" ? current : undefined}
          />
        ) : (
          <Explore
            key={page}
            s={s}
            open={open}
            save={save}
            play={play}
            page={page}
            goto={goto}
            replay={() => setGift(true)}
            logout={logout}
          />
        )}
      </main>
      <footer>
        <span>
          <BookMarked size={16} /> La Biblioteca di Famiglia AI
        </span>
        <button onClick={() => goto("Impostazioni")}>
          <Settings size={16} /> Impostazioni
        </button>
        <button onClick={logout}>Esci</button>
        {waiting && (
          <span role="status">
            <Check />
            Salvataggio…
          </span>
        )}
      </footer>
      {track?.audio && (
        <Player
          key={player}
          s={s}
          b={
            episode
              ? {
                  ...track,
                  title: "Due voci · " + track.title,
                  audio: track.podcast,
                  duration: track.podcastDuration,
                }
              : track
          }
          close={() => setPlayer("")}
          next={() => {
            const queue = books.filter(
              (b) => b.audio && (!state(track).queue || state(b).queue),
            );
            setPlayer(queue[queue.indexOf(track) + 1]?.id || "");
          }}
          record={(time, n) =>
            void save({
              me: {
                ...me,
                listened: me.listened + n,
                states: {
                  ...me.states,
                  [track.id]: {
                    ...state(track),
                    ...(episode ? { podcastTime: time } : { time }),
                    last: new Date().toISOString(),
                  },
                },
              },
            })
          }
        />
      )}
    </div>
  );
}
