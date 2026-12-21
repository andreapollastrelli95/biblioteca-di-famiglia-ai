import { pack, unpack } from "./codec";
import { get, head, put } from "@vercel/blob";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { digest } from "./access";
import { archive, fresh, type Archive } from "./schema";
export const local = !process.env.VERCEL && process.env.LOCAL_ARCHIVE === "1";
const folder = process.env.TEST_STORAGE?.match(/^qa-[a-z0-9]+$/)
  ? "tmp/" + process.env.TEST_STORAGE + "/"
  : "private/db/";
export class Conflict extends Error {}
// Una risposta compressa durante il trasporto può avere un ETag debole.
// Accettiamo solo il tag forte confermato dai metadati dello stesso Blob.
export function confirmedTag(observed: string, current: string) {
  if (!current || current.startsWith("W/") || observed !== "W/" + current)
    throw new Conflict();
  return current;
}
// Sul server locale le richieste possono superarsi tra lettura e rename.
// In cloud la stessa garanzia è fornita da ifMatch sul Blob.
let localWrites: Promise<void> = Promise.resolve();
export async function read(name: string) {
  if (local) {
    try {
      const data = await readFile(folder + name);
      return { data, etag: digest(data) };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  }
  const res = await get(name, { access: "private", useCache: false });
  if (!res) return null;
  if (res.statusCode !== 200) throw Error("Lettura");
  return {
    data: Buffer.from(await new Response(res.stream).arrayBuffer()),
    etag: res.blob.etag,
  };
}
export async function write(
  name: string,
  data: Buffer,
  type: string,
  etag?: string,
) {
  if (local) {
    const task = localWrites.then(async () => {
      await mkdir(folder, { recursive: true });
      const existing = await read(name);
      if (existing?.etag !== etag) throw new Conflict();
      const path = folder + name;
      await writeFile(path + ".new", data);
      await rename(path + ".new", path);
    });
    localWrites = task.catch(() => {});
    await task;
  } else {
    try {
      if (etag?.startsWith("W/"))
        etag = confirmedTag(etag, (await head(name)).etag);
      await put(name, data, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: !!etag,
        ifMatch: etag,
        contentType: type,
        cacheControlMaxAge: 60,
      });
    } catch (e) {
      if (
        e instanceof Error &&
        /precondition|already exists|condition failed|etag/i.test(
          e.name + " " + e.message,
        )
      )
        throw new Conflict();
      throw e;
    }
  }
}
export async function load() {
  const item = await read("catalogo-v1.json");
  return {
    db: item ? archive.parse(unpack(item.data)) : fresh(),
    etag: item?.etag,
  };
}
export async function save(db: Archive, etag?: string) {
  const bytes = pack(archive.parse(db));
  await write(
    "catalogo-v1.json",
    bytes,
    bytes[0] === 31 ? "application/octet-stream" : "application/json",
    etag,
  );
}
export async function asset(data: Buffer, type: "jpg" | "mp3") {
  const id = digest(data),
    name = id + "." + type;
  if (!(await read(name)))
    try {
      await write(name, data, type === "jpg" ? "image/jpeg" : "audio/mpeg");
    } catch (e) {
      if (!(e instanceof Conflict)) throw e;
    }
  return id;
}
