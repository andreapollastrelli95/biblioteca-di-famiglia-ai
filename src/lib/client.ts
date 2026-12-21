import type { Book, Session, Progress } from "./schema";
export type Save = (change: Partial<Session>) => Promise<Session | undefined>;
export type Update = (
  b: Book,
  changes: Partial<Progress>,
) => Promise<Session | undefined>;
export async function api<T = Session>(
  path: string,
  data?: unknown,
): Promise<T> {
  const binary = data instanceof Blob;
  const res = await fetch("/api/" + path, {
    method: data === undefined ? "GET" : "POST",
    cache: "no-store",
    headers: {
      "X-Biblioteca": "1",
      ...(data !== undefined
        ? { "Content-Type": binary ? "image/jpeg" : "application/json" }
        : {}),
    },
    body: data === undefined ? undefined : binary ? data : JSON.stringify(data),
  });
  if (!res.ok) {
    const info = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== "login") window.location.reload();
    throw Error(info.error || "Servizio non disponibile. Riprova.");
  }
  return res.json();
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
