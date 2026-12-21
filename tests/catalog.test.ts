import test from "node:test";
import assert from "node:assert/strict";
import { fresh, project, empty, guideSchema } from "../src/lib/schema";
import { plan, coverHash } from "../scripts/catalog-plan";
import {
  categories,
  duplicate,
  search,
  shelfMatch,
  script,
} from "../src/lib/reading";
import { sampleEdition as row } from "./guide-fixture.mjs";
import { confirmedTag, Conflict } from "../src/lib/storage";
test("ETag debole accettato soltanto con la stessa versione forte confermata", () => {
  assert.equal(confirmedTag('W/"uno"', '"uno"'), '"uno"');
  for (const tag of ['"due"', 'W/"uno"', ""])
    assert.throws(() => confirmedTag('W/"uno"', tag), Conflict);
});
import { source } from "../src/lib/ai";
const now = new Date("2026-05-01");
test("importazione ripetibile, senza tocchi al diario o al primo accesso", () => {
  const db = fresh();
  db.profiles[0].queries = ["mare"];
  const { next, count } = plan(db, [row, row], now);
  assert.equal(count, 1);
  assert.equal(next.rev, 1);
  const b = next.books[0];
  for (const i of [0, 1, 2]) {
    const view = project(next, i);
    assert.equal(view.me.opened, false);
    assert.equal((view.me.states[b.id] || empty).status, "Da leggere");
  }
  assert.deepEqual(next.profiles, db.profiles);
  assert.deepEqual(next.diary, db.diary);
  assert.deepEqual(plan(next, [row], now).next, next);
  assert.equal(source(b), "");
  assert.match(script(b), /Presentazione AI/);
  assert.equal(categories(b).length, 2);
  for (const q of [
    "978-0-306-40615-7",
    "geografia",
    "Scienza e coscienza",
    "novita editoriali",
    "prova mare",
  ])
    assert(shelfMatch(b, q));
  assert.equal(search([b], "coscienza").length, 1);
});
test("riconosce ISBN-10 equivalente, ISBN-13 e titolo più autore indipendentemente dal codice", () => {
  assert(duplicate(row, { ...row, title: "Altro", isbn: "0-306-40615-2" }));
  assert(duplicate(row, { ...row, title: "Altro" }));
  assert(
    duplicate(row, {
      ...row,
      isbn: "9783161484100",
      title: "Un mare di idee!",
    }),
  );
  assert(!duplicate(row, { ...row, isbn: "9783161484100", author: "Altra" }));
});
test("rifiuta date future, ISBN errati, annate sbagliate, fonti non sicure e riferimenti assenti", () => {
  for (const g of [
    { date: "2025-02-01" },
    { checked: "2027-01-01" },
    { date: "2026-02-30" },
    { publisherUrl: "javascript:alert(1)" },
    { sources: ["https://utente:prova" + "@" + "example.org"] },
    { questions: ["?"] },
    { connections: [{ isbn: "9783161484100", reason: "Affinità" }] },
  ])
    assert.throws(() =>
      plan(fresh(), [{ ...row, guide: { ...row.guide, ...g } }], now),
    );
  assert.throws(() => plan(fresh(), [{ ...row, isbn: "9780306406159" }], now));
  assert.throws(() => coverHash(Buffer.alloc(10)));
  assert(guideSchema.safeParse(row.guide).success);
});
