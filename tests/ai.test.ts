import test from "node:test";
import assert from "node:assert/strict";
import {
  cards,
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
  assert.equal(saved[1].parts.length, 4);
  const updated = { ...b, study: saved[1] };
  assert(script(updated).includes(answers[0]));
  assert(dialogue(updated).includes("Una piena."));
  assert.equal(cards(answers[3]).length, 2);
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
