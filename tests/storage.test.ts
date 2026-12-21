import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pack, unpack, streamJSON } from "../src/lib/codec";
import { archive, fresh, project, type Session } from "../src/lib/schema";
import { decode } from "../src/lib/client";
import { backupView } from "../src/lib/portions";
import { patch } from "../src/lib/patch";
test("catalogo preesistente, compressione, limite di decompressione", async () => {
  const db = fresh();
  assert.deepEqual(unpack(Buffer.from(JSON.stringify(db))), db);
  const expanded = pack({ text: "abc".repeat(90000) });
  assert.equal(expanded[0], 31);
  assert.throws(() => unpack(expanded, 100));
  const result = await decode<{ text: string }>(streamJSON(unpack(expanded)));
  assert.equal(result.text.length, 270000);
});
test("mille schede sintetiche, versione compressa, profilo separato e patch", async () => {
  const db = fresh(),
    date = new Date(0).toISOString();
  db.profiles[1].queries = ["marker-privato"];
  let seed = 1209;
  const alphabet =
    "mare nave pesca porto strada albero barca ritorno tempo vento vela pioggia tramonto casa sabbia sentiero montagna villaggio ricordo racconto carta viaggio tavolo pensiero estate faro luna lago isola onda porto città cammino pietra legno sole campo".split(
      " ",
    );
  function line() {
    const a = [];
    for (let i = 0; i < 3550; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      a.push(alphabet[seed % alphabet.length]);
    }
    return a.join(" ");
  }
  for (let i = 0; i < 1000; i++) {
    const text = line();
    db.books.push({
      title: "Scheda " + i,
      author: "Test",
      category: "",
      publisher: "",
      isbn: "",
      year: "",
      pages: "",
      text,
      source: ["Prova"],
      summary: text.slice(0, 800),
      updated: date,
      added: date,
      by: 0,
      level: 3,
      topics: [],
      history: [],
      id: randomUUID(),
      study: {
        engine: "locale",
        created: date,
        partial: true,
        parts: [0, 1, 2, 3].map((n) =>
          text.slice(1000 + n * 600, 1600 + n * 600),
        ),
      },
    });
  }
  const bytes = pack(archive.parse(db));
  console.log(
    "1000 libri sintetici · byte JSON",
    Buffer.byteLength(JSON.stringify(db)),
    "gzip",
    bytes.length,
  );
  const stored = archive.parse(unpack(bytes));
  assert.equal(stored.books.length, 1000);
  const payload = {
    ...project(stored, 0),
    local: true,
    user: 0,
    names: ["A", "B"],
    gift: "",
  };
  const s = await decode<Session>(streamJSON(payload));
  assert.equal(s.books[999].text, db.books[999].text);
  assert(!s.me.queries.length);
  assert(!("profiles" in s));
  const first = backupView(s, 0),
    last = backupView(s, 99);
  assert.equal(first.books.length, 10);
  assert.equal(last.books.length, 10);
  assert(!first.books.some((b) => last.books.some((x) => x.id === b.id)));
  assert(!("gift" in first) && !("names" in first));
  const partial = patch(s, { me: { ...s.me, theme: "notte" } });
  assert.equal(partial.books.length, 0);
  const delta = patch(s, {
    books: [{ ...s.books[3], title: "Nuovo" }, ...s.books.slice(4)],
  });
  assert.equal(delta.books.length, 1);
});
