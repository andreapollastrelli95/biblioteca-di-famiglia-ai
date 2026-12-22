import { pack, unpack } from "./codec";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { digest } from "./access";
import { archive, fresh, type Archive } from "./schema";
import {
  Conflict,
  objectName,
  type ObjectStore,
  type StoredObject,
} from "./object-store";
export { Conflict } from "./object-store";
export { confirmedTag } from "./blob-store";

export const local = !process.env.VERCEL && process.env.LOCAL_ARCHIVE === "1";
const qa = process.env.TEST_STORAGE?.match(/^qa-[a-z0-9]+$/);
const folder = qa ? "tmp/" + qa[0] + "/" : "private/db/";
export const backend = local
  ? qa && process.env.BIBLIOTECA_TEST_D1 === "1"
    ? "sqlite"
    : "local"
  : process.env.BIBLIOTECA_STORAGE === "blob"
    ? "blob"
    : "d1";

let localWrites: Promise<void> = Promise.resolve();
const files: ObjectStore = {
  async read(name) {
    try {
      const data = await readFile(folder + name);
      return { data, etag: digest(data) };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  },
  async write(name, data, _type, etag) {
    const task = localWrites.then(async () => {
      await mkdir(folder, { recursive: true });
      const existing = await files.read(name);
      if (existing?.etag !== etag) throw new Conflict();
      await writeFile(folder + name + ".new", data);
      await rename(folder + name + ".new", folder + name);
    });
    localWrites = task.catch(() => {});
    await task;
  },
};
let selected: Promise<ObjectStore> | undefined;
let measure:
  | (() => Promise<{ bytes: number; limit: number; warning: boolean }>)
  | undefined;
async function provider(): Promise<ObjectStore> {
  if (backend === "local") return files;
  if (backend === "blob") return (await import("./blob-store")).blobStore;
  const { cloudQuery, d1Store, initializeD1, storageUsage, assertDedicatedD1 } =
    await import("./d1-store");
  if (backend === "d1") {
    await assertDedicatedD1();
    const query = cloudQuery();
    measure = () => storageUsage(query);
    return d1Store(query);
  }
  const [{ DatabaseSync }, { sqliteQuery }] = await Promise.all([
    import("node:sqlite"),
    import("./d1-local"),
  ]);
  await mkdir(folder, { recursive: true });
  const query = sqliteQuery(new DatabaseSync(folder + "storage.sqlite"));
  await initializeD1(query);
  measure = () => storageUsage(query);
  return d1Store(query);
}
export async function capacity() {
  await store();
  return { backend, usage: measure ? await measure() : null };
}
function store() {
  selected ??= provider().catch((e) => {
    selected = undefined;
    throw e;
  });
  return selected;
}

const images = new Map<string, StoredObject>();
let imageBytes = 0;
const maxCache = 12_000_000;
export async function read(name: string) {
  objectName(name);
  if (name.endsWith(".jpg")) {
    const cached = images.get(name);
    if (cached) {
      images.delete(name);
      images.set(name, cached);
      return cached;
    }
    const value = await (await store()).read(name);
    if (value && value.data.length <= 950000) {
      while (images.size >= 100 || imageBytes + value.data.length > maxCache) {
        const oldest = images.keys().next().value;
        if (!oldest) break;
        imageBytes -= images.get(oldest)!.data.length;
        images.delete(oldest);
      }
      if (!images.has(name)) {
        images.set(name, value);
        imageBytes += value.data.length;
      }
    }
    return value;
  }
  return (await store()).read(name);
}
export async function write(
  name: string,
  data: Buffer,
  type: string,
  etag?: string,
) {
  return (await store()).write(objectName(name), data, type, etag);
}
export async function load() {
  const item = await read("catalogo-v1.json");
  if (!item && !local) throw Error("Archivio non popolato");
  return {
    db: item ? archive.parse(unpack(item.data)) : fresh(),
    etag: item?.etag,
  };
}
export async function save(db: Archive, etag?: string) {
  const data = pack(archive.parse(db));
  return write(
    "catalogo-v1.json",
    data,
    data[0] === 31 ? "application/octet-stream" : "application/json",
    etag,
  );
}
export async function asset(data: Buffer, type: "jpg") {
  const id = digest(data),
    name = id + "." + type;
  try {
    await write(name, data, "image/jpeg");
  } catch (e) {
    if (!(e instanceof Conflict) || !(await read(name))?.data.equals(data))
      throw e;
  }
  return id;
}
