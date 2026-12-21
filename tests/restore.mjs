// Seconda prova: usa lo ZIP sintetico prodotto dal test browser.
import { chromium } from "@playwright/test";
import { randomBytes, createHash } from "node:crypto";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { readFileSync } from "node:fs";
const expected = JSON.parse(
  strFromU8(unzipSync(readFileSync("tmp/qa.zip"))["catalogo.json"]),
);
assert.equal(expected.books[0].title, "Le parole e il mare");
const code = randomBytes(16).toString("hex");
const cfg = {
  key: randomBytes(42).toString("hex"),
  names: ["Test", "Ospite"],
  hashes: [code, randomBytes(16).toString("hex")].map((c) =>
    createHash("sha256").update(c.toUpperCase()).digest("hex"),
  ),
  gift: "",
};
const root = "http://127.0.0.1:39172";
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    "39172",
  ],
  {
    stdio: "ignore",
    env: {
      ...process.env,
      LOCAL_ARCHIVE: "1",
      FAMILY_SHARED_ACCESS: "",
      TEST_STORAGE: "qa-" + randomBytes(8).toString("hex"),
      FAMILY_CONFIG: Buffer.from(JSON.stringify(cfg)).toString("base64"),
    },
  },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(root)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  browser = await chromium.launch();
  const p = await browser.newPage();
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const db = async () =>
    await (await p.request.get(root + "/api/library")).json();
  await p.goto(root);
  await p.getByLabel("Codice personale", { exact: true }).fill(code);
  await click("Entra in biblioteca");
  await click("Impostazioni");
  assert.equal((await db()).books.length, 0);
  p.once("dialog", (d) => d.accept());
  await p.locator('input[accept=".zip"]').setInputFiles("tmp/qa.zip");
  await p.getByText(/Ripristino completato/).waitFor();
  const data = await db();
  assert.deepEqual(data.books, expected.books);
  assert.deepEqual(data.me.states, expected.me.states);
  for (const hash of [data.books[0].audio, data.books[0].podcast]) {
    const res = await p.request.get(root + "/api/file?id=" + hash + ".mp3");
    assert.equal(
      createHash("sha256")
        .update(await res.body())
        .digest("hex"),
      hash,
    );
  }
  console.log("Ripristino su archivio vuoto OK incluse entrambe le tracce");
  const headers = { "X-Biblioteca": "1", Origin: root };
  const stale = await p.request.post(root + "/api/library", {
    headers,
    data: { ...data, rev: 0 },
  });
  assert.equal(stale.status(), 409);
  await click("Aggiungi");
  await p.getByRole("checkbox", { name: /Open Library/ }).uncheck();
  const photos = await p.evaluate(() =>
    ["LA COLLINA", "La montagna custodisce il bosco."].map((l, i) => {
      const c = document.createElement("canvas");
      c.width = 990;
      c.height = 760;
      const x = c.getContext("2d");
      x.fillStyle = "white";
      x.fillRect(0, 0, 990, 760);
      x.fillStyle = "black";
      x.font = (i ? "46" : "70") + "px Georgia";
      x.fillText(l, 80, 330);
      return c.toDataURL("image/jpeg").split(",")[1];
    }),
  );
  await p.locator('input[accept*="heic"]').setInputFiles(
    photos.map((img, i) => ({
      name: i + ".jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from(img, "base64"),
    })),
  );
  await p.locator(".preview").nth(1).waitFor();
  await click("Elabora libro");
  await p.getByText("Controlla i dati").waitFor({ timeout: 45000 });
  await click("Salva in biblioteca");
  await p.getByText("Passaggi essenziali").waitFor();
  const latest = (await db()).books[0];
  assert.equal(latest.level, 2);
  assert.match(latest.summary, /bosco/i);
  console.log("Fronte e retro sintetici, livello 2, controllo revisione OK");
  await click("Aggiungi");
  await p.getByRole("checkbox", { name: /Open Library/ }).uncheck();
  await p.locator('input[accept*="pdf"]').setInputFiles({
    name: "analisi.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify([
        {
          title: "Acqua",
          current_node: "turn",
          mapping: {
            turn: {
              message: {
                author: { role: "assistant" },
                content: {
                  parts: ["Analisi di esempio del volume sulle maree."],
                },
              },
            },
          },
        },
        {
          title: "Vento",
          summary: "Una lettura sintetica sulle origini dei venti.",
        },
      ]),
    ),
  });
  await click("Elabora libro");
  await p.getByText("Controlla i dati").waitFor();
  assert.equal(await p.getByLabel("Titolo", { exact: true }).count(), 2);
  assert.equal((await db()).books.length, 2);
  console.log(
    "Anteprima di due titoli da JSON e ramo ChatGPT OK, nessun salvataggio implicito",
  );
  // Replica controllata del protocollo worker per verificare la UI in CI.
  // La prova col vero modello è separata in local-model.mjs.
  await p.route("**/ai-worker.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: [
        'const parts=["I marinai tramandano i ricordi dei viaggi.","Il mare è un archivio di racconti.","Memoria – Annota i viaggi.\\nPaesaggio – Osserva la costa.","Cosa ricorda il mare? Le tracce dei marinai.\\nQuale luogo raccoglie storie? La biblioteca."];',
        'self.onmessage=({data})=>{self.postMessage({ready:true});self.postMessage({text:parts.shift()||(data.prompt.includes("Tracce del viaggio")?"Risposta con fonti [1]":"Risposta successiva [1]")})}',
      ].join("\n"),
    }),
  );
  await click("Biblioteca");
  await p.getByText("Le parole e il mare", { exact: true }).first().click();
  await click("Genera la scheda AI");
  await p.getByText("Flashcard, quiz e podcast", { exact: true }).waitFor();
  await p.getByText("Flashcard, quiz e podcast", { exact: true }).click();
  await p.getByText("Cosa ricorda il mare?", { exact: true }).click();
  await click("Le tracce dei marinai.");
  await p.getByText("Esatto secondo la scheda.").waitFor();
  const generated = await p.waitForFunction(() =>
    document.body.textContent.includes("Due voci ·"),
  );
  assert(generated);
  const study = (await db()).books.find(
    (b) => b.title === "Le parole e il mare",
  );
  assert.equal(study.study.parts.length, 4);
  assert(study.audio && study.podcast);
  await p.getByText("Parla con il libro").click();
  await p.getByLabel("Domanda all’AI").fill("Tracce del viaggio");
  await click("Chiedi al Bibliotecario");
  await p.getByText("Risposta con fonti [1]", { exact: true }).waitFor();
  await p.getByText(/Brani consultati/).click();
  await p.getByLabel("Domanda all’AI").fill("E poi?");
  await click("Chiedi al Bibliotecario");
  await p.getByText("Risposta con fonti [1]", { exact: true }).nth(1).waitFor();
  await click("Cancella conversazione");
  assert.equal(await p.locator(".study article").count(), 0);
  assert(!JSON.stringify(await db()).includes("Tracce del viaggio"));
  console.log(
    "Protocollo simulato: scheda, audio, quiz, fonti, secondo turno privato e cancellazione OK",
  );
} finally {
  await browser?.close();
  child.kill();
}
