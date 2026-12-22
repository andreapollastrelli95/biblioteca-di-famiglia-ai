import { chromium, webkit, devices, request } from "@playwright/test";
import assert from "node:assert/strict";
import { randomBytes, createHash, pbkdf2Sync } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const id = "qa-" + randomBytes(8).toString("hex");
const family = randomBytes(12).toString("base64url") + "È!";
const salt = randomBytes(16).toString("hex");
const familyKey = pbkdf2Sync(family, salt, 600000, 32, "sha256").toString(
  "hex",
);
const codes = [
  randomBytes(12).toString("hex"),
  randomBytes(12).toString("hex"),
];
const cfg = {
  key: randomBytes(42).toString("hex"),
  names: ["Lettore", "Ospite"],
  hashes: codes.map((c) =>
    createHash("sha256").update(c.toUpperCase()).digest("hex"),
  ),
  gift: "Un piccolo dono per chi ama leggere.",
};
const base = "http://127.0.0.1:39171";
mkdirSync("tmp", { recursive: true });
const stamp = new Date().toISOString();
const cover = "f".repeat(64);
const profile = {
  states: {},
  simple: false,
  opened: false,
  theme: "avorio",
  queries: [],
  listened: 0,
};
const concepts = Array.from({ length: 10 }, (_, i) => "Voce di verifica " + i);
const essay = process.env.QA_BOOK
  ? JSON.parse(readFileSync("private/lettura/9788815395122.json", "utf8"))
  : {
      original: "2025",
      access: "Informazioni limitate disponibili",
      scope: "Solo collaudo.",
      flash: "Testo breve.",
      argument: "Testo sintetico.",
      concepts,
      cases: "Un esempio.",
      lesson: "La lezione.",
      actions: concepts.slice(0, 2),
      critique: "Un limite.",
      memory: concepts.slice(0, 3),
      verdict: "Lettura utile.",
      extended: "Una riflessione ulteriore.",
      script: "Ogni lettura apre una porta. ".repeat(50).trim(),
      sources: [{ url: "https://example.org", name: "Fonte" }],
    };
const book = {
  id: crypto.randomUUID(),
  title: "Storia delle generazioni",
  alias: "Generations",
  author: "Autore di prova",
  publisher: "Edizioni",
  category: "Storia",
  year: "2025",
  isbn: "9788815395122",
  pages: "264",
  source: [],
  text: "",
  summary: "",
  level: 1,
  topics: [],
  history: [],
  added: stamp,
  updated: stamp,
  by: 0,
  essay,
  extension: {
    checked: "2026-12-22",
    worldview: "Valutazione sintetica di prova.",
    context: "Contesto editoriale sintetico.",
    questions: concepts.slice(0, 5),
    comparisons: "Confronto fra fonti di prova.",
    relevance: "Verifica dell’attualità.",
    surprises: concepts.slice(5),
    disciplines: concepts.slice(0, 2),
    sources: [
      { name: "Fonte supplementare", url: "https://example.org/supplemento" },
    ],
  },
  cover,
};
const folder = "tmp/" + id + "/";
mkdirSync(folder, { recursive: true });
const raw = JSON.stringify({
  rev: 1,
  books: [book],
  profiles: [profile, profile],
  diary: [],
});
writeFileSync(folder + "catalogo-v1.json", raw);
writeFileSync(folder + cover + ".jpg", readFileSync("public/salone.webp"));
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    "39171",
  ],
  {
    stdio: ["ignore", "pipe", "inherit"],
    env: {
      ...process.env,
      LOCAL_ARCHIVE: "1",
      TEST_STORAGE: id,
      FAMILY_SHARED_ACCESS: salt + "." + familyKey,
      FAMILY_CONFIG: Buffer.from(JSON.stringify(cfg)).toString("base64"),
    },
  },
);
const log = (...s) => console.log(...s);
let browser, p;
const click = async (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const wait = (t) => p.getByText(t, { exact: true }).first().waitFor();
const login = async (i) => {
  await click("Usa un codice personale");
  await p.getByLabel("Codice personale", { exact: true }).fill(codes[i]);
  await click("Entra in biblioteca");
};
const errors = [];
async function setup(b, width, height) {
  browser = await b.launch({ headless: true });
  const ctx = await browser.newContext({
    ...(width < 600 ? devices[b === webkit ? "iPhone 13" : "Pixel 7"] : {}),
    viewport: { width, height },
    locale: "it-IT",
  });
  p = await ctx.newPage();
  p.setDefaultTimeout(13000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    log("PAGE", e.message.slice(0, 320));
  });
  p.on("console", (m) => {
    if (m.type() === "error") log(m.text().slice(0, 200));
  });
  p.on("response", (r) => {
    if (r.status() >= 400 && r.status() !== 401)
      log("HTTP", r.status(), r.url().slice(0, 100));
  });
  await p.goto(base);
  await wait("Benvenuti");
  await p.evaluate(() => document.fonts.ready);
}
const overflow = async () =>
  assert(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );

try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(base)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 350));
  }
  for (const engine of [chromium, webkit]) {
    if (process.env.QA_BOOK && engine === webkit) continue;
    await setup(engine, engine === webkit ? 390 : 1240, 844);
    await overflow();
    let audio = 0,
      reading = 0;
    p.on("request", (r) => {
      if (r.url().includes("/api/audio")) audio++;
      if (/\/api\/(generate|gemini|catalog)/.test(r.url())) reading++;
    });
    if (engine === chromium) await login(0);
    else {
      await p.locator("#code").fill(family);
      await click("Entra in biblioteca");
    }
    await p.getByRole("searchbox").fill("generazioni");
    await p.locator(".volume").click();
    await wait("Fonti consultate");
    await overflow();
    assert.equal(await p.locator("article section").count(), 16);
    await p
      .getByRole("navigation", { name: "Indice della scheda" })
      .getByRole("link", { name: "Il pensiero profondo dell’autore" })
      .click();
    assert.equal(
      await p.locator("article section:target h2").textContent(),
      "Il pensiero profondo dell’autore",
    );
    assert.equal(
      await p.locator("article ol li").count(),
      25 + essay.actions.length,
    );
    assert.equal(
      await p.locator("article select.switch").inputValue(),
      "Sintesi + guida",
    );
    for (const mode of [
      "Flash",
      "Guida",
      "Sintesi",
      "Completa",
      "Sintesi + guida",
    ]) {
      await p.locator(".switch").selectOption(mode);
      assert.equal(
        await p.locator(".essay-index").count(),
        Number(mode === "Completa" || mode === "Sintesi + guida"),
      );
    }
    assert.equal(reading + audio, 0);
    if (process.env.QA_BOOK) {
      await p.setViewportSize({ width: 390, height: 844 });
      await overflow();
      await p.screenshot({ path: "tmp/reader.png" });
      if (!process.env.QA_NICOLA)
        await p.getByLabel("Voce della sintesi").selectOption("mespeak");
      const make = p.getByRole("button", { name: /Genera MP3/ });
      await make.dblclick();
      await p
        .locator("audio")
        .waitFor({ timeout: process.env.QA_NICOLA ? 245000 : 60000 });
      await p.waitForFunction(() =>
        Number.isFinite(document.querySelector("audio")?.duration),
      );
      const duration = await p.locator("audio").evaluate(async (a) => {
        await a.play();
        a.pause();
        a.currentTime = 20;
        return a.duration;
      });
      log("durata", duration);
      await p.getByLabel("Velocità di riproduzione").selectOption("1.5");
      assert.equal(
        await p.locator("audio").evaluate((a) => a.playbackRate),
        1.5,
      );
      await click("Biblioteca");
      await p.locator(".volume").click();
      if (!process.env.QA_NICOLA)
        await p.getByLabel("Voce della sintesi").selectOption("mespeak");
      await p.locator("audio").waitFor();
      assert.equal(audio, 1);
    }
    await click("Biblioteca");
    await click("+ Aggiungi libro");
    if (engine === chromium)
      await p.getByLabel("ISBN", { exact: true }).fill(book.isbn);
    else await p.getByLabel("Titolo", { exact: true }).fill(book.alias);
    await p.getByRole("button", { name: /ELABORA/ }).click();
    await wait("Fonti consultate");
    if (engine === chromium) {
      await click("Impostazioni");
      await p.getByText(/Chiave assente.*Uso familiare in Italia/).waitFor();
      const secret = randomBytes(30).toString("hex");
      await p.getByLabel("Inserisci API Key").fill(secret);
      await click("Salva");
      await p.getByText(/Chiave presente.*salvata e cifrata/).waitFor();
      assert(!readFileSync(folder + "gemini-v1.bin").includes(secret));
      await click("Verifica connessione");
      await p.getByText(/Cifratura verificata/).waitFor();
      await click("Rimuovi chiave");
      await p.getByText(/Chiave rimossa/).waitFor();
    } else {
      assert.equal(
        await p.getByRole("button", { name: "Impostazioni" }).count(),
        0,
      );
      assert.equal((await p.request.get(base + "/api/gemini")).status(), 403);
      assert.equal(
        (await p.request.get(base + "/api/voice-settings")).status(),
        403,
      );
    }
    await click("Esci");
    await wait("Benvenuti");
    assert.equal((await p.request.get(base + "/api/library")).status(), 401);
    assert.equal(readFileSync(folder + "catalogo-v1.json", "utf8"), raw);
    assert.equal(errors.length, 0);
    log(engine.name(), "OK");
    await browser.close();
  }
} finally {
  await browser?.close();
  child.kill();
}
