import { ArrowUpRight, ArrowRight, BookMarked } from "lucide-react";
import { categories } from "@/lib/reading";
import type { Book } from "@/lib/schema";

export function Collections({
  books,
  filter,
  select,
}: {
  books: Book[];
  filter: string;
  select: (value: string) => void;
}) {
  const counts = new Map<string, number>();
  for (const book of books)
    for (const title of new Set(book.guide?.collections))
      counts.set(title, (counts.get(title) || 0) + 1);
  if (!counts.size) return null;
  return (
    <section className="collections" aria-label="Collezioni">
      {[...counts].map(([title, count]) => {
        const value = "Collezione · " + title;
        return (
          <button
            key={title}
            aria-pressed={filter === value}
            onClick={() => select(filter === value ? "Tutti" : value)}
          >
            <BookMarked size={23} strokeWidth={1.5} />
            <span>{title}</span>
            <small>
              {count} {count === 1 ? "libro" : "libri"}
            </small>
          </button>
        );
      })}
    </section>
  );
}
const date = (v: string) =>
  new Date(v + "T12:00:00Z").toLocaleDateString("it-IT", {
    dateStyle: "long",
    timeZone: "UTC",
  });
const minutes = (pages: string) => {
  if (!/^\d+$/.test(pages) || +pages < 1) return "non disponibile";
  const total = Math.ceil((Number(pages) * 2) / 5) * 5;
  return (
    Math.floor(total / 60) +
    " h" +
    (total % 60 ? " " + (total % 60) + " min" : "")
  );
};
function External({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {label} <ArrowUpRight size={15} />
    </a>
  );
}
export function guideText(b: Book, books: Book[]) {
  const g = b.guide;
  if (!g) return "";
  return [
    b.publisher,
    date(g.date),
    b.isbn,
    b.pages + " pagine",
    g.language,
    g.price,
    g.genre,
    categories(b).join(" · "),
    g.collections.join(" · "),
    "Presentazione AI basata sulle fonti indicate",
    g.description,
    g.deep,
    g.why,
    g.subjects.join(" · "),
    b.topics.join(" · "),
    g.bio,
    g.difficulty,
    "Tempo stimato a 30 pagine l’ora · " + minutes(b.pages),
    ...g.questions,
    ...g.connections.flatMap((c) => {
      const target = books.find((other) => other.isbn === c.isbn);
      return target ? [target.title + " · " + c.reason] : [];
    }),
    "Fonti del " + date(g.checked),
    ...new Set([g.publisherUrl, g.buyUrl, ...g.sources, g.coverUrl]),
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function GuidePanel({
  book: b,
  books,
  open,
  select,
  safe,
}: {
  book: Book;
  books: Book[];
  open: (x: Book) => void;
  select: (f: string) => void;
  safe: boolean;
}) {
  const g = b.guide;
  if (!g) return null;
  const links = g.connections.flatMap((c) => {
    const target = books.find(
      (other) => other.isbn === c.isbn && other.id !== b.id,
    );
    return target ? [{ target, reason: c.reason }] : [];
  });
  const more = [...new Set(g.sources)].filter(
    (url) => url !== g.publisherUrl && url !== g.buyUrl && url !== g.coverUrl,
  );
  return (
    <section className="guide" aria-label="Guida alla lettura">
      <span className="eyebrow">
        L’edizione · dati verificati il {date(g.checked)}
      </span>
      <p>
        {[
          date(g.date),
          g.language,
          g.genre,
          g.price && "Prezzo di copertina " + g.price,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <div className="row wrap">
        {categories(b).map((c) => (
          <button
            className="chip"
            key={c}
            onClick={() => select("Tema · " + c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="links">
        <External href={g.publisherUrl} label="Editore" />
        {g.buyUrl && <External href={g.buyUrl} label="In libreria" />}
        <External href={g.coverUrl} label="Copertina" />
        {more.map((url, i) => (
          <External
            key={url}
            href={url}
            label={i + 1 + " · " + new URL(url).hostname.replace(/^www\./, "")}
          />
        ))}
      </div>
      {!safe && (
        <>
          <h2>Prima di leggere</h2>
          <p className="fine">
            Guida elaborata con l’AI a partire dalle schede editoriali e dalle
            altre fonti indicate. Non è un riassunto del testo integrale.
          </p>
          <p className="quote">{g.description}</p>
          <p>{g.deep}</p>
          <h3>Perché leggerlo</h3>
          <p>{g.why}</p>
          <div className="reading-note">
            <strong>Tempo stimato · {minutes(b.pages)}</strong>
            <small>Stima a 30 pagine l’ora, senza pause.</small>
            <p>
              Difficoltà{" "}
              {g.difficulty.charAt(0).toLowerCase() + g.difficulty.slice(1)}
            </p>
          </div>
          <details>
            <summary>Temi e parole chiave</summary>
            <ul>
              {g.subjects.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <div className="row wrap">
              {b.topics.map((t) => (
                <span className="tag" key={t}>
                  {t}
                </span>
              ))}
            </div>
          </details>
          <details>
            <summary>Chi scrive</summary>
            <p>{g.bio}</p>
          </details>
          <details>
            <summary>Cinque domande per riflettere</summary>
            <ol>
              {g.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </details>
          {links.length > 0 && (
            <>
              <h3>Letture da affiancare</h3>
              {links.map(({ target, reason }) => (
                <button
                  className="line"
                  key={target.id}
                  onClick={() => open(target)}
                >
                  <span>
                    {target.title}
                    <small>{reason}</small>
                  </span>
                  <ArrowRight size={20} />
                </button>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
