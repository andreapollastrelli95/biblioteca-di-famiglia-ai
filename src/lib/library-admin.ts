import { randomUUID } from "node:crypto";
import { z } from "zod";
import { duplicate, isbn, norm } from "./reading";
import { book, type Archive } from "./schema";

const label = z.string().trim().max(350);
export const entry = z
  .object({
    id: z.uuid().optional(),
    rev: z.number().int().nonnegative(),
    title: label.min(1),
    author: label,
    publisher: label,
    isbn: label.refine((x) => !x || isbn(x) === x),
    year: label.refine((x) => !x || /^\d{4}$/.test(x)),
    pages: label.refine((x) => !x || /^[1-9]\d{0,4}$/.test(x)),
    category: label,
  })
  .strict();

export function editEntry(db: Archive, data: z.infer<typeof entry>) {
  const { id, rev, ...fields } = data;
  if (db.rev !== rev) return "revision";
  if (!norm(fields.title)) return "title";
  const old = id ? db.books.find((b) => b.id === id) : undefined;
  if (id && !old) return "missing";
  if (old?.isbn && fields.isbn !== old.isbn) return "edition";
  if (db.books.some((b) => b.id !== id && duplicate(fields, b)))
    return "duplicate";
  if (
    old &&
    Object.entries(fields).every(
      ([k, v]) => old[k as keyof typeof fields] === v,
    )
  )
    return "same";
  const now = new Date().toISOString();
  if (old) {
    // Bibliographic corrections leave the editorial study and its edition intact.
    db.books = db.books.map((b) =>
      b.id === id ? book.parse({ ...b, ...fields, updated: now }) : b,
    );
  } else {
    if (db.books.length >= 1000) return "full";
    db.books.unshift(
      book.parse({
        ...fields,
        id: randomUUID(),
        by: 0,
        level: 1,
        added: now,
        updated: now,
        source: [],
        text: "",
        summary: "",
        topics: [],
        history: [],
      }),
    );
  }
  db.rev++;
  return "written";
}
