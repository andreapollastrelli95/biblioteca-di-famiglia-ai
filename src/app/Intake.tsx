import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { Book } from "@/lib/schema";
import { AudioButton } from "./Reader";
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");
type Status = { present: boolean; message: string };
export function Keys() {
  return (
    <>
      <KeySettings service="gemini" />
      <KeySettings service="voice-settings" />
      <div className="reader">
        <h2>Prova audio</h2>
        <AudioButton id="prova" />
      </div>
    </>
  );
}
function KeySettings({ service }: { service: "gemini" | "voice-settings" }) {
  const voice = service === "voice-settings";
  const [info, set] = useState<Status>(),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const key = useRef<HTMLInputElement>(null);
  useEffect(() => {
    api<Status>(service)
      .then(set)
      .catch(() => fail("Stato non disponibile."));
  }, [service]);
  async function action(op: string) {
    wait(true);
    fail("");
    try {
      const value = key.current?.value.trim();
      if (key.current) key.current.value = "";
      set(await api<Status>(service, op === "save" ? { op, value } : { op }));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="reader">
      <h2>
        {voice
          ? "Intelligenza artificiale e audio · ElevenLabs"
          : "Intelligenza artificiale – Gemini API"}
      </h2>
      {voice && (
        <p>
          Per le voci alternative. Piano Free per uso non commerciale. La chiave
          viene verificata e cifrata sul server. L’ascolto con Nicola genera
          l’audio sul server della biblioteca.
        </p>
      )}
      <p role="status">
        {info
          ? (info.present ? "Chiave presente. " : "Chiave assente. ") +
            info.message
          : "Verifica in corso…"}
      </p>
      <label>
        {voice ? "Chiave audio ElevenLabs" : "Inserisci API Key"}
        <input
          ref={key}
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={180}
        />
      </label>
      <button
        disabled={busy || !info}
        className="primary"
        onClick={() => action("save")}
      >
        {voice
          ? info?.present
            ? "Sostituisci chiave audio"
            : "Salva chiave audio"
          : info?.present
            ? "Sostituisci"
            : "Salva"}
      </button>
      <button disabled={busy || !info} onClick={() => action("verify")}>
        {voice ? "Verifica connessione audio" : "Verifica connessione"}
      </button>
      {info?.present && (
        <button disabled={busy} onClick={() => action("remove")}>
          {voice ? "Rimuovi chiave audio" : "Rimuovi chiave"}
        </button>
      )}
      <p role="alert">{error}</p>
      <a
        target="_blank"
        rel="noreferrer"
        href={
          voice
            ? "https://elevenlabs.io/docs/overview/administration/api-keys"
            : "https://aistudio.google.com/apikey"
        }
      >
        Ottieni una chiave ↗
      </a>
    </div>
  );
}
function Preview({
  file,
  remove,
  busy,
}: {
  file: File;
  remove: () => void;
  busy: boolean;
}) {
  const [url, set] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(file);
    queueMicrotask(() => set(u));
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <div className="preview">
      {url && (
        <a href={url} target="_blank" rel="noreferrer">
          {file.type.startsWith("image/") ? (
            <img src={url} alt={file.name} />
          ) : (
            file.name
          )}
        </a>
      )}
      <button disabled={busy} onClick={remove}>
        Rimuovi
      </button>
    </div>
  );
}
export function Intake({
  books,
  open,
}: {
  books: Book[];
  open: (id: string) => void;
}) {
  const [files, attach] = useState<File[]>([]),
    [busy, wait] = useState(false),
    [message, report] = useState("");
  const [inputs, edit] = useState(["", "", "", "", ""]);
  const cache = useRef(new WeakMap<File, string>());
  async function run() {
    if (busy) return;
    wait(true);
    report("Verifica del catalogo…");
    try {
      const text = [...inputs];
      for (const f of files) {
        let result = cache.current.get(f);
        if (!result) {
          const { docs, photo, ocr } = await import("@/lib/scan");
          if (f.type === "application/pdf" || /\.pdf$/i.test(f.name))
            result = (await docs([f], report))[0].text;
          else {
            const image = await photo(f);
            const { texts, code } = await ocr([image], report);
            result = code + " " + texts.join(" ");
          }
          cache.current.set(f, result);
        }
        text.push(result);
      }
      const all = normalize(text.join(" ")),
        title = normalize(inputs[0]),
        author = normalize(inputs[1]);
      const matches = books.filter((b) => {
        const names = [
            b.title,
            b.title.split(". ")[0],
            b.alias || "",
            b.alias?.split(" (")[0] || "",
          ]
            .map(normalize)
            .filter(Boolean),
          a = normalize(b.author.split(" ").pop() || "");
        return (
          (b.isbn && all.includes(normalize(b.isbn))) ||
          (names.includes(title) &&
            (!author || normalize(b.author).includes(author))) ||
          (names.some((t) => t.length >= 5 && all.includes(t)) &&
            a.length > 2 &&
            all.includes(a))
        );
      });
      if (matches.length === 1) {
        open(matches[0].id);
        return;
      }
      report(
        matches.length
          ? "Più libri corrispondono. Precisa titolo e autore."
          : "Nessuna corrispondenza certa. Gemini gratuito non consente di elaborare nuovi libri per questo uso. Nessun dato inviato o salvato. I materiali restano qui finché la pagina rimane aperta.",
      );
    } catch {
      report(
        "Lettura interrotta. Controlla i file e riprova. I materiali sono ancora qui.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="reader">
      <h2>Aggiungi libro</h2>
      <p>
        Puoi riconoscere e aprire i libri già presenti. L’inserimento automatico
        con Gemini gratuito non è disponibile per uso familiare in Italia.
      </p>
      <small>
        Copertina, retro, indice, pagine o PDF. Il riconoscimento avviene sul
        dispositivo. I link vengono confrontati senza aprirli.
      </small>
      <div className="choices">
        {["Scatta foto", "Galleria e PDF"].map((x, i) => (
          <label key={x}>
            {x}
            <input
              type="file"
              accept={i ? "image/*,application/pdf" : "image/*"}
              multiple={!!i}
              capture={i ? undefined : "environment"}
              disabled={busy}
              onChange={(ev) => {
                const added = Array.from(ev.target.files || []);
                attach((prev) => prev.concat(added));
                ev.target.value = "";
              }}
            />
          </label>
        ))}
      </div>
      {files.map((f, i) => (
        <Preview
          file={f}
          key={i + f.name}
          busy={busy}
          remove={() => attach(files.filter((_, k) => i !== k))}
        />
      ))}
      {["Titolo", "Autore", "ISBN", "Link", "Testo"].map((label, i) => (
        <label key={label}>
          {label}
          {i === 4 ? (
            <textarea
              rows={5}
              value={inputs[i]}
              disabled={busy}
              onChange={(ev) =>
                edit(inputs.map((x, j) => (j === i ? ev.target.value : x)))
              }
            />
          ) : (
            <input
              value={inputs[i]}
              disabled={busy}
              onChange={(ev) =>
                edit(inputs.map((x, j) => (j === i ? ev.target.value : x)))
              }
            />
          )}
        </label>
      ))}
      {!!(files.length || inputs.join("").trim()) && (
        <button disabled={busy} className="primary full" onClick={run}>
          ✨ ELABORA E AGGIUNGI ALLA BIBLIOTECA
        </button>
      )}
      <p role="status">{message}</p>
    </div>
  );
}
