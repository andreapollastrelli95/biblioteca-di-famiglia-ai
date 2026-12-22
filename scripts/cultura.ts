import { readFile } from "node:fs/promises";
import { z } from "zod";
import { isDeepStrictEqual } from "node:util";
import { archive } from "../src/lib/schema";
import { extension } from "../src/lib/essay";
import { save } from "../src/lib/storage";
import { snapshot, backup } from "./catalog-backup";

const format = z
  .array(
    z
      .object({
        isbn: z.string().regex(/^97[89]\d{10}$/),
        content: extension,
      })
      .strict(),
  )
  .min(1)
  .max(1000);

async function apply() {
  const mode = process.argv[2];
  if (!["--dry-run", "--apply"].includes(mode) || process.argv.length !== 3)
    throw Error("argomenti");
  const input = format.parse(
    JSON.parse(await readFile("private/cultura.json", "utf8")),
  );
  if (new Set(input.map((x) => x.isbn)).size !== input.length)
    throw Error("duplicati");
  const before = await snapshot();
  const next = archive.parse(before.db);
  let additions = 0;
  for (const { isbn, content } of input) {
    const matches = next.books.filter((b) => b.isbn === isbn && b.essay);
    if (matches.length !== 1) throw Error("edizione");
    const book = matches[0];
    if (book.extension) {
      if (!isDeepStrictEqual(book.extension, content))
        throw Error("analisi esistente");
      continue;
    }
    book.extension = content;
    additions++;
  }
  console.log(
    "Revisione",
    next.rev,
    "integrazioni nuove",
    additions,
    "esistenti",
    input.length - additions,
  );
  if (!additions || mode === "--dry-run") return;
  await backup(before);
  next.rev++;
  await save(next, before.etag);
  const after = await snapshot();
  if (!isDeepStrictEqual(after.db, next)) throw Error("rilettura");
  console.log("Rilettura verificata", next.rev);
}

apply().catch((e) => {
  const allowed = [
    "argomenti",
    "duplicati",
    "edizione",
    "analisi esistente",
    "rilettura",
  ];
  console.error(
    "Integrazioni non completate.",
    e instanceof Error && allowed.includes(e.message)
      ? e.message
      : "Verificare archivio e manifest.",
  );
  process.exitCode = 1;
});
