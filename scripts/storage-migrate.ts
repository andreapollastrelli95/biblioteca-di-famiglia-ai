import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { z } from "zod";
import { blobStore } from "../src/lib/blob-store";
import {
  assertDedicatedD1,
  cloudQuery,
  d1Store,
  initializeD1,
  storageUsage,
} from "../src/lib/d1-store";
import { objectName, type ObjectStore } from "../src/lib/object-store";
import { pack, unpack } from "../src/lib/codec";
import { archive, initial, type Archive } from "../src/lib/schema";
import { extension } from "../src/lib/essay";
import { digest } from "../src/lib/access";
import { protect } from "./catalog-backup";

type Data = Map<string, Buffer>;
const catalog = "catalogo-v1.json";
const settings = ["gemini-v1.bin", "voice-eleven-v1.bin"];
const manifest = z
  .array(
    z
      .object({
        isbn: z.string().regex(/^97[89]\d{10}$/),
        content: extension,
      })
      .strict(),
  )
  .max(1000);

function inspect(data: Data) {
  const raw = unpack(data.get(catalog)!);
  const db = archive.parse(raw);
  if (!isDeepStrictEqual(db, raw)) throw Error("Schema");
  for (const name of referenced(db)) {
    const bytes = data.get(name);
    if (!bytes || digest(bytes) !== name.split(".")[0]) throw Error("Checksum");
  }
  return db;
}

function referenced(db: Archive) {
  const names = new Set<string>();
  for (const b of db.books)
    for (const e of [b, ...b.history]) {
      if (e.cover) names.add(e.cover + ".jpg");
      if (e.audio) names.add(e.audio + ".mp3");
      if (e.podcast) names.add(e.podcast + ".mp3");
    }
  return names;
}

async function loadBackup(dir: string) {
  const data: Data = new Map();
  for (const filename of await readdir(dir)) {
    if (!filename.endsWith(".dpapi")) continue;
    const name = objectName(filename.slice(0, -6));
    data.set(name, protect(await readFile(join(dir, filename)), true));
  }
  inspect(data);
  return data;
}

async function integrate(data: Data) {
  let input;
  try {
    input = await readFile("private/cultura.json", "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return;
    throw e;
  }
  const db = inspect(data);
  let changed = false;
  for (const { isbn, content } of manifest.parse(JSON.parse(input))) {
    const items = db.books.filter((b) => b.isbn === isbn && b.essay);
    if (items.length !== 1) throw Error("Edizione");
    if (items[0].extension && !isDeepStrictEqual(items[0].extension, content))
      throw Error("Integrazione esistente");
    if (!items[0].extension) {
      items[0].extension = content;
      changed = true;
    }
  }
  if (changed) {
    db.rev++;
    data.set(catalog, pack(archive.parse(db)));
  }
}
async function optimizeCovers(data: Data) {
  const folder = "private/migrazione/copertine";
  let raw: string;
  try {
    raw = await readFile(join(folder, "manifest.json"), "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return;
    throw e;
  }
  const pointer = z.string().regex(/^[a-f0-9]{64}$/);
  const map = z
    .record(
      pointer,
      z.object({
        replacement: pointer,
        size: z.number().int().positive(),
        mse: z.number().min(0).max(1.65),
        maxError: z.number().min(0).max(18),
      }),
    )
    .parse(JSON.parse(raw));
  const db = inspect(data);
  let changed = false;
  for (const book of db.books) {
    if (!book.cover) continue;
    const alt = map[book.cover];
    if (!alt) continue;
    const name = alt.replacement + ".jpg";
    const next = await readFile(join(folder, name));
    if (
      digest(next) !== alt.replacement ||
      next.length !== alt.size ||
      next.length >= data.get(book.cover + ".jpg")!.length
    )
      throw Error("Checksum");
    data.set(name, next);
    book.cover = alt.replacement;
    changed = true;
  }
  if (changed) {
    db.rev++;
    data.set(catalog, pack(archive.parse(db)));
    const used = referenced(db);
    for (const name of data.keys())
      if (name.endsWith(".jpg") && !used.has(name)) data.delete(name);
  }
}

function report(data: Data) {
  const db = inspect(data);
  console.log({
    revisione: db.rev,
    libri: db.books.length,
    copertine: db.books.filter((b) => b.cover).length,
    analisi: db.books.filter((b) => b.essay).length,
    copioni: db.books.filter((b) => b.essay?.script).length,
    integrazioni: db.books.filter((b) => b.extension).length,
    storico: db.books.filter((b) => !b.isbn && !b.essay).length,
    audio: db.books.filter((b) => b.audio).length,
    byte: [...data.values()].reduce((n, b) => n + b.length, 0),
  });
}

async function importObjects(target: ObjectStore, data: Data) {
  const ordered = [...data].filter(
    ([name]) => name !== catalog && name !== "sessioni-v1.json",
  );
  ordered.push([catalog, data.get(catalog)!]);
  let added = 0;
  const stored = new Set<string>();
  // Validate all existing rows before touching the destination.
  for (const [name, bytes] of ordered) {
    const current = await target.read(name);
    if (current) {
      if (!current.data.equals(bytes)) throw Error("Destinazione differente");
      stored.add(name);
    }
  }
  for (const [name, bytes] of ordered) {
    if (stored.has(name)) continue;
    const type = name.endsWith(".jpg")
      ? "image/jpeg"
      : name.endsWith(".mp3")
        ? "audio/mpeg"
        : "application/octet-stream";
    await target.write(name, bytes, type);
    if (!(await target.read(name))?.data.equals(bytes))
      throw Error("Checksum destinazione");
    added++;
  }
  console.log("Oggetti aggiunti", added, "verificati", ordered.length);
}

async function latestFromBlob() {
  const item = await blobStore.read(catalog);
  if (!item) throw Error("Origine");
  const db = archive.parse(unpack(item.data));
  const data: Data = new Map([[catalog, item.data]]);
  for (const name of [...referenced(db), ...settings]) {
    const value = await blobStore.read(name);
    if (value) data.set(name, value.data);
  }
  inspect(data);
  return { data, etag: item.etag };
}

async function confirmOrigin(expected: { data: Data; etag: string }) {
  const current = await blobStore.read(catalog);
  if (
    !current ||
    current.etag !== expected.etag ||
    !current.data.equals(expected.data.get(catalog)!)
  )
    throw Error("Origine cambiata");
  for (const name of settings) {
    const current = (await blobStore.read(name))?.data;
    if (!isDeepStrictEqual(current, expected.data.get(name)))
      throw Error("Impostazioni cambiate");
  }
}

function portable(data: Data) {
  const passphrase = process.env.BIBLIOTECA_BACKUP_PASSWORD;
  if (!passphrase || passphrase.length < 20) throw Error("Password backup");
  const salt = randomBytes(16),
    iv = randomBytes(12);
  const key = scryptSync(passphrase, salt, 32, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  const header = Buffer.concat([Buffer.from("BFA1"), salt, iv]);
  const c = createCipheriv("aes-256-gcm", key, iv);
  c.setAAD(header);
  const body = Buffer.from(
    JSON.stringify(
      [...data].map(([n, b]) => [n, digest(b), b.toString("base64")]),
    ),
  );
  const sealed = Buffer.concat([c.update(body), c.final()]);
  return Buffer.concat([header, c.getAuthTag(), sealed]);
}

async function run() {
  const [mode, source, target] = process.argv.slice(2);
  if (mode === "--verify-portable") {
    const input = await readFile(source);
    if (input.length < 49 || input.subarray(0, 4).toString() !== "BFA1")
      throw Error("Formato");
    const passphrase = process.env.BIBLIOTECA_BACKUP_PASSWORD;
    if (!passphrase) throw Error("Password backup");
    const key = scryptSync(passphrase, input.subarray(4, 20), 32, {
      N: 32768,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    });
    const d = createDecipheriv("aes-256-gcm", key, input.subarray(20, 32));
    d.setAAD(input.subarray(0, 32));
    d.setAuthTag(input.subarray(32, 48));
    const inputRows = z
      .array(z.tuple([z.string(), z.string(), z.string()]))
      .parse(
        JSON.parse(
          Buffer.concat([d.update(input.subarray(48)), d.final()]).toString(),
        ),
      );
    const data: Data = new Map();
    for (const [name, checksum, encoded] of inputRows) {
      objectName(name);
      const b = Buffer.from(encoded, "base64");
      if (data.has(name) || digest(b) !== checksum) throw Error("Checksum");
      data.set(name, b);
    }
    return report(data);
  }
  if (mode === "--check-live") {
    const item = await blobStore.read(catalog);
    if (!item) throw Error("Origine");
    const baseline = await loadBackup(source);
    const live = archive.parse(unpack(item.data));
    console.log(
      "Revisione corrente",
      live.rev,
      "identica al backup",
      item.data.equals(baseline.get(catalog)!),
    );
    return;
  }
  if (mode === "--apply-live") {
    if (!source || source !== "--authorized-new-database" || target)
      throw Error("Autorizzazione destinazione");
    // Never use an offline snapshot as a live migration source.
    const live = await latestFromBlob();
    const snapshot = new Map(live.data);
    const exportPath =
      "private/backups/prima-migrazione-" + Date.now() + ".bfa";
    await writeFile(exportPath, portable(snapshot), { flag: "wx" });
    await integrate(live.data);
    await optimizeCovers(live.data);
    await confirmOrigin({ data: snapshot, etag: live.etag });
    await assertDedicatedD1();
    const query = cloudQuery();
    await initializeD1(query);
    await importObjects(d1Store(query), live.data);
    await confirmOrigin({ data: snapshot, etag: live.etag });
    report(live.data);
    console.log(await storageUsage(query));
    return;
  }
  if (
    !source ||
    !["--verify-backup", "--export", "--stage-local"].includes(mode)
  )
    throw Error("Argomenti");
  const data = await loadBackup(source);
  if (mode === "--verify-backup") return report(data);
  if (mode === "--export") {
    if (!/^private\/backups\/[a-zA-Z0-9_-]+\.bfa$/.test(target))
      throw Error("Destinazione");
    await integrate(data);
    await writeFile(target, portable(data), { flag: "wx" });
    return report(data);
  }
  if (!/^qa-[a-z0-9]+$/.test(target)) throw Error("Destinazione");
  await integrate(data);
  await optimizeCovers(data);
  const original = inspect(data);
  const db = {
    ...original,
    profiles: [initial(), initial()],
    family: initial(),
    diary: [],
  };
  // Isolated QA never imports real preferences, notes, sessions or provider keys.
  data.set(catalog, pack(archive.parse(db)));
  for (const name of [...settings, "sessioni-v1.json"]) data.delete(name);
  const [{ DatabaseSync }, { sqliteQuery }] = await Promise.all([
    import("node:sqlite"),
    import("../src/lib/d1-local"),
  ]);
  await mkdir("tmp/" + target, { recursive: true });
  const sql = new DatabaseSync("tmp/" + target + "/storage.sqlite");
  try {
    const query = sqliteQuery(sql);
    await initializeD1(query);
    await importObjects(d1Store(query), data);
    report(data);
    console.log(await storageUsage(query));
  } finally {
    sql.close();
  }
}
run().catch((e) => {
  const message = e instanceof Error ? e.message : "";
  console.error(
    "Operazione interrotta.",
    [
      "Origine",
      "Origine cambiata",
      "Impostazioni cambiate",
      "Checksum",
      "Checksum destinazione",
      "Destinazione differente",
      "Autorizzazione destinazione",
      "Schema",
      "Argomenti",
      "Edizione",
      "Integrazione esistente",
      "Password backup",
      "Formato",
      "Destinazione",
    ].includes(message)
      ? message
      : "Verificare accesso, configurazione e stato dei fornitori.",
  );
  process.exitCode = 1;
});
