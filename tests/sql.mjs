import { PGlite } from "../tmp/sql-test/node_modules/@electric-sql/pglite/dist/index.js";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const db = new PGlite();
const [a, b, c, u, v] = Array.from({ length: 5 }, () => randomUUID());
try {
  await db.exec(
    "create role anon;create role authenticated; create schema auth;create schema storage; grant usage on schema auth,storage to authenticated; create function auth.uid() returns uuid language sql stable as $$ select current_setting('test.uid')::uuid $$;create table auth.users(id uuid primary key);create table storage.buckets(id text primary key,name text,public boolean);create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security; grant select,insert on storage.objects to authenticated;",
  );
  await db.exec(readFileSync("db/archivio-v1.sql", "utf8"));
  for (const id of [a, b, c])
    await db.query("insert into auth.users values ($1)", [id]);
  for (const id of [u, v])
    await db.query("insert into families(id) values ($1)", [id]);
  for (const [id, f] of [
    [a, u],
    [b, u],
    [c, v],
  ])
    await db.query("insert into members values ($1,$2,'test')", [id, f]);
  await db.exec("set role authenticated");
  const who = (user) =>
    db.query("select set_config('test.uid',$1,false)", [user]);
  await who(a);
  await db.exec("insert into reading_profiles default values");
  await db.query("insert into books(family_id,edition)values ($1,'{}')", [u]);
  await db.query("insert into storage.objects values('biblioteca',$1)", [
    u + "/foto.jpg",
  ]);
  await assert.rejects(
    db.query("insert into books(family_id,edition)values ($1,'{}')", [v]),
    /row-level security/,
  );
  await who(b);
  assert.equal(
    (await db.query("select * from reading_profiles")).rows.length,
    0,
  );
  assert.equal((await db.query("select * from books")).rows.length, 1);
  assert.equal(
    (await db.query("select * from storage.objects")).rows.length,
    1,
  );
  await who(c);
  for (const name of ["books", "reading_profiles", "storage.objects"])
    assert.equal((await db.query("select * from " + name)).rows.length, 0);
  await assert.rejects(
    db.query("insert into storage.objects values('biblioteca',$1)", [
      u + "/altro.jpg",
    ]),
    /row-level security/,
  );
  await db.exec("reset role; set role anon");
  await assert.rejects(db.query("select * from books"), /permission denied/);
  console.log("RLS OK: membri, famiglie, schede, profili, storage e anonimo");
} finally {
  await db.close();
}
