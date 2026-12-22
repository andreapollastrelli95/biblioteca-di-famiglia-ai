import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";
import { maxStored } from "./codec";
import { Conflict, objectName, type ObjectStore } from "./object-store";

type Statement = { sql: string; params?: string[] };
const result = z.object({
  success: z.literal(true),
  results: z.array(z.record(z.string(), z.unknown())),
  meta: z.object({ changes: z.number().optional() }).optional(),
});
export type D1Query = (batch: Statement[]) => Promise<z.infer<typeof result>[]>;
const fragment = 192000;
const maxBytes = 150_000_000;
const binding = z.object({
  account: z.string().regex(/^[a-f0-9]{32}$/),
  database: z.uuid(),
  token: z.string().min(20),
});

export function cloudQuery(env = process.env): D1Query {
  const { account, database, token } = binding.parse({
    account: env.BIBLIOTECA_D1_ACCOUNT,
    database: env.BIBLIOTECA_D1_DATABASE,
    token: env.BIBLIOTECA_D1_TOKEN,
  });
  const url =
    "https://api.cloudflare.com/client/v4/accounts/" +
    account +
    "/d1/database/" +
    database +
    "/query";
  return async (batch) => {
    const response = await fetch(url, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ batch }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok)
      throw Error(
        response.status === 429
          ? "Quota archivio"
          : "Archivio non raggiungibile",
      );
    const payload = z
      .object({ success: z.literal(true), result: z.array(result) })
      .parse(await response.json());
    if (payload.result.length !== batch.length)
      throw Error("Risposta archivio incompleta");
    return payload.result;
  };
}
export async function assertDedicatedD1(env = process.env) {
  const { account, database, token } = binding.parse({
    account: env.BIBLIOTECA_D1_ACCOUNT,
    database: env.BIBLIOTECA_D1_DATABASE,
    token: env.BIBLIOTECA_D1_TOKEN,
  });
  const url =
    "https://api.cloudflare.com/client/v4/accounts/" +
    account +
    "/d1/database/" +
    database;
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + token },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error("Destinazione");
  z.object({
    success: z.literal(true),
    result: z.object({
      uuid: z.literal(database),
      jurisdiction: z.literal("eu"),
      name: z.literal("biblioteca-di-famiglia-ai"),
    }),
  }).parse(await response.json());
}

export const d1Schema = [
  "CREATE TABLE IF NOT EXISTS objects (name TEXT PRIMARY KEY, version TEXT NOT NULL, media TEXT NOT NULL, bytes INTEGER NOT NULL CHECK (bytes > 0), pieces INTEGER NOT NULL CHECK (pieces > 0)) WITHOUT ROWID",
  "CREATE TABLE IF NOT EXISTS parts (name TEXT NOT NULL REFERENCES objects(name), idx INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY (name, idx)) WITHOUT ROWID",
  "CREATE TABLE IF NOT EXISTS usage (singleton INTEGER PRIMARY KEY CHECK (singleton = 1), bytes INTEGER NOT NULL CHECK (bytes >= 0))",
  "INSERT OR IGNORE INTO usage (singleton,bytes) SELECT 1,COALESCE(SUM(bytes),0) FROM objects",
  "CREATE TRIGGER IF NOT EXISTS usage_add AFTER INSERT ON objects BEGIN UPDATE usage SET bytes=bytes+NEW.bytes WHERE singleton=1; END",
  "CREATE TRIGGER IF NOT EXISTS usage_update AFTER UPDATE OF bytes ON objects BEGIN UPDATE usage SET bytes=bytes+NEW.bytes-OLD.bytes WHERE singleton=1; END",
];

export const initializeD1 = (query: D1Query) =>
  query(d1Schema.map((sql) => ({ sql })));
export async function storageUsage(query: D1Query) {
  const [a] = await query([
    { sql: "SELECT bytes FROM usage WHERE singleton=1" },
  ]);
  const bytes = z.number().int().nonnegative().parse(a.results[0]?.bytes);
  return { bytes, limit: maxBytes, warning: bytes >= maxBytes * 0.8 };
}

function keyBytes(value: string) {
  if (!/^[a-fA-F0-9]{64}$/.test(value))
    throw Error("Chiave archivio non configurata");
  return Buffer.from(value, "hex");
}

export function d1Store(
  query = cloudQuery(),
  key = keyBytes(process.env.BIBLIOTECA_STORAGE_KEY ?? ""),
): ObjectStore {
  if (key.byteLength !== 32) throw Error("Chiave archivio");
  return {
    async read(name) {
      objectName(name);
      const [a] = await query([
        {
          sql: "SELECT version, bytes, pieces, idx, payload FROM objects JOIN parts USING (name) WHERE name=? ORDER BY idx",
          params: [name],
        },
      ]);
      if (!a.results.length) return null;
      const rows = z
        .array(
          z.object({
            version: z.uuid(),
            bytes: z.number().int().positive(),
            pieces: z.number().int().positive(),
            idx: z.number().int().nonnegative(),
            payload: z.string().min(1).max(fragment),
          }),
        )
        .parse(a.results);
      const top = rows[0];
      if (
        rows.length !== top.pieces ||
        rows.some((r, i) => r.idx !== i || r.version !== top.version)
      )
        throw Error("Oggetto incompleto");
      const sealed = Buffer.from(rows.map((r) => r.payload).join(""), "base64");
      if (
        sealed.length !== top.bytes ||
        sealed.length < 29 ||
        sealed.length > maxStored + 28
      )
        throw Error("Lunghezza oggetto");
      const d = createDecipheriv("aes-256-gcm", key, sealed.subarray(0, 12));
      d.setAAD(Buffer.from(name + "\n" + top.version));
      d.setAuthTag(sealed.subarray(12, 28));
      return {
        data: Buffer.concat([d.update(sealed.subarray(28)), d.final()]),
        etag: top.version,
      };
    },
    async write(name, data, type, etag) {
      objectName(name);
      if (!data.length || data.length > maxStored) throw Error("Capienza");
      const version = randomBytes(16);
      // UUID v4 indipendente dalla versione precedente, anche a parità di contenuto.
      version[6] = (version[6] & 15) | 64;
      version[8] = (version[8] & 63) | 128;
      const hex = version.toString("hex");
      const tag = hex.replace(
        /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
        "$1-$2-$3-$4-$5",
      );
      const iv = randomBytes(12);
      const c = createCipheriv("aes-256-gcm", key, iv);
      c.setAAD(Buffer.from(name + "\n" + tag));
      const cipher = Buffer.concat([c.update(data), c.final()]);
      const bytes = cipher.length + 28;
      const encoded = Buffer.concat([iv, c.getAuthTag(), cipher]).toString(
        "base64",
      );
      const parts = encoded.match(/.{1,192000}/g)!;
      const rest = [tag, type, String(bytes), String(parts.length)];
      const batch: Statement[] = [
        etag === undefined
          ? {
              sql: "INSERT INTO objects (version,media,bytes,pieces,name) SELECT ?,?,CAST(? AS INTEGER),CAST(? AS INTEGER),? WHERE (SELECT bytes FROM usage WHERE singleton=1)+CAST(? AS INTEGER)<=CAST(? AS INTEGER) ON CONFLICT(name) DO NOTHING",
              params: [...rest, name, String(bytes), String(maxBytes)],
            }
          : {
              sql: "UPDATE objects SET version=?,media=?,bytes=CAST(? AS INTEGER),pieces=CAST(? AS INTEGER) WHERE name=? AND version=? AND (SELECT bytes FROM usage WHERE singleton=1)-bytes+CAST(? AS INTEGER)<=CAST(? AS INTEGER)",
              params: [...rest, name, etag, String(bytes), String(maxBytes)],
            },
      ];
      parts.forEach((value, i) =>
        batch.push({
          sql: "INSERT INTO parts (name,idx,payload) SELECT name,CAST(? AS INTEGER),? FROM objects WHERE name=? AND version=? ON CONFLICT(name,idx) DO UPDATE SET payload=excluded.payload",
          params: [String(i), value, name, tag],
        }),
      );
      // Retire only old fragments of the same object in the successful atomic write.
      batch.push({
        sql: "DELETE FROM parts WHERE name=? AND idx>=CAST(? AS INTEGER) AND EXISTS (SELECT 1 FROM objects WHERE name=? AND version=?)",
        params: [name, String(parts.length), name, tag],
      });
      const output = await query(batch);
      if (output[0]?.meta?.changes !== 1) throw new Conflict();
    },
  };
}
