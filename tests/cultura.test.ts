import test from "node:test";
import assert from "node:assert/strict";
import { extraSections, extension } from "../src/lib/essay";
import { freeAllowance } from "../src/lib/voice-key";

test("sette sezioni indipendenti, con data e fonti validate", () => {
  const text = "Testo di approfondimento";
  const content = extension.parse({
    checked: "2026-12-22",
    worldview: text,
    context: text,
    comparisons: text,
    relevance: text,
    questions: Array(5).fill(text),
    surprises: Array(5).fill(text),
    disciplines: [text, text],
    sources: [{ name: "Fonte di prova", url: "https://example.org" }],
  });
  const sections = extraSections(content);
  assert.equal(sections.length, 7);
  assert.equal(new Set(sections.map((x) => x[0])).size, 7);
  assert(!extension.safeParse({ ...content, questions: [text] }).success);
  assert(
    !extension.safeParse({
      ...content,
      sources: [{ name: "Fonte di prova", url: "http://example.org" }],
    }).success,
  );
});

test("l’API audio accetta la quota Free verificata e rifiuta i piani a consumo", async (t) => {
  const plan = {
    tier: "free",
    status: "active",
    character_count: 2000,
    character_limit: 10000,
    can_extend_character_limit: false,
  };
  const result = t.mock.method(
    globalThis,
    "fetch",
    async (input: string, options: RequestInit) => {
      assert.equal(input, "https://api.elevenlabs.io/v1/user/subscription");
      assert.equal(options.redirect, "error");
      return Response.json(plan);
    },
  );
  assert.equal(await freeAllowance("chiave sintetica"), 8000);
  plan.tier = "starter";
  await assert.rejects(freeAllowance("chiave sintetica"));
  plan.tier = "free";
  plan.can_extend_character_limit = true;
  await assert.rejects(freeAllowance("chiave sintetica"));
  assert.equal(result.mock.callCount(), 3);
});
