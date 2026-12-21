import { gzipSync, gunzipSync } from "node:zlib";
export const maxRaw = 40000000;
export const maxStored = 16000000;
export function pack(data: unknown) {
  const raw = Buffer.from(JSON.stringify(data));
  if (raw.length > maxRaw) throw Error("Capienza");
  const encoded = raw.length > 96000 ? gzipSync(raw, { level: 4 }) : raw;
  if (encoded.length > maxStored) throw Error("Capienza");
  return encoded;
}
export function unpack(bytes: Buffer, limit = maxRaw) {
  if (bytes.length > maxStored) throw Error("Capienza");
  const raw =
    bytes[0] === 31 && bytes[1] === 139
      ? gunzipSync(bytes, { maxOutputLength: limit })
      : bytes;
  if (raw.length > limit) throw Error("Capienza");
  return JSON.parse(raw.toString("utf8"));
}
export function streamJSON(data: unknown) {
  const payload = Buffer.from(JSON.stringify(data));
  const compressed = payload.length > 96000;
  const bytes = compressed ? gzipSync(payload, { level: 4 }) : payload;
  let offset = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.length) {
        controller.close();
        return;
      }
      controller.enqueue(
        new Uint8Array(bytes.subarray(offset, offset + 65536)),
      );
      offset += 65536;
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": compressed
        ? "application/gzip"
        : "application/json; charset=utf-8",
      "Cache-Control": "private, no-store, no-transform",
      Vary: "Cookie",
    },
  });
}
