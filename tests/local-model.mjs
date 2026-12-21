// Prova facoltativa. Scarica i pesi pubblici e usa solo un brano sintetico.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const code = randomBytes(14).toString("hex");
const config = {
  names: ["A", "B"],
  hashes: [code, randomBytes(14).toString("hex")].map((s) =>
    createHash("sha256").update(s.toUpperCase()).digest("hex"),
  ),
  key: randomBytes(32).toString("hex"),
  gift: "",
};
const base = "http://127.0.0.1:39571";
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    "39571",
  ],
  {
    stdio: "ignore",
    env: {
      ...process.env,
      FAMILY_CONFIG: Buffer.from(JSON.stringify(config)).toString("base64"),
      TEST_STORAGE: "qa-" + randomBytes(10).toString("hex"),
      LOCAL_ARCHIVE: "1",
      FAMILY_SHARED_ACCESS: "",
    },
  },
);
let ctx;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(base)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  ctx = await chromium.launchPersistentContext("tmp/ai-browser", {
    headless: true,
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  const p = await ctx.newPage();
  const start = Date.now();
  const log = (msg) =>
    console.log(Math.round((Date.now() - start) / 1000), msg);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  let bad = 0;
  ctx.on("request", (r) => {
    const url = new URL(r.url());
    if (
      url.pathname === "/api/generate" ||
      (url.origin !== base &&
        (!["GET", "HEAD"].includes(r.method()) ||
          !/(^|\.)(hf\.co|huggingface\.co)$/.test(url.hostname)))
    )
      bad++;
  });
  p.on("pageerror", (e) => log(e.name));
  await p.goto(base);
  await p.getByLabel("Codice personale", { exact: true }).fill(code);
  await click("Entra in biblioteca");
  await click("Aggiungi un libro");
  await p.getByLabel("Titolo", { exact: true }).fill("Le rondini della scuola");
  await p
    .locator("textarea")
    .fill(
      "Ogni primavera le rondini tornano al paese. La maestra ha chiesto ai bambini di contare i nidi sotto i tetti delle case. I piccoli hanno contato dodici nidi, due in più dello scorso anno. Per proteggerli hanno deciso di scrivere insieme una lettera al sindaco.",
    );
  await p.getByRole("checkbox", { name: /Open Library/ }).uncheck();
  await p.getByRole("checkbox", { name: /scheda AI/ }).check();
  await click("Elabora libro");
  await click("Salva in biblioteca");
  let last = "";
  for (let i = 0; i < 600; i++) {
    if (await p.getByText("Passaggi essenziali", { exact: true }).isVisible())
      break;
    const t = (await p.locator(".working,[role=alert]").allTextContents()).join(
      " ",
    );
    if (last !== t) {
      last = t;
      log(t.slice(0, 120));
    }
    if (t.includes("Libro salvato.")) break;
    await p.waitForTimeout(2000);
  }
  const session = await (await p.request.get(base + "/api/library")).json();
  assert(session.local);
  const b = session.books[0];
  log(b.study?.parts);
  assert.equal(b.study?.parts.length, 4);
  assert(b.audio && b.podcast && b.audio !== b.podcast);
  log(
    "Sintesi e podcast MP3 in secondi " + b.duration + " " + b.podcastDuration,
  );
  await p.screenshot({ path: "tmp/ai-mobile.png", fullPage: true });
  await p.getByText("Parla con il libro").click();
  await p
    .getByLabel("Domanda all’AI")
    .fill("Quanti nidi hanno contato i bambini?");
  await click("Chiedi al Bibliotecario");
  await p.getByText(/Brani consultati/).waitFor({ timeout: 180000 });
  const answer = await p.locator(".study article .quote").innerText();
  log(answer);
  assert.match(answer, /dodici|12/i);
  assert.equal(bad, 0);
  assert(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  log("OK AI, chat, mobile, audio, rete");
} finally {
  await ctx?.close();
  child.kill();
}
