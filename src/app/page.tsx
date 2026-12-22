"use client";
import { useState, useEffect, useRef } from "react";
import {
  LockKeyhole,
  Eye,
  EyeOff,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  Settings,
  LogOut,
} from "lucide-react";
import { accessProof } from "@/lib/proof";
import { api, decode } from "@/lib/client";
import type { Session } from "@/lib/schema";
import Reader, { Cover, clearAudio } from "./Reader";
import { Intake, Keys, normalize } from "./Intake";
import { Capacity, LibraryAdmin } from "./LibraryAdmin";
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
              ? "Un solo codice per aprire la biblioteca di famiglia."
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
              ? "Per la dedica di Natale scegli l’accesso personale."
              : "Su un dispositivo condiviso, ricorda di uscire dopo la lettura."}
          </small>
        </form>
      </div>
    </main>
  );
}

export default function App() {
  const [s, setS] = useState<Session>(),
    [shared, setShared] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [gift, setGift] = useState(false),
    [offline, setOffline] = useState(false);
  const [active, setActive] = useState(""),
    [q, search] = useState(""),
    [category, filter] = useState("");
  const bus = useRef<BroadcastChannel | null>(null),
    y = useRef(0);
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
      clearAudio();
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
      clearAudio();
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

  const books = s.books,
    book = books.find((b) => b.id === active);
  const edited = active.startsWith("modifica/")
    ? books.find((b) => b.id === active.slice(9))
    : undefined;
  const found = books.filter(
    (b) =>
      (!category || b.category === category) &&
      normalize([b.title, b.author, b.isbn, b.alias].join(" ")).includes(
        normalize(q),
      ),
  );
  function open(id: string) {
    if (!active) y.current = scrollY;
    setActive(id);
    requestAnimationFrame(() => window.scrollTo(0, id ? 0 : y.current));
  }
  if (gift)
    return (
      <main className="gift">
        <p>{s.gift}</p>
        <button
          className="primary"
          onClick={async () => {
            try {
              ready(await api("opened", {}));
            } catch {
              setError("Riprova tra poco.");
            }
          }}
        >
          Apri la biblioteca
        </button>
        {error}
      </main>
    );
  return (
    <>
      <div className="strip">
        <div className="mast">
          {active ? (
            <button onClick={() => open("")}>
              <ArrowLeft /> Biblioteca
            </button>
          ) : (
            brand
          )}
          <div>
            {s.user === 0 && (
              <button aria-label="Impostazioni" onClick={() => open("keys")}>
                <Settings size={20} />
              </button>
            )}
            <button aria-label="Esci" onClick={logout}>
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>
      <main className="shelf">
        {offline && (
          <small>
            Sei offline. La lettura delle schede aperte resta disponibile.
          </small>
        )}
        {error && <p role="alert">{error}</p>}
        {book ? (
          <>
            <Reader key={book.id} b={book} />
            {s.user === 0 && (
              <button onClick={() => open("modifica/" + book.id)}>
                Modifica dati bibliografici
              </button>
            )}
          </>
        ) : active === "keys" && s.user === 0 ? (
          <>
            <Capacity />
            <Keys />
          </>
        ) : (active === "nuova-scheda" || edited) && s.user === 0 ? (
          <LibraryAdmin
            key={active}
            book={edited}
            rev={s.rev}
            saved={(view) => {
              ready(view);
              open(edited?.id || "");
            }}
          />
        ) : active === "add" ? (
          <>
            <Intake books={books} open={open} />
            {s.user === 0 && (
              <button onClick={() => open("nuova-scheda")}>
                Inserisci scheda manuale
              </button>
            )}
          </>
        ) : (
          <>
            <div className="find">
              <input
                value={q}
                type="search"
                aria-label="Cerca"
                placeholder="Cerca per titolo, autore o ISBN"
                onChange={(ev) => search(ev.target.value)}
              />
              <select
                value={category}
                aria-label="Categoria"
                onChange={(ev) => filter(ev.target.value)}
              >
                <option value="">Tutte le categorie</option>
                {[...new Set(books.map((b) => b.category).filter(Boolean))]
                  .sort()
                  .map((c) => (
                    <option key={c}>{c}</option>
                  ))}
              </select>
              <button className="primary" onClick={() => open("add")}>
                + Aggiungi libro
              </button>
            </div>
            <div className="books">
              {found.map((b) => (
                <button
                  key={b.id}
                  className="volume"
                  onClick={() => open(b.id)}
                >
                  <Cover b={b} />
                  <strong>
                    {b.title.includes("\uFFFD")
                      ? "Titolo non leggibile"
                      : b.title}
                  </strong>
                  <small>{b.author}</small>
                </button>
              ))}
            </div>
            {!found.length && <p>Nessun libro trovato.</p>}
          </>
        )}
      </main>
    </>
  );
}
