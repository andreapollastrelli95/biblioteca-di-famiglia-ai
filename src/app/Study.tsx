import { useState, useRef, useEffect } from "react";
import { MessagesSquare, Sparkles } from "lucide-react";
import {
  cards,
  checkAnswer,
  steps,
  lines,
  source,
  sample,
  study,
  system,
  provider,
  conversation,
  evidence,
  tidy,
  type Engine,
} from "@/lib/ai";
import type { Book, Session } from "@/lib/schema";
import type { Save } from "@/lib/client";
export type Generate = (
  data: Session,
  id: string,
) => Promise<Session | undefined>;
export const notice =
  "Al primo uso il browser scarica circa 440 MB da Hugging Face e dall’app. Usa il Wi-Fi e tieni aperta la pagina. Hugging Face riceve l’indirizzo IP e il nome del modello. Testo e domande vengono elaborati sul dispositivo.";
export async function enrich(
  s: Session,
  b: Book,
  id: Engine,
  save: Save,
  generate: Generate,
  status: (m: string) => void,
  signal: AbortSignal,
  voice = true,
) {
  let current = s;
  await study(b, provider(id), status, signal, async (result) => {
    status("Salvataggio nella biblioteca…");
    const books = current.books.map((x) =>
      x.id === b.id
        ? {
            ...x,
            study: result,
            audio: undefined,
            podcast: undefined,
            podcastDuration: undefined,
            duration: undefined,
          }
        : x,
    );
    const next = await save({
      rev: current.rev,
      me: current.me,
      diary: current.diary,
      books,
    });
    if (!next)
      throw Error(
        "Salvataggio interrotto. Ricarica la scheda prima di riprovare.",
      );
    current = next;
  });
  if (!voice) return current;
  if (signal.aborted)
    throw Error("Studio salvato. Puoi creare gli MP3 dalla scheda.");
  status("Preparazione della sintesi audio e del podcast…");
  const next = await generate(current, b.id);
  if (!next)
    throw Error("Analisi salvata. Puoi creare la traccia dalla scheda.");
  return next;
}
function useJob() {
  const controller = useRef<AbortController | null>(null);
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => () => controller.current?.abort(), []);
  async function run(work: (s: AbortSignal) => Promise<void>) {
    if (controller.current) return;
    const c = new AbortController();
    controller.current = c;
    setBusy(true);
    setMessage("");
    try {
      await work(c.signal);
      setMessage("");
    } catch (e) {
      setMessage(
        c.signal.aborted ? "Operazione interrotta." : (e as Error).message,
      );
    } finally {
      controller.current = null;
      setBusy(false);
    }
  }
  return {
    run,
    setMessage,
    busy,
    info: (
      <>
        <p role="status">{message}</p>
        {busy && (
          <button className="chip" onClick={() => controller.current?.abort()}>
            Interrompi
          </button>
        )}
      </>
    ),
  };
}
function useChoice(s: Session, busy: boolean) {
  const [consent, setConsent] = useState(false);
  const id: Engine = (consent && s.remote) || "locale";
  return {
    id,
    ui: (
      <>
        <p className="fine">{notice}</p>
        {s.remote && (
          <label className="check row">
            <input
              disabled={busy}
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              Per questa schermata autorizzo{" "}
              {s.remote === "cloudflare"
                ? "Cloudflare Workers AI (inferenza standard senza conservazione dopo l’elaborazione, salvo eccezioni)"
                : "Groq (possibili registri di sicurezza fino a 30 giorni)"}{" "}
              a ricevere estratti, riferimenti, domanda e ultimo turno tramite
              Vercel. Il trattamento può avvenire fuori dall’UE. Uso solo
              materiali autorizzati.
            </span>
          </label>
        )}
      </>
    ),
  };
}
function Recall({ text }: { text: string }) {
  const [index, setIndex] = useState(0),
    [choice, setChoice] = useState("");
  const qa = cards(text);
  if (!qa.length) return <p className="quote">{text}</p>;
  const active = qa[index % qa.length];
  const options = Array.from(new Set(qa.map((c) => c.a))).sort();
  return (
    <>
      <h3>
        Flashcard · {(index % qa.length) + 1} di {qa.length}
      </h3>
      <details key={active.q}>
        <summary>{active.q}</summary>
        <p>{active.a}</p>
      </details>
      {options.length > 1 && (
        <>
          <h3>Qual è la risposta?</h3>
          {options.map((a) => (
            <button key={a} className="line left" onClick={() => setChoice(a)}>
              {a}
            </button>
          ))}
          <p role="status">
            {choice &&
              (choice === active.a
                ? "Esatto secondo la scheda."
                : "Riprova o apri la flashcard.")}
          </p>
        </>
      )}
      {qa.length > 1 && (
        <button
          className="chip"
          onClick={() => {
            setIndex(index + 1);
            setChoice("");
          }}
        >
          Prossima carta
        </button>
      )}
      <details>
        <summary>Testo del dialogo</summary>
        <p className="quote">{text}</p>
      </details>
    </>
  );
}
export function StudyPanel({
  s,
  b,
  save,
  generate,
}: {
  s: Session;
  b: Book;
  save: Save;
  generate: Generate;
}) {
  const job = useJob(),
    choice = useChoice(s, job.busy);
  const [voice, setVoice] = useState(true);
  const parts = b.study?.parts || [];
  const review = checkAnswer(parts.join("\n"), [sample(source(b))]);
  if (source(b).length < 70)
    return (
      <p className="fine">
        Per la sintesi AI aggiungi il retro o un brano di almeno 70 caratteri.
        La sola copertina non basta a ricostruire il libro.
      </p>
    );
  return (
    <section className="paper study">
      <span className="eyebrow">
        <Sparkles size={16} /> Lettura con l’AI
      </span>
      {b.study && (
        <>
          <h2>In breve</h2>
          <p>{parts[0]}</p>
          {review && <p className="source-check">{review}</p>}
          <p className="fine">
            {b.study.engine === "locale"
              ? "Qwen3 sul dispositivo"
              : b.study.engine}{" "}
            ·{" "}
            {b.study.partial
              ? "Selezione di quattro brani"
              : "Materiali disponibili"}{" "}
            · Verifica i dettagli sulle fonti. Le interpretazioni possono essere
            imprecise.
          </p>
          <details>
            <summary>Confronta con il testo usato</summary>
            <p className="quote">{sample(source(b))}</p>
          </details>
          {parts[1] && (
            <details>
              <summary>Approfondimento</summary>
              <p>{parts[1]}</p>
            </details>
          )}
          {parts[2] && (
            <details>
              <summary>Mappa dei concetti e spunti pratici</summary>
              <strong>{b.title}</strong>
              <ul className="branches">
                {lines(parts[2]).map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            </details>
          )}
          {parts[3] && (
            <details>
              <summary>Flashcard, quiz e podcast</summary>
              {b.study.guided && (
                <p className="fine">
                  Ripasso guidato con frasi del materiale originale. Il podcast
                  affianca la sintesi AI a questo esercizio.
                </p>
              )}
              <Recall key={b.study.created} text={parts[3]} />
            </details>
          )}
        </>
      )}
      {parts.length === 0 && <h2>Dai brani alle idee</h2>}
      <details open={parts.length < 4}>
        <summary>
          {parts.length === 4
            ? "Elabora di nuovo"
            : "Sintesi, mappa, ripasso e dialogo"}
        </summary>
        {choice.ui}
        {parts.length > 0 && parts.length < steps.length && (
          <p className="fine">
            {choice.id === b.study?.engine
              ? "Parti salvate " +
                parts.length +
                " di " +
                steps.length +
                ". Prossima parte — " +
                steps[parts.length][0] +
                "."
              : "Con un motore diverso lo studio ricomincia dalla sintesi."}
          </p>
        )}
        <p className="fine">
          La scheda e gli eventuali MP3 saranno visibili a entrambi i profili.
          Un nuovo studio sostituisce la versione AI precedente.
        </p>
        <label className="check row">
          <input
            type="checkbox"
            checked={voice}
            onChange={(e) => setVoice(e.target.checked)}
            disabled={job.busy}
          />
          Salva anche gli MP3
        </label>
        <button
          className="primary"
          disabled={job.busy}
          onClick={() =>
            job.run(async (signal) => {
              await enrich(
                s,
                b,
                choice.id,
                save,
                generate,
                job.setMessage,
                signal,
                voice,
              );
            })
          }
        >
          <Sparkles size={17} />
          {parts.length > 0 &&
          parts.length < steps.length &&
          choice.id === b.study?.engine
            ? "Riprendi lo studio"
            : parts.length === 4
              ? "Rigenera la scheda AI"
              : "Genera la scheda AI"}
        </button>
      </details>
      {job.info}
    </section>
  );
}
type Turn = {
  question: string;
  answer: string;
  review: string;
  refs: ReturnType<typeof evidence>;
};
export function Chat({
  s,
  books,
  duel = false,
}: {
  s: Session;
  books: Book[];
  duel?: boolean;
}) {
  const [turns, setTurns] = useState<Turn[]>([]),
    [query, setQuery] = useState(
      duel
        ? "Confronta le idee dei due autori. Quale punto in comune e quale differenza emergono dai testi?"
        : "",
    );
  const job = useJob(),
    choice = useChoice(s, job.busy);
  const usable = books.filter((b) => source(b).length >= 50);
  return (
    <section className="paper study">
      <span className="eyebrow">
        <MessagesSquare size={18} />
        {duel ? "Confronto tra opere" : "Dialogo con i libri"}
      </span>
      <p>
        {duel
          ? "Il confronto è un’interpretazione AI dei testi selezionati."
          : "Fai una domanda sui tuoi libri. La conversazione si cancella quando lasci questa schermata o cambi selezione."}
      </p>
      {!usable.length || (duel && usable.length < 2) ? (
        <p>
          Aggiungi materiale leggibile{" "}
          {duel ? "ad almeno due opere" : "a una scheda"} per iniziare.
        </p>
      ) : (
        <>
          {choice.ui}
          {turns.map(({ question, answer, review, refs }, i) => (
            <article key={i}>
              <strong>{question}</strong>
              <p className="quote">{answer}</p>
              {review && <p className="source-check">{review}</p>}
              <details>
                <summary>Brani consultati · {refs.length}</summary>
                {refs.map((r) => (
                  <div key={r.id}>
                    <strong>{r.ref}</strong>
                    <p>{r.passage}</p>
                  </div>
                ))}
              </details>
            </article>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const question = query.trim();
              if (!question) return;
              void job.run(async (signal) => {
                const prev = turns.at(-1),
                  refs = evidence(
                    usable,
                    question + " " + (prev?.question || ""),
                  );
                const prompt = conversation(
                  refs,
                  question,
                  prev ? prev.question + "\n" + prev.answer : "",
                );
                const answer = tidy(
                  await provider(choice.id).generate(
                    { ...prompt, system },
                    job.setMessage,
                    signal,
                  ),
                );
                if (!answer) throw Error("Nessuna risposta, riprova.");
                const review = checkAnswer(
                  answer,
                  refs.map((r) => r.passage),
                );
                setTurns(
                  [...turns, { question, answer, review, refs }].slice(-6),
                );
                setQuery("");
              });
            }}
          >
            <label>
              Domanda all’AI
              <textarea
                required
                maxLength={350}
                rows={2}
                value={query}
                disabled={job.busy}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Quali idee posso mettere in pratica?"
              />
            </label>
            <p className="fine">
              Fino a quattro brani per risposta. Controlla sempre fatti e
              rimandi nell’originale.
            </p>
            <button className="primary" disabled={!query.trim() || job.busy}>
              {duel ? "Confronta con l’AI" : "Chiedi al Bibliotecario"}
            </button>
          </form>
          {job.info}
          {!!turns.length && (
            <button
              className="chip"
              disabled={job.busy}
              onClick={() => setTurns([])}
            >
              Cancella conversazione
            </button>
          )}
        </>
      )}
    </section>
  );
}
