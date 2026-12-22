import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { d1Store, initializeD1, storageUsage } from "../src/lib/d1-store";
import { sqliteQuery } from "../src/lib/d1-local";
import { Conflict } from "../src/lib/object-store";
import { editEntry } from "../src/lib/library-admin";
import { fresh } from "../src/lib/schema";

test("D1 fragments, cifra e serializza gli aggiornamenti concorrenti", async () => {
  const sql = new DatabaseSync(":memory:");
  const query = sqliteQuery(sql);
  const key = randomBytes(32),
    store = d1Store(query, key),
    name = "catalogo-v1.json";
  try {
    await initializeD1(query);
    const bytes = randomBytes(1842200);
    await store.write(name, bytes, "application/octet-stream");
    const original = await store.read(name);
    assert(original && original.data.equals(bytes));
    const header = sql
      .prepare("SELECT pieces FROM objects WHERE name=?")
      .get(name);
    assert(Number(header?.pieces) > 1);
    const candidate = Buffer.from("dato privato sintetico");
    const competing = await Promise.allSettled([
      store.write(name, candidate, "application/json", original.etag),
      store.write(
        name,
        Buffer.from("aggiornamento concorrente"),
        "application/json",
        original.etag,
      ),
    ]);
    assert.equal(competing.filter((x) => x.status === "fulfilled").length, 1);
    assert(
      competing.some(
        (x) => x.status === "rejected" && x.reason instanceof Conflict,
      ),
    );
    const current = await store.read(name);
    assert(current && current.data.equals(candidate));
    assert.equal((await storageUsage(query)).bytes, candidate.length + 28);
    assert.equal(sql.prepare("SELECT count(*) AS n FROM parts").get()?.n, 1);
    assert.notEqual(
      sql.prepare("SELECT payload FROM parts LIMIT 1").get()?.payload,
      candidate.toString("base64"),
    );
    await assert.rejects(d1Store(query, randomBytes(32)).read(name));
    await assert.rejects(
      store.write("../sessioni-v1.json", candidate, "application/json"),
    );
    sql.exec(
      "CREATE TRIGGER broken BEFORE UPDATE OF payload ON parts BEGIN SELECT RAISE(ABORT,'errore test'); END",
    );
    await assert.rejects(
      store.write(
        name,
        randomBytes(200000),
        "application/octet-stream",
        current.etag,
      ),
    );
    assert.deepEqual(await store.read(name), current);
  } finally {
    sql.close();
  }
});

test("avviso e limite conservativo dell’archivio", async () => {
  const sql = new DatabaseSync(":memory:");
  const query = sqliteQuery(sql),
    store = d1Store(query, randomBytes(32));
  try {
    await initializeD1(query);
    sql.exec("UPDATE usage SET bytes=120000001");
    assert((await storageUsage(query)).warning);
    sql.exec("UPDATE usage SET bytes=149999990");
    await assert.rejects(
      store.write("sessioni-v1.json", Buffer.from("[]"), "application/json"),
      Conflict,
    );
    assert.equal(await store.read("sessioni-v1.json"), null);
  } finally {
    sql.close();
  }
});

test("modifica bibliografica con revisione e dati privati preservati", () => {
  const db = fresh();
  db.profiles[1].opened = false;
  const fields = {
    title: "Titolo sintetico",
    author: "Autore",
    publisher: "Editore",
    isbn: "",
    year: "2026",
    pages: "80",
    category: "Prova",
  };
  assert.equal(editEntry(db, { ...fields, rev: 0 }), "written");
  const id = db.books[0].id;
  assert.equal(editEntry(db, { ...fields, rev: 1 }), "duplicate");
  assert.equal(editEntry(db, { ...fields, id, rev: 0 }), "revision");
  assert.equal(
    editEntry(db, { ...fields, id, pages: "81", rev: 1 }),
    "written",
  );
  assert.equal(db.books[0].id, id);
  assert.equal(db.books[0].pages, "81");
  assert.equal(db.profiles[1].opened, false);
  assert.equal(db.rev, 2);
});
