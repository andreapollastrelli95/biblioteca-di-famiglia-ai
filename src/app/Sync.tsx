import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { decode } from "@/lib/client";
import type { Session } from "@/lib/schema";

// Montato solo nelle viste senza bozze. Un cambio di pagina o revisione
// annulla la lettura, che non deve mai coprire un salvataggio più recente.
export default function Sync({
  session,
  apply,
  waiting,
  offline,
}: {
  session: Session;
  apply: React.Dispatch<React.SetStateAction<Session | undefined>>;
  waiting: boolean;
  offline: boolean;
}) {
  const { user, rev } = session;
  const pending = useRef<AbortController | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    if (pending.current || waiting || document.hidden || !navigator.onLine)
      return;
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setMessage("");
    const timeout = setTimeout(() => request.abort(), 30000);
    try {
      const response = await fetch("/api/library", {
        cache: "no-store",
        headers: { "X-Biblioteca-Versione": user + "." + rev },
        signal: request.signal,
      });
      if (response.status === 401) return location.reload();
      if (!response.ok) throw Error();
      if (response.status !== 204) {
        const next = await decode<Session>(response);
        if (request.signal.aborted) return;
        if (next.user !== user) return location.reload();
        if (next.rev < rev) throw Error();
        apply((current) =>
          current?.user === user && current.rev === rev ? next : current,
        );
      }
      setMessage(
        response.status === 204 ? "Già aggiornata" : "Biblioteca aggiornata",
      );
    } catch {
      if (pending.current === request)
        setMessage("Aggiornamento non riuscito. Riprova.");
    } finally {
      clearTimeout(timeout);
      if (pending.current === request) pending.current = null;
      if (!pending.current) setBusy(false);
    }
  }, [apply, rev, user, waiting]);

  useEffect(() => {
    const resume = () => void refresh();
    window.addEventListener("online", resume);
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.removeEventListener("online", resume);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
      pending.current?.abort();
      pending.current = null;
    };
  }, [refresh]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <div className="sync row wrap">
      <small role="status">{message}</small>
      <button
        disabled={offline || waiting || busy}
        onClick={() => void refresh()}
      >
        <RefreshCw size={16} />
        {busy ? "Verifica in corso…" : "Sincronizza"}
      </button>
    </div>
  );
}
