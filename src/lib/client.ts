import type { Book, Session, Progress } from "./schema";
export type Save = (change: Partial<Session>) => Promise<Session | undefined>;
export type Update = (
  b: Book,
  changes: Partial<Progress>,
) => Promise<Session | undefined>;
export async function decode<T>(res: Response): Promise<T> {
  if (res.headers.get("content-type")?.startsWith("application/gzip")) {
    if (typeof DecompressionStream !== "undefined" && res.body)
      return new Response(
        res.body.pipeThrough(new DecompressionStream("gzip")),
      ).json();
    const { gunzipSync, strFromU8 } = await import("fflate");
    return JSON.parse(
      strFromU8(gunzipSync(new Uint8Array(await res.arrayBuffer()))),
    );
  }
  return res.json();
}
export async function api<T = Session>(
  path: string,
  data?: unknown,
): Promise<T> {
  const binary = data instanceof Blob;
  let body: BodyInit | undefined =
    data === undefined ? undefined : binary ? data : JSON.stringify(data);
  let compressed = false;
  if (path === "library" && typeof body === "string" && body.length > 90000) {
    const blob = new Blob([body]);
    if (blob.size > 40000000) throw Error("Salva meno schede per volta.");
    if (typeof CompressionStream !== "undefined")
      body = await new Response(
        blob.stream().pipeThrough(new CompressionStream("gzip")),
      ).blob();
    else {
      const { gzipSync, strToU8 } = await import("fflate");
      body = new Blob([new Uint8Array(gzipSync(strToU8(body)))]);
    }
    compressed = true;
    if (body.size > 3700000)
      throw Error("Importazione troppo grande. Scegli meno schede per volta.");
  }
  const res = await fetch("/api/" + path, {
    method: data === undefined ? "GET" : "POST",
    cache: "no-store",
    headers: {
      "X-Biblioteca": "1",
      ...(data !== undefined
        ? {
            "Content-Type": compressed
              ? "application/gzip"
              : binary
                ? "image/jpeg"
                : "application/json",
          }
        : {}),
    },
    body,
  });
  if (!res.ok) {
    const info = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== "login") window.location.reload();
    throw Error(info.error || "Servizio non disponibile. Riprova.");
  }
  return decode<T>(res);
}
export const file = (id: string, type = "jpg") =>
  "/api/file?id=" + id + "." + type;
export function download(name: string, data: Blob | string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    typeof data === "string"
      ? new Blob([data], { type: "text/plain;charset=utf-8" })
      : data,
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
