import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { essay, lengthOf } from "../src/lib/essay";
import { archive, book } from "../src/lib/schema";
import { duplicate, isbn } from "../src/lib/reading";
import { pack } from "../src/lib/codec";
import { asset, save, read } from "../src/lib/storage";
import { snapshot, backup } from "./catalog-backup";
import { coverHash } from "./catalog-plan";
const folder = "private/lettura/";
const label = z.string().trim().min(1).max(350);
const code = z
  .string()
  .regex(/^97[89]\d{10}$/)
  .refine((v) => isbn(v) === v);
const edition = z.strictObject({
  title: label,
  author: label,
  isbn: code,
  category: label,
  year: label,
  pages: label,
  publisher: label,
  original: label,
  source: z.url({ protocol: /^https$/ }).max(1500),
  alias: label.optional(),
  cover: z.boolean(),
});
let phase = "lettura";
async function run() {
  const mode = process.argv[2];
  if (!["--dry-run", "--apply"].includes(mode) || process.argv.length !== 3)
    throw Error();
  const before = await snapshot(),
    db = structuredClone(before.db);
  const files = await readdir(folder),
    now = new Date().toISOString();
  const data = z
    .array(edition)
    .parse(JSON.parse(await readFile(folder + "edizioni.json", "utf8")));
  let added = 0,
    updated = 0,
    skipped = 0;
  const assets = new Map<string, Buffer>();
  for (const row of data) {
    phase = "edizione " + row.isbn;
    const found = db.books.filter(
      (b) =>
        duplicate(b, row) ||
        (!!row.alias && duplicate(b, { ...row, title: row.alias })),
    );
    if (found.length > 1) throw Error();
    if (found.length) {
      skipped++;
      continue;
    }
    const { source, alias, original, cover, ...fields } = row;
    const b = book.parse({
      ...fields,
      original,
      alias,
      reference: source,
      source: source.length <= 350 ? [source] : [],
      added: now,
      updated: now,
      history: [],
      level: 1,
      topics: [],
      by: 0,
      text: "",
      summary: "",
      id: randomUUID(),
    });
    if (cover) {
      const bytes = await readFile(folder + row.isbn + ".jpg");
      b.cover = coverHash(bytes);
      if (db.books.some((other) => other.cover === b.cover)) throw Error();
      assets.set(b.cover, bytes);
    }
    db.books.push(b);
    added++;
  }
  for (const file of files.filter((f) => /^97[89]\d{10}\.json$/.test(f))) {
    phase = "scheda " + file;
    const matches = db.books.filter((b) => b.isbn === file.slice(0, 13));
    if (matches.length !== 1) throw Error();
    const b = matches[0];
    const result = essay.parse(
      JSON.parse(await readFile(folder + file, "utf8")),
    );
    if (b.essay) {
      if (!isDeepStrictEqual(b.essay, result))
        throw Error("preservare la versione pubblicata");
      continue;
    }
    b.essay = result;
    b.updated = now;
    updated++;
    console.log(
      file.slice(0, 13),
      "parole",
      lengthOf(result, "Sintesi + guida"),
    );
  }
  db.rev += Number(!!(added + updated));
  phase = "validazione";
  const bytes = pack(archive.parse(db));
  const pending = db.books.filter((b) => !b.essay);
  console.log({
    rev: db.rev,
    inizio: before.db.books.length,
    added,
    skipped,
    updated,
    total: db.books.length,
    cover: db.books.filter((b) => b.cover).length,
    complete: db.books.length - pending.length,
    pending: pending.length,
    bytes: bytes.length,
  });
  if (!(added + updated) || mode !== "--apply") return;
  phase = "backup";
  await backup(before);
  phase = "copertine";
  const entries = [...assets];
  async function upload() {
    for (let item = entries.pop(); item; item = entries.pop()) {
      const [hash, buffer] = item;
      if (
        (await asset(buffer, "jpg")) !== hash ||
        !(await read(hash + ".jpg"))?.data.equals(buffer)
      )
        throw Error();
    }
  }
  await Promise.all([upload(), upload(), upload()]);
  phase = "scrittura condizionale";
  await save(db, before.etag);
  phase = "verifica";
  // La lettura immediata del Blob può restituire la revisione precedente.
  // Non ripetere la scrittura durante la verifica.
  for (let i = 0; i < 5; i++) {
    const check = await snapshot();
    if (isDeepStrictEqual(check.db, db)) break;
    if (check.db.rev !== before.db.rev || i === 4) throw Error();
    await new Promise((resolve) => setTimeout(resolve, 1500 * (i + 1)));
  }
  console.log("Rilettura integrale confermata, inclusi profili e diario.");
}
run().catch((e) => {
  console.error(
    "Interrotto",
    phase,
    e instanceof z.ZodError ? e.issues.map((x) => [x.path, x.code]) : "",
  );
  process.exitCode = 1;
});
