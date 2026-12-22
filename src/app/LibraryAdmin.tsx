"use client";
import { useState, useEffect, type FormEvent } from "react";
import { api } from "@/lib/client";
import type { Book, Session } from "@/lib/schema";

export function LibraryAdmin({
  book,
  rev,
  saved,
}: {
  book?: Book;
  rev: number;
  saved: (s: Session) => void;
}) {
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(
      new FormData(event.currentTarget).entries(),
    );
    wait(true);
    fail("");
    try {
      saved(
        await api("entry", {
          ...values,
          rev,
          ...(book ? { id: book.id } : {}),
        }),
      );
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <form className="reader" onSubmit={submit}>
      <h2>
        {book
          ? "Modifica dati bibliografici"
          : "Inserisci scheda bibliografica"}
      </h2>
      <div className="fields">
        {(
          [
            ["title", "Titolo"],
            ["author", "Autore"],
            ["publisher", "Editore"],
            ["year", "Anno"],
            ["pages", "Pagine"],
            ["isbn", "ISBN"],
            ["category", "Categoria"],
          ] as const
        ).map(([field, label]) => (
          <label key={field}>
            {label}
            <input
              name={field}
              required={field === "title"}
              readOnly={field === "isbn" && !!book?.isbn}
              maxLength={350}
              defaultValue={book?.[field] || ""}
            />
          </label>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={busy}>
        {busy ? "Salvataggio…" : "Salva la scheda"}
      </button>
    </form>
  );
}

export function Capacity() {
  const [status, set] = useState("");
  useEffect(() => {
    let active = true;
    api<{ usage: { bytes: number; limit: number; warning: boolean } | null }>(
      "storage-status",
    )
      .then((data) => {
        if (!active) return;
        if (!data.usage) {
          set(
            "Misurazione dello spazio disponibile nel pannello del fornitore.",
          );
          return;
        }
        const mb = (n: number) =>
          new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 }).format(
            n / 1e6,
          ) + " MB";
        set(
          mb(data.usage.bytes) +
            " su " +
            mb(data.usage.limit) +
            " del budget della biblioteca. " +
            (data.usage.warning ? "Soglia di avviso raggiunta. " : "") +
            "Le quote giornaliere sono nel pannello Cloudflare.",
        );
      })
      .catch(() => {
        if (active) set("Misurazione dello spazio non disponibile.");
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <section className="reader">
      <h2>Spazio archivio</h2>
      <p role="status">{status}</p>
    </section>
  );
}
