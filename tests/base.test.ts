import test from "node:test";
import assert from "node:assert/strict";
import { fresh, project } from "../src/lib/schema";
import { accessProof } from "../src/lib/proof";
import {
  digest,
  issueChallenge,
  identify,
  token,
  verify,
} from "../src/lib/access";
import { extract, isbn, norm } from "../src/lib/reading";
import { mp3 } from "../src/lib/voice";
import { pbkdf2Sync, randomBytes } from "node:crypto";
test("separa preferenze, note e cronologia", () => {
  const db = fresh();
  db.profiles[1].queries = ["riservato"];
  assert(!JSON.stringify(project(db, 0)).includes("riservato"));
});
test("codici e cookie non intercambiabili", async () => {
  process.env.FAMILY_CONFIG = Buffer.from(
    JSON.stringify({
      names: ["A", "B"],
      key: "x".repeat(60),
      hashes: [digest("ABC"), digest("XYZ")],
      gift: "",
    }),
  ).toString("base64");
  const { nonce, ticket } = issueChallenge();
  const proof = await accessProof("xy-z", nonce);
  assert.equal(identify(nonce, proof, ticket), 1);
  assert.equal(identify(nonce, proof, issueChallenge().ticket), -1);
  assert.equal(identify(nonce, await accessProof("123", nonce), ticket), -1);
  assert.equal(identify(nonce, proof), -1);
  const s = token(1);
  assert.equal(verify(s), 1);
  assert.equal(verify("0" + s.slice(1)), -1);
  assert.equal(verify(), -1);
});
test("il codice comune non apre i profili personali e la rotazione revoca solo le sessioni comuni", async () => {
  process.env.FAMILY_CONFIG = Buffer.from(
    JSON.stringify({
      names: ["A", "B"],
      key: randomBytes(40).toString("hex"),
      hashes: [digest("ABC"), digest("XYZ")],
      gift: "",
    }),
  ).toString("base64");
  const code = randomBytes(16).toString("hex") + "È";
  const salt = randomBytes(16).toString("hex");
  process.env.FAMILY_SHARED_ACCESS =
    salt + "." + pbkdf2Sync(code, salt, 600000, 32, "sha256").toString("hex");
  try {
    const { nonce, ticket } = issueChallenge();
    const proof = await accessProof(code.normalize("NFD"), nonce, salt);
    assert.equal(identify(nonce, proof, ticket, true), 2);
    assert.equal(identify(nonce, proof, ticket), -1);
    assert.equal(
      identify(nonce, await accessProof("ABC", nonce), ticket, true),
      -1,
    );
    const family = token(2),
      personal = token(0);
    assert.equal(verify(family), 2);
    process.env.FAMILY_SHARED_ACCESS =
      salt + "." + randomBytes(32).toString("hex");
    assert.equal(verify(family), -1);
    assert.equal(verify(personal), 0);
    delete process.env.FAMILY_SHARED_ACCESS;
    assert.equal(identify(nonce, proof, ticket, true), -1);
    assert.equal(verify(family), -1);
  } finally {
    delete process.env.FAMILY_SHARED_ACCESS;
  }
});
test("ISBN con checksum e accenti", () => {
  assert.equal(isbn("ISBN 978-0-306-40615-7"), "9780306406157");
  assert.equal(isbn("9780306406155"), "");
  assert.equal(isbn("0-306-40615-2"), "0306406152");
  assert.equal(norm("Città"), "citta");
});
test("estratti solo dalla fonte", () => {
  const s =
    "Una biblioteca contiene molti libri. Le letture restano nella memoria.";
  const x = extract(s);
  assert(x.summary.split("\n").every((l) => s.includes(l)));
  assert.equal(extract("").summary, "");
});
test("sintesi offline e codifica MP3", () => {
  const b = mp3("La biblioteca si apre al mattino.");
  assert(b.length > 8000);
  assert.equal(b[0], 255);
});
