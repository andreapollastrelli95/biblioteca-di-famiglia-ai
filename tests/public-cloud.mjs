// Solo verifiche pubbliche senza autorizzazioni, cookie o dati personali.
import assert from "node:assert/strict";
const base = "https://biblioteca-di-famiglia-ai.vercel.app";
const check = async (path, status) => {
  const response = await fetch(base + path, {
    redirect: "error",
    signal: AbortSignal.timeout(25000),
  });
  assert.equal(response.status, status);
  if (path.startsWith("/api/"))
    assert.match(response.headers.get("cache-control"), /no-store/);
  else if (path === "/") assert.match(await response.text(), /Biblioteca/);
  console.log(path, status);
};
for (const [url, status] of [
  ["/", 200],
  ["/manifest.webmanifest", 200],
  ["/api/library", 401],
  ["/api/file", 401],
  ["/api/status", 401],
])
  await check(url, status);
