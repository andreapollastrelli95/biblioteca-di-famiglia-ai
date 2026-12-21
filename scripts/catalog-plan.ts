import { randomUUID } from "node:crypto";
import { z } from "zod";
import { digest } from "../src/lib/access";
import { duplicate, isbn, norm } from "../src/lib/reading";
import {
  archive,
  book,
  guideSchema,
  type Archive,
  type Book,
} from "../src/lib/schema";
import { pack } from "../src/lib/codec";

const label = z.string().trim().min(1).max(350);
const unique = (values: string[]) =>
  new Set(values.map(norm)).size === values.length;
const input = z
  .array(
    z.strictObject({
      isbn: z
        .string()
        .regex(/^97[89]\d{10}$/)
        .refine((v) => isbn(v) === v),
      title: label,
      author: label,
      publisher: label,
      pages: z.int().positive().max(9999),
      topics: z.array(label).min(5).max(10).refine(unique),
      guide: guideSchema.strict(),
    }),
  )
  .min(1)
  .max(1000);

export function plan(db: Archive, data: unknown, now = new Date()) {
  const items = input.parse(data);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Rome",
  }).format(now);
  const additions: Book[] = [];
  let skipped = 0;
  for (const [i, row] of items.entries()) {
    const g = row.guide;
    if (
      g.checked > today ||
      g.date > g.checked ||
      !unique(g.questions) ||
      !unique(g.categories) ||
      !unique(g.collections) ||
      new Set(g.connections.map((c) => c.isbn)).size !== g.connections.length ||
      g.collections.some(
        (c) =>
          /^novita editoriali \d{4}$/.test(norm(c)) &&
          !norm(c).endsWith(g.date.slice(0, 4)),
      )
    )
      throw Error("metadati");
    if ([...db.books, ...additions].some((b) => duplicate(row, b))) {
      skipped++;
      continue;
    }
    const timestamp = new Date(now.valueOf() - i * 1000).toISOString();
    additions.push(
      book.parse({
        ...row,
        pages: String(row.pages),
        category: g.categories[0],
        by: 2,
        year: g.date.slice(0, 4),
        id: randomUUID(),
        history: [],
        added: timestamp,
        updated: timestamp,
        level: 1,
        source: [g.publisherUrl].filter((x) => x.length <= 350),
        text: "",
        summary: "",
      }),
    );
  }
  const combined = [...additions, ...db.books];
  for (const b of additions) {
    if (
      b.guide!.connections.some(
        (c) => c.isbn === b.isbn || !combined.some((x) => x.isbn === c.isbn),
      )
    )
      throw Error("collegamento");
  }
  const next = archive.parse({
    ...db,
    books: combined,
    rev: db.rev + Number(additions.length > 0),
  });
  pack(next);
  return { next, skipped, count: additions.length };
}

export function coverHash(bytes: Buffer) {
  if (
    bytes.length < 4 ||
    bytes.length > 950000 ||
    bytes.readUInt16BE() !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    throw Error("copertina");
  return digest(bytes);
}
