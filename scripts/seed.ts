// Solo su PC autorizzato. Il manifest e gli allegati non entrano nel repository.
import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { archive } from "../src/lib/schema";
import { pack } from "../src/lib/codec";
import { asset, read, save } from "../src/lib/storage";
import { backup, snapshot } from "./catalog-backup";
import { coverHash, plan } from "./catalog-plan";

let phase = "parametri";
async function run() {
  const [mode, ...rest] = process.argv.slice(2);
  if (!["--backup", "--dry-run", "--apply"].includes(mode) || rest.length)
    throw Error();
  phase = "lettura archivio";
  const before = await snapshot();
  if (mode === "--backup") return backup(before);
  phase = "controllo schede e collegamenti";
  const folder = "private/catalog/";
  const input = JSON.parse(await readFile(folder + "manifest.json", "utf8"));
  const { next, count, skipped } = plan(before.db, input);
  const files = new Map<string, Buffer>();
  phase = "controllo copertine";
  for (const b of next.books.slice(0, count)) {
    const bytes = await readFile(folder + b.isbn + ".jpg");
    b.cover = coverHash(bytes);
    if (files.has(b.cover)) throw Error("copertina ripetuta");
    files.set(b.cover, bytes);
  }
  pack(archive.parse(next));
  console.log({
    rev: before.db.rev,
    presenti: before.db.books.length,
    nuovi: count,
    giaPresenti: skipped,
    copertine: files.size,
  });
  if (!count || mode !== "--apply") return;
  phase = "backup cifrato";
  await backup(before);
  phase = "caricamento e rilettura allegati";
  const entries = [...files];
  async function upload() {
    for (let entry = entries.pop(); entry; entry = entries.pop()) {
      const [hash, bytes] = entry;
      if (
        (await asset(bytes, "jpg")) !== hash ||
        !(await read(hash + ".jpg"))?.data.equals(bytes)
      )
        throw Error();
    }
  }
  await Promise.all(Array.from({ length: 3 }, upload));
  phase = "salvataggio con controllo di concorrenza";
  await save(next, before.etag);
  phase = "rilettura archivio";
  const after = await snapshot();
  if (!isDeepStrictEqual(after.db, next) || plan(after.db, input).count !== 0)
    throw Error();
  console.log(
    "Verificati archivio, profili e idempotenza",
    after.db.rev,
    after.db.books.length,
  );
}
run().catch(() => {
  console.error(
    "Operazione interrotta durante la fase di " +
      phase +
      ". Controllare la revisione prima di riprovare.",
  );
  process.exitCode = 1;
});
