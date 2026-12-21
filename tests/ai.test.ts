import test from "node:test";
import assert from "node:assert/strict";
import {
  cards,
  checkAnswer,
  reviewDialogue,
  source,
  study,
  evidence,
  conversation,
  sample,
  type Provider,
} from "../src/lib/ai";
import { complete } from "../src/lib/cloud-ai";
import { dialogue, script } from "../src/lib/reading";
import type { Book, Study } from "../src/lib/schema";
const text =
  "La piena del fiume ha costretto le persone a tornare sulla collina. Le coltivazioni costiere restano in attesa di aiuto.";
const b = {
  id: "a",
  level: 3,
  title: "La collina",
  author: "Autore A",
  description: "",
  text,
  summary: text,
  topics: ["piena"],
} as Book;
const other = {
  ...b,
  id: "b",
  author: "Autore B",
  title: "Gli argini",
  text: "Gli argini hanno protetto il mulino anche durante la piena. Le ruote hanno continuato a macinare il grano.",
};
test("distingue copertina, descrizione, brani e fonti limitate", () => {
  assert.equal(source({ ...b, level: 1 }), "");
  assert.equal(source({ ...b, level: 1, description: "Pubblica" }), "Pubblica");
  const sampled = sample(text.repeat(100));
  assert(sampled.length <= 2600 && sampled.endsWith("aiuto."));
  const refs = evidence([b, other], "mulino");
  assert.equal(refs[0].id, other.id);
  const input = conversation(refs, "Confronta le opere", "");
  assert(input.prompt.includes(b.title) && input.prompt.includes(other.title));
  assert(!input.prompt.includes("states"));
});
test("studio interrompibile, ripresa e audio utilizzano i dati generati", async () => {
  const answers = [
    "Inondazione delle campagne.",
    "Il raccolto è in pericolo.",
    "Piena – Osservare il fiume.",
    "Cosa è successo? Una piena.\nChe fare? Cercare aiuto.",
  ];
  let n = 0;
  const engine: Provider = {
    id: "locale",
    async generate() {
      return answers[n++];
    },
  };
  const saved: Study[] = [];
  const controller = new AbortController();
  await assert.rejects(
    study(
      b,
      engine,
      () => {},
      controller.signal,
      async (value) => {
        saved.push(value);
        throw Error("pausa");
      },
    ),
  );
  assert.equal(saved[0].parts.length, 1);
  await study(
    { ...b, study: saved[0] },
    engine,
    () => {},
    controller.signal,
    async (value) => {
      saved.push(value);
    },
  );
  assert.equal(n, 4);
  assert.deepEqual(
    saved.map((x) => x.parts.length),
    [1, 2, 3, 4],
  );
  const updated = { ...b, study: saved[3] };
  assert(script(updated).includes(answers[0]));
  assert(dialogue(updated).includes("Una piena."));
  assert.equal(cards(answers[3]).length, 2);
});
test("ripresa dopo la mappa, senza ricalcolare le prime tre fasi", async () => {
  const partial: Study = {
    engine: "locale",
    parts: ["Sintesi iniziale", "Approfondimento", "Mappa delle idee"],
    partial: false,
    created: new Date().toISOString(),
  };
  const calls: string[] = [];
  const engine: Provider = {
    id: "locale",
    async generate(input) {
      calls.push(input.prompt);
      return "Dove? Al fiume.\nQuando? Al mattino.";
    },
  };
  const saved: Study[] = [];
  await study(
    { ...b, study: partial },
    engine,
    () => {},
    new AbortController().signal,
    async (v) => {
      saved.push(v);
    },
  );
  assert.equal(calls.length, 1);
  assert.match(calls[0], /dialogo radiofonico/);
  assert.deepEqual(saved[0].parts.slice(0, 3), partial.parts);
  assert.equal(saved[0].parts.length, 4);
});
test("segnala cifre e rimandi assenti e riconosce le liste numerate", () => {
  const sources = ["Nel 1952, la piena raggiunse 3,5 metri."];
  assert.equal(
    checkAnswer("1. Acqua alta 3,5 metri [1].\n2. Era il 1952.", sources),
    "",
  );
  const flags = checkAnswer("Era il 1953 [4], con 35 metri [0].", sources);
  assert.match(flags, /1953/);
  assert.match(flags, /35/);
  assert.match(flags, /\[4\]/);
  assert.match(flags, /\[0\]/);
});
test("domande incomplete diventano carte tratte dal brano", () => {
  const broken = reviewDialogue(
    "Domanda? Risposta\n1. Dove?\n2. Che fare?",
    text,
  );
  assert(broken.guided);
  const pairs = cards(broken.text);
  assert.equal(pairs.length, 2);
  for (const pair of pairs) assert(text.includes(pair.a));
  const good = reviewDialogue("Dove? Al fiume.\nQuando? Al mattino.", text);
  assert(!good.guided);
});
test("nessun inoltro a servizi esterni senza configurazione e consenso", async () => {
  const prev = process.env.AI_FREE_PROVIDER;
  try {
    delete process.env.AI_FREE_PROVIDER;
    const job = { system: "", prompt: "prova", tokens: 30, id: "groq" };
    assert.equal((await complete({ ...job, consent: true })).status, 403);
    await assert.rejects(complete(job));
  } finally {
    if (prev !== undefined) process.env.AI_FREE_PROVIDER = prev;
  }
});
