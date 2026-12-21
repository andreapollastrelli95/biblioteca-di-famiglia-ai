import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { digest, issueChallenge, token } from "../src/lib/access";

test("una prova valida apre una sola sessione, l'uscita la revoca anche su altre istanze", async () => {
  delete process.env.VERCEL;
  process.env.LOCAL_ARCHIVE = "1";
  process.env.TEST_STORAGE = "qa-" + randomBytes(10).toString("hex");
  process.env.FAMILY_CONFIG = Buffer.from(
    JSON.stringify({
      names: ["A", "B"],
      hashes: [digest("a"), digest("b")],
      key: randomBytes(48).toString("hex"),
      gift: "",
    }),
  ).toString("base64");
  const { begin, current, revoke } = await import("../src/lib/sessions");
  const { read } = await import("../src/lib/storage");
  const { nonce, ticket } = issueChallenge();
  const attempts = await Promise.all([
    begin(0, nonce, ticket),
    begin(0, nonce, ticket),
  ]);
  assert.equal(attempts.filter(Boolean).length, 1);
  const first = attempts.find(Boolean)!;
  const next = issueChallenge();
  const second = await begin(1, next.nonce, next.ticket);
  assert.equal(await current(first), 0);
  assert.equal(await current(second), 1);
  assert.equal(await current(token(0)), -1);
  const raw = (await read("sessioni-v1.json"))!.data.toString();
  for (const value of [first, second!, nonce, ticket])
    assert(!raw.includes(value));
  await revoke(first);
  await revoke(first);
  assert.equal(await current(first), -1);
  assert.equal(await current(second), 1);
  assert(!(await begin(0, nonce, ticket)));
  assert.equal(await read("catalogo-v1.json"), null);
});
