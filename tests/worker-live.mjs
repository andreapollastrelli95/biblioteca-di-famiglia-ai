// Test pubblico facoltativo. Nessuna sessione, archivio o documento privato.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const url = "https://biblioteca-di-famiglia-ai.vercel.app";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  const sent = [];
  page.context().on("request", (r) => {
    if (!["GET", "HEAD"].includes(r.method())) sent.push(r.method());
  });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const result = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const worker = new Worker("/ai-worker.js", { type: "module" });
        let ready = false;
        const timeout = setTimeout(
          () => reject(Error("Tempo scaduto")),
          460000,
        );
        worker.onerror = () => reject(Error("Avvio fallito"));
        worker.onmessage = ({ data }) => {
          if (data.ready) ready = true;
          if (data.error) reject(Error(data.error));
          if (data.text) {
            clearTimeout(timeout);
            worker.terminate();
            resolve({ ready, text: data.text });
          }
        };
        worker.postMessage({
          system: "Rispondi brevemente in italiano.",
          prompt:
            "I bambini hanno contato dodici nidi. Quanti nidi hanno contato? Rispondi solo con il numero.",
          tokens: 20,
        });
      }),
  );
  assert(result.ready);
  assert.match(result.text, /12|dodici/i);
  assert.equal(sent.length, 0);
  console.log(
    "Modello dal sito di produzione, risposta corretta su un esempio sintetico, nessuna POST.",
  );
} finally {
  await browser.close();
}
