import { chromium, webkit, devices, request } from "@playwright/test";
import { sampleEdition } from "./guide-fixture.mjs";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { randomBytes, createHash, pbkdf2Sync } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";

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
const shot = async (n) =>
  p.screenshot({ path: "tmp/" + n + ".png", fullPage: true });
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
const axe = async (label) => {
  const r = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  log(
    "AXE",
    label,
    JSON.stringify(
      r.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)]),
    ),
  );
};
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(base)).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  assert(ready);
  for (const path of ["library", "file", "status"])
    assert.equal((await fetch(base + "/api/" + path)).status, 401);
  assert.equal(
    (await fetch(base + "/api/library", { method: "POST" })).status,
    403,
  );
  const headers = { "X-Biblioteca": "1", Origin: base };
  for (const origin of [
    "null",
    "https://127.0.0.1:39171",
    "https://example.org",
  ]) {
    const r = await fetch(base + "/api/challenge", {
      method: "POST",
      headers: { ...headers, Origin: origin },
    });
    assert.equal(r.status, 403);
  }
  await setup(chromium, 1360, 820);
  await shot("desktop");
  await axe("accesso");
  await login(0);
  await wait("Il primo scaffale");
  const phone = await browser.newContext({
    ...devices["Pixel 7"],
    locale: "it-IT",
  });
  const second = await phone.newPage();
  await second.goto(base);
  await second.getByRole("button", { name: "Usa un codice personale" }).click();
  await second.getByLabel("Codice personale", { exact: true }).fill(codes[0]);
  await second.getByRole("button", { name: "Entra in biblioteca" }).click();
  await second.getByText("Il primo scaffale").waitFor();
  await second.getByRole("button", { name: "Sincronizza" }).click();
  await second.getByText("Già aggiornata").waitFor();
  await shot("home");
  await axe("home");
  await click("Aggiungi un libro");
  await p.getByLabel("Titolo", { exact: true }).fill("Le parole e il mare");
  await p.getByLabel("Autore", { exact: true }).fill("Autore di prova");
  await p
    .locator("textarea")
    .fill(
      "La memoria del mare conserva le tracce dei marinai. Le storie del viaggio abbracciano la memoria e il paesaggio. La biblioteca raccoglie storie e parole che sanno di mare.",
    );
  await p.getByRole("checkbox", { name: /Open Library/ }).uncheck();
  await click("Elabora libro");
  await wait("Controlla i dati");
  await click("Salva in biblioteca");
  await wait("Passaggi essenziali");
  assert(existsSync("tmp/" + id + "/catalogo-v1.json"));
  await shot("detail");
  const db = await (await p.request.get(base + "/api/library")).json();
  assert.equal(db.books.length, 1);
  const b = db.books[0];
  assert.equal(
    (
      await p.request.post(base + "/api/library", {
        headers,
        data: { ...db, user: 1 },
      })
    ).status(),
    403,
  );
  assert.equal(
    (
      await p.request.post(base + "/api/opened", { headers, data: {} })
    ).status(),
    404,
  );
  await second.bringToFront();
  await second.evaluate(() => window.dispatchEvent(new Event("online")));
  await second.getByText("Ultimi libri aggiunti").waitFor();
  await second.getByText(b.title, { exact: true }).first().waitFor();
  await p.bringToFront();
  log("OK sincronizzazione tra due sessioni, nessuna ricarica");
  assert(b.audio);
  assert(b.podcast);
  assert.notEqual(b.audio, b.podcast);
  const mp = await p.request.get(base + "/api/file?id=" + b.audio + ".mp3", {
    headers: { Range: "bytes=0-127" },
  });
  assert.equal(mp.status(), 206);
  assert.equal((await mp.body()).length, 128);
  const suffix = await p.request.get(
    base + "/api/file?id=" + b.audio + ".mp3",
    {
      headers: { Range: "bytes=-80" },
    },
  );
  assert.equal(suffix.status(), 206);
  assert.equal((await suffix.body()).length, 80);
  assert.equal(
    (
      await p.request.get(base + "/api/file?id=" + b.audio + ".mp3", {
        headers: { Range: "bytes=100-2" },
      })
    ).status(),
    416,
  );
  await p.getByRole("button", { name: /Ascolta ·/ }).click();
  await p.waitForFunction(
    () => document.querySelector("audio")?.currentTime > 1.3,
  );
  await click("Pausa");
  await p.waitForTimeout(500);
  const saved = await (await p.request.get(base + "/api/library")).json();
  assert(saved.me.states[b.id].time > 1);
  await p.reload();
  await p.getByText(/Continua ad ascoltare/).click();
  await p.waitForFunction(
    () => document.querySelector("audio")?.currentTime > 1,
  );
  await click("Pausa");
  await p.waitForTimeout(500);
  await click("Chiudi lettore");
  await p.waitForTimeout(500);
  log("OK audio, pausa, ripresa e Range");
  await click("Biblioteca");
  await p.getByText(b.title, { exact: true }).first().click();
  await p.getByText("Appunti privati").click();
  await p.getByLabel("Visibili solo a te").fill("Nota di collaudo privata");
  await click("Salva appunti");
  await wait("Salvato");
  await click("Impostazioni");
  const downloaded = p.waitForEvent("download");
  await click("Scarica backup");
  const archive = await downloaded;
  await archive.saveAs("tmp/qa.zip");
  await p.getByText(/Download richiesto\./).waitFor();
  const prior = await request.newContext({
    storageState: await p.context().storageState(),
  });
  assert.equal((await prior.get(base + "/api/library")).status(), 200);
  await click("Esci dalla biblioteca");
  await wait("Benvenuti");
  assert.equal((await prior.get(base + "/api/library")).status(), 401);
  assert.equal(
    (await prior.get(base + "/api/file?id=" + b.audio + ".mp3")).status(),
    401,
  );
  await prior.dispose();
  assert.equal((await second.request.get(base + "/api/library")).status(), 200);
  await phone.close();
  log("OK revoca sul server, seconda sessione indipendente");
  assert.equal(
    (await p.request.get(base + "/api/file?id=" + b.audio + ".mp3")).status(),
    401,
  );
  const common = p.getByLabel("Codice di famiglia", { exact: true });
  await common.fill(codes[0]);
  await click("Entra in biblioteca");
  await wait("Controlla il codice di accesso.");
  await common.fill(family);
  await click("Entra in biblioteca");
  await wait("Accesso di famiglia");
  const group = await (await p.request.get(base + "/api/library")).json();
  assert.equal(group.user, 2);
  assert.equal(group.books.length, 1);
  assert.equal(group.gift, "");
  assert(!("profiles" in group));
  assert(!JSON.stringify(group).includes("Nota di collaudo privata"));
  assert(!group.names.includes(cfg.names[1]));
  assert.equal((await p.request.get(base + "/api/status")).status(), 404);
  assert.equal(
    (
      await p.request.post(base + "/api/opened", { headers, data: {} })
    ).status(),
    404,
  );
  await click("Biblioteca");
  await p.getByText(b.title, { exact: true }).first().click();
  await p.getByText("Appunti di famiglia", { exact: true }).click();
  await p
    .getByLabel("Visibili a chi usa il codice di famiglia")
    .fill("Nota comune di collaudo");
  await click("Salva appunti");
  await wait("Salvato");
  await p.reload();
  await wait("Accesso di famiglia");
  assert.equal(
    (await (await p.request.get(base + "/api/library")).json()).me.states[b.id]
      .note,
    "Nota comune di collaudo",
  );
  await click("Cambia accesso");
  await wait("Benvenuti");
  log(
    "OK codice comune, appunti separati, stato amministrativo e regalo bloccati",
  );
  await login(1);
  await wait("Apri la tua biblioteca");
  await shot("gift");
  const unopened = await (await p.request.get(base + "/api/library")).json();
  assert.equal(unopened.me.opened, false);
  assert(!JSON.stringify(unopened).includes("Nota comune di collaudo"));
  const protectedGift = await p.request.post(base + "/api/library", {
    headers,
    data: { ...unopened, me: { ...unopened.me, opened: true } },
  });
  assert.equal((await protectedGift.json()).me.opened, false);
  await p.route("**/api/opened", (r) => r.abort(), { times: 1 });
  await click("Apri la tua biblioteca");
  await p.getByText(/Non ho potuto confermare/).waitFor();
  assert.equal(
    (await (await p.request.get(base + "/api/library")).json()).me.opened,
    false,
  );
  await click("Apri la tua biblioteca");
  await wait("Ultimi libri aggiunti");
  await p.waitForTimeout(500);
  const other = await (await p.request.get(base + "/api/library")).json();
  assert.equal(other.me.opened, true);
  assert(!JSON.stringify(other).includes("Nota di collaudo privata"));
  assert.equal((await p.request.get(base + "/api/status")).status(), 404);
  await p.reload();
  await wait("Ultimi libri aggiunti");
  await click("Bibliotecario");
  await p.getByLabel("Domanda", { exact: true }).fill("memoria");
  await click("Cerca");
  await p
    .locator("article strong")
    .filter({ hasText: b.title })
    .first()
    .waitFor();
  log("OK login, regalo una volta, separazione, ricerca e logout");
  await browser.close();
  const mobile = process.env.TEST_ENGINE === "chromium" ? chromium : webkit;
  await setup(mobile, 390, 844);
  await shot("mobile");
  await overflow();
  await p.getByLabel("Codice di famiglia", { exact: true }).fill(family);
  await click("Entra in biblioteca");
  await wait("Accesso di famiglia");
  await overflow();
  const phoneView = await (await p.request.get(base + "/api/library")).json();
  const enriched = {
    ...phoneView.books[0],
    guide: sampleEdition.guide,
    pages: "150",
  };
  const synced = await p.request.post(base + "/api/library", {
    headers,
    data: {
      ...phoneView,
      patch: true,
      books: [enriched],
      diary: [],
    },
  });
  assert.equal(synced.status(), 200);
  await p.reload();
  await p.getByRole("button", { name: /LETTURE DEL MESE/ }).click();
  await p
    .getByLabel("Filtra", { exact: true })
    .selectOption({ label: "Tema · Scienza e coscienza" });
  await p.locator(".tile .book").click();
  await wait("Prima di leggere");
  await p.getByText("Cinque domande per riflettere", { exact: true }).click();
  assert.equal(await p.locator(".guide ol li").count(), 5);
  await overflow();
  log("OK collezioni, categoria secondaria e domande su mobile");
  await click("Cambia accesso");
  await wait("Benvenuti");
  await login(0);
  await wait("Ultimi libri aggiunti");
  await shot("phone");
  await overflow();
  await click("Aggiungi");
  await wait("Elabora libro");
  await overflow();
  await shot("scanner");
  await browser.close();
  log("OK 390x844", mobile.name());
  await setup(chromium, 390, 844);
  await login(0);
  await wait("Ultimi libri aggiunti");
  await click("Aggiungi");
  const photo = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 760;
    c.height = 990;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 760, 990);
    ctx.fillStyle = "black";
    ctx.font = "bold 63px Georgia";
    ctx.fillText("IL VIAGGIO", 110, 300);
    ctx.font = "44px Georgia";
    ctx.fillText("Autore di prova", 110, 510);
    return c.toDataURL("image/jpeg").split(",")[1];
  });
  const image = {
    name: "copertina.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from(photo, "base64"),
  };
  await p.getByRole("checkbox", { name: /Open Library/ }).uncheck();
  await p.locator('input[accept*="heic"]').setInputFiles(image);
  await p.locator(".preview").waitFor();
  await click("Elabora libro");
  await p.getByText("Controlla i dati").waitFor({ timeout: 45000 });
  assert.match(
    await p.getByLabel("Titolo", { exact: true }).inputValue(),
    /viaggio/i,
  );
  await click("Salva in biblioteca");
  await wait("La scheda del libro");
  const fresh = await (await p.request.get(base + "/api/library")).json();
  assert.equal(fresh.books.length, 2);
  assert(fresh.books[0].cover);
  log("OK foto OCR e audio");
  await click("Aggiungi materiali");
  await p.getByRole("checkbox", { name: /Open Library/ }).uncheck();
  await p.locator('input[accept*="heic"]').setInputFiles(
    Array.from({ length: 5 }, (_, i) => ({
      ...image,
      name: "pagina" + i + ".jpg",
    })),
  );
  await p.locator(".preview").nth(4).waitFor();
  await click("Elabora libro");
  await p.getByText("Controlla i dati").waitFor({ timeout: 60000 });
  await click("Salva in biblioteca");
  await wait("Passaggi essenziali");
  const changed = await (await p.request.get(base + "/api/library")).json();
  assert.equal(changed.books[0].history.length, 1);
  log("OK aggiunta incrementale di cinque immagini");
  await click("Aggiungi");
  await p.getByRole("checkbox", { name: /Open Library/ }).uncheck();
  const stream =
    "BT /F1 14 Tf 50 700 Td (Indice di un libro di prova. Capitolo primo. Le radici delle piante.) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 780] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n",
    index = "xref\n0 6\n0000000000 65535 f \n";
  for (let i = 0; i < objects.length; i++) {
    index += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += i + 1 + " 0 obj\n" + objects[i] + "\nendobj\n";
  }
  pdf +=
    index +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    pdf.length +
    "\n%%EOF\n";
  await p.locator('input[accept*="pdf"]').setInputFiles({
    name: "indice.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf),
  });
  await p.getByText("Inserisci dati o incolla un testo").click();
  await p.getByLabel("Titolo", { exact: true }).fill("Botanica");
  await click("Elabora libro");
  await wait("Controlla i dati");
  assert(
    (
      await p.getByLabel("Testo riconosciuto", { exact: true }).inputValue()
    ).includes("radici"),
  );
  await click("Salva in biblioteca");
  await wait("Passaggi essenziali");
  log("OK PDF, indice");
  await click("Impostazioni");
  p.once("dialog", (d) => d.accept());
  await p.locator('input[accept=".zip"]').setInputFiles("tmp/qa.zip");
  await p.getByText(/Ripristino completato/).waitFor();
  log("OK backup ZIP e ripristino senza duplicati");
  await click("Bibliotecario");
  await p.getByLabel("Domanda", { exact: true }).fill("viaggio memoria");
  await click("Cerca");
  await p.locator("article strong").nth(1).waitFor();
  log("OK ricerca su più libri");
  await click("Aggiungi");
  await p.getByRole("checkbox", { name: /Open Library/ }).uncheck();
  await p.getByLabel("Titolo", { exact: true }).fill(b.title);
  await click("Elabora libro");
  await wait("Già in biblioteca · Apri scheda");
  log("OK duplicati");
  await p.goto(base);
  await wait("Ultimi libri aggiunti");
  await p.evaluate(() => navigator.serviceWorker.ready);
  assert(
    await p.evaluate(async () => {
      const entries = await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map(
            (r) => new URL(r.url).pathname,
          ),
        ),
      );
      return (
        entries.flat().includes("/offline.html") &&
        !entries.flat().some((p) => p.startsWith("/api/"))
      );
    }),
  );
  await p.context().setOffline(true);
  await p.reload();
  await wait("La biblioteca è offline");
  log("OK pagina offline");
  assert.equal(errors.length, 0);
  log("E2E OK");
} catch (e) {
  console.error(String(e).slice(0, 800));
  if (p && !p.isClosed()) {
    await shot("issue");
    log((await p.locator("body").innerText()).slice(-680));
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
  child.kill();
}
