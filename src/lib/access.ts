import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { z } from "zod";
export const digest = (data: string | Uint8Array) =>
  createHash("sha256").update(data).digest("hex");
const equal = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function config() {
  const parsed = JSON.parse(
    Buffer.from(process.env.FAMILY_CONFIG || "", "base64").toString(),
  );
  return z
    .object({
      names: z.array(z.string()).length(2),
      hashes: z.array(z.string().regex(/^[a-f0-9]{64}$/)).length(2),
      key: z.string().min(48),
      gift: z.string(),
    })
    .parse(parsed);
}
export function identify(input: string) {
  const hash = digest(input.replace(/[\s-]/g, "").toUpperCase());
  return config().hashes.findIndex((x) => equal(hash, x));
}
export const age = 60 * 60 * 24 * 30;
const sign = (s: string) =>
  createHmac("sha256", config().key).update(s).digest("hex");
export function token(user: number) {
  const s = [
    user,
    Date.now() + age * 1000,
    randomBytes(20).toString("hex"),
  ].join(".");
  return s + "." + sign(s);
}
export function verify(s = "") {
  if (!/^[01]\.\d{13}\.[\da-f]{40}\.[\da-f]{64}$/.test(s)) return -1;
  const [id, expires, nonce, mac] = s.split(".");
  return Number(expires) > Date.now() &&
    equal(mac, sign([id, expires, nonce].join(".")))
    ? Number(id)
    : -1;
}
