// Optional integration test. Run with an isolated SQLite copy already staged by storage-migrate.
import { chromium, devices, request } from "@playwright/test";
import { spawn } from "node:child_process";
import {
  randomBytes,
  createHash,
  createHmac,
  pbkdf2Sync,
  randomUUID,
} from "node:crypto";
import { gunzipSync } from "node:zlib";
import { copyFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const input = process.env.D1_QA_ARCHIVE;
if (!/^qa-[a-z0-9]+$/.test(input || "")) throw Error("Archivio QA richiesto");
const name = "qa-d1e2e" + randomBytes(6).toString("hex");
mkdirSync("tmp/" + name);
copyFileSync(
  "tmp/" + input + "/storage.sqlite",
  "tmp/" + name + "/storage.sqlite",
);

const port = process.env.D1_QA_PORT === "39190" ? "39190" : "39188";
const baseURL = "http://127.0.0.1:" + port;
const codes = [
  randomBytes(12).toString("hex"),
  randomBytes(12).toString("hex"),
];
const hashes = codes.map((x) =>
  createHash("sha256").update(x.toUpperCase()).digest("hex"),
);
const salt = randomBytes(16).toString("hex"),
  family = pbkdf2Sync(
    randomBytes(20).toString("hex"),
    salt,
    600000,
    32,
    "sha256",
  ).toString("hex");
const config = {
  names: ["Prova", "Ospite"],
  hashes,
  key: randomBytes(48).toString("hex"),
  gift: "Dedica di collaudo",
};
const settings = {
  baseURL,
  extraHTTPHeaders: { "X-Biblioteca": "1", Origin: baseURL },
};
const marker = "Lettura di collaudo " + randomUUID().slice(0, 8);
let child, browser;
async function start() {
  child = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", port],
    {
      stdio: "ignore",
      windowsHide: true,
      env: {
        ...process.env,
        LOCAL_ARCHIVE: "1",
        BIBLIOTECA_TEST_D1: "1",
        TEST_STORAGE: name,
        FAMILY_CONFIG: Buffer.from(JSON.stringify(config)).toString("base64"),
        FAMILY_SHARED_ACCESS: salt + "." + family,
      },
    },
  );
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(baseURL)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw Error("Avvio server");
}
async function stop() {
  if (!child || child.exitCode !== null) return;
  await new Promise((resolve) => {
    child.once("exit", resolve);
    child.kill();
  });
}
async function decode(r) {
  assert.equal(r.status(), 200);
  const b = await r.body();
  return JSON.parse((b[0] === 31 ? gunzipSync(b) : b).toString());
}
async function login(c, who) {
  const { nonce } = await decode(await c.post("/api/challenge", { data: {} }));
  const proof = createHmac(
    "sha256",
    Buffer.from(who === 2 ? family : hashes[who], "hex"),
  )
    .update("biblioteca.login.v1." + nonce)
    .digest("hex");
  const r = await c.post("/api/login", {
    data: { nonce, proof, ...(who === 2 ? { family: true } : {}) },
  });
  assert.equal(r.status(), 200);
}
const library = async (c) => decode(await c.get("/api/library"));
const entry = {
  title: marker,
  author: "Prova",
  publisher: "Edizione sintetica",
  isbn: "",
  year: "2026",
  pages: "80",
  category: "Prova",
};
try {
  await start();
  const admin = await request.newContext(settings),
    guest = await request.newContext(settings),
    outsider = await request.newContext(settings);
  assert.equal((await outsider.get("/api/library")).status(), 401);
  await login(admin, 0);
  await login(guest, 2);
  const first = await library(admin);
  assert.equal(first.books.length, 87);
  assert.equal(first.books.filter((b) => b.essay?.script).length, 86);
  assert.equal(first.books.filter((b) => b.cover).length, 86);
  assert.equal(first.books.filter((b) => b.extension).length, 5);
  assert.equal(first.books.filter((b) => !b.isbn && !b.essay).length, 1);
  assert.equal(
    (
      await guest.post("/api/entry", { data: { ...entry, rev: first.rev } })
    ).status(),
    403,
  );
  assert.equal((await guest.get("/api/storage-status")).status(), 403);
  const status = await decode(await admin.get("/api/storage-status"));
  assert.equal(status.backend, "sqlite");
  assert(status.usage.bytes > 1000000 && !status.usage.warning);
  const cover = first.books.find((b) => b.cover).cover;
  assert.equal(
    (await outsider.get("/api/file?id=" + cover + ".jpg")).status(),
    401,
  );
  const jpg = await guest.get("/api/file?id=" + cover + ".jpg");
  assert.equal(jpg.status(), 200);
  assert.equal(
    createHash("sha256")
      .update(await jpg.body())
      .digest("hex"),
    cover,
  );
  assert.equal(
    (await guest.post("/api/audio", { data: { id: "prova" } })).status(),
    404,
  );
  const a = await decode(
    await admin.post("/api/entry", { data: { ...entry, rev: first.rev } }),
  );
  const id = a.books.find((b) => b.title === marker).id;
  assert.equal(
    (
      await admin.post("/api/entry", { data: { ...entry, rev: a.rev } })
    ).status(),
    409,
  );
  assert.equal(
    (
      await admin.post("/api/entry", {
        data: { ...entry, id, rev: first.rev, pages: "81" },
      })
    ).status(),
    409,
  );
  const b = await decode(
    await admin.post("/api/entry", {
      data: { ...entry, id, rev: a.rev, pages: "81" },
    }),
  );
  assert.equal(b.books.find((b) => b.id === id).pages, "81");
  const beforeRestart = await library(guest);
  await stop();
  await start();
  const after = await library(guest);
  assert.deepEqual(after, beforeRestart);
  assert.deepEqual(
    after.books.filter((b) => b.id !== id),
    first.books,
  );
  const fatherTest = await request.newContext(settings);
  await login(fatherTest, 1);
  const father = await library(fatherTest);
  assert.equal(father.me.opened, false);
  assert.equal(father.gift, config.gift);
  await fatherTest.dispose();

  browser = await chromium.launch();
  for (const [label, config] of [
    ["desktop", { viewport: { width: 1366, height: 850 } }],
    ["iphone", devices["iPhone 13"]],
  ]) {
    const ctx = await browser.newContext({
        ...config,
        ...settings,
        serviceWorkers: "block",
      }),
      p = await ctx.newPage();
    await login(ctx.request, 2);
    await ctx.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === baseURL)
        return route.continue();
      return route.abort();
    });
    await p.goto(baseURL);
    const item = after.books.find((b) => b.extension && b.cover);
    await p.getByRole("searchbox").fill(item.isbn);
    await p.locator(".volume").click();
    await p.getByRole("navigation", { name: "Indice della scheda" }).waitFor();
    assert.equal(await p.locator(".reader section").count(), 16);
    await p.locator(".reader .jacket").evaluate((img) => img.decode());
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    if (label === "iphone" && process.env.NICOLA_ASSETS) {
      // Reuse the same reference narration as the previous release benchmark.
      await p.getByRole("button", { name: "Biblioteca", exact: true }).click();
      await p.getByRole("searchbox").fill("9788815395122");
      await p.locator(".volume").click();
      const response = p.waitForResponse(
        (r) => new URL(r.url()).pathname === "/api/audio",
        { timeout: 245000 },
      );
      await p.getByRole("button", { name: /Genera MP3/ }).click();
      assert.equal((await response).status(), 200);
      const audio = p.locator("audio");
      await audio.waitFor({ timeout: 15000 });
      await p.waitForFunction(() =>
        Number.isFinite(document.querySelector("audio")?.duration),
      );
      const seconds = await p.locator("audio").evaluate(async (a) => {
        await a.play();
        a.pause();
        return a.duration;
      });
      assert(seconds >= 95 && seconds <= 150);
      console.log("Nicola MP3", seconds.toFixed(2), "s");
    }
    console.log(label, "OK");
    await ctx.close();
  }
  for (const ctx of [admin, guest, outsider]) await ctx.dispose();
  console.log(
    "Integrità, controlli accesso, inserimento, modifica e riavvio OK",
  );
} catch (e) {
  console.error("Collaudo D1 interrotto", e?.name, e?.actual ?? "");
  process.exitCode = 1;
} finally {
  await browser?.close();
  await stop();
}
