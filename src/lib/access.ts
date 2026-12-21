import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { z } from "zod";
export const digest = (data: string | Uint8Array) =>
  createHash("sha256").update(data).digest("hex");
export function familyAccess() {
  const raw = process.env.FAMILY_SHARED_ACCESS;
  if (!raw || !/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(raw)) return;
  const [salt, hash] = raw.split(".");
  return { salt, hash };
}
const equal = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function config() {
  const parsed = JSON.parse(
    Buffer.from(process.env.FAMILY_CONFIG || "", "base64").toString(),
  );
  return z
    .object({
      names: z.array(z.string().trim().min(1)).length(2),
      hashes: z
        .array(z.string().regex(/^[a-f0-9]{64}$/))
        .length(2)
        .refine(([a, b]) => a !== b),
      key: z.string().min(48),
      gift: z.string(),
    })
    .parse(parsed);
}
export function issueChallenge() {
  const nonce = randomBytes(32).toString("hex");
  const expiry = Date.now() + 90000;
  return {
    nonce,
    ticket: expiry + "." + sign("login." + expiry + "." + nonce),
  };
}
export function identify(
  nonce: string,
  proof: string,
  ticket = "",
  family = false,
) {
  if (
    !/^[a-f0-9]{64}$/.test(nonce) ||
    !/^[a-f0-9]{64}$/.test(proof) ||
    !/^\d{13}\.[a-f0-9]{64}$/.test(ticket)
  )
    return -1;
  const [expires, mac] = ticket.split(".");
  if (
    Number(expires) < Date.now() ||
    !equal(mac, sign("login." + expires + "." + nonce))
  )
    return -1;
  const shared = familyAccess();
  const hashes = family ? (shared ? [shared.hash] : []) : config().hashes;
  const matched = hashes
    .map((hash) =>
      equal(
        proof,
        createHmac("sha256", Buffer.from(hash, "hex"))
          .update("biblioteca.login.v1." + nonce)
          .digest("hex"),
      ),
    )
    .indexOf(true);
  return family && matched === 0 ? 2 : matched;
}
export const age = 60 * 60 * 24 * 30;
const sign = (s: string) =>
  createHmac("sha256", config().key).update(s).digest("hex");
function signSession(s: string) {
  if (!s.startsWith("2.")) return sign(s);
  const shared = familyAccess();
  return shared ? sign("family." + shared.hash + "." + s) : "";
}
export function token(user: number) {
  const s = [
    user,
    Date.now() + age * 1000,
    randomBytes(20).toString("hex"),
  ].join(".");
  return s + "." + signSession(s);
}
export function verify(s = "") {
  if (!/^[012]\.\d{13}\.[\da-f]{40}\.[\da-f]{64}$/.test(s)) return -1;
  const [id, expires, nonce, mac] = s.split(".");
  return Number(expires) > Date.now() &&
    equal(mac, signSession([id, expires, nonce].join(".")))
    ? Number(id)
    : -1;
}
