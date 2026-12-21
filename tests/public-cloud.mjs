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
  else if (path === "/manifest.webmanifest") {
    const manifest = await response.json();
    assert.equal(manifest.display, "standalone");
    assert.equal(manifest.scope, "/");
    assert.equal(manifest.start_url, "/");
    for (const width of [192, 512]) {
      assert(
        manifest.icons.some(
          (i) =>
            i.sizes === width + "x" + width &&
            i.src === "/icon-" + width + ".png",
        ),
      );
    }
  } else if (path.endsWith(".png")) {
    const size = Number(path.match(/(\d+)\.png$/)[1]);
    const png = Buffer.from(await response.arrayBuffer());
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
  console.log(path, status);
};
for (const [url, status] of [
  ["/", 200],
  ["/manifest.webmanifest", 200],
  ["/sw.js", 200],
  ["/offline.html", 200],
  ["/icon-180.png", 200],
  ["/icon-192.png", 200],
  ["/icon-512.png", 200],
  ["/api/library", 401],
  ["/api/file", 401],
  ["/api/status", 401],
])
  await check(url, status);
for (const action of [
  "library",
  "audio",
  "generate",
  "cover",
  "restore-audio",
  "description",
  "catalog",
]) {
  const res = await fetch(base + "/api/" + action, {
    method: "POST",
    headers: { "X-Biblioteca": "1", Origin: base },
    redirect: "error",
    signal: AbortSignal.timeout(25000),
  });
  assert.equal(res.status, 401);
  assert.match(res.headers.get("cache-control"), /no-store/);
  console.log("POST anonima", action, res.status);
}
