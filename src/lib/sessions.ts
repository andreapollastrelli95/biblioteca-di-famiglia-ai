import { z } from "zod";
import { digest, token, verify } from "./access";
import { Conflict, read, write } from "./storage";

// Registro separato dal catalogo. Non contiene cookie, codici o profili.
const name = "sessioni-v1.json";
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const registry = z.array(
  z.object({
    id: hash,
    until: z.number().int(),
    challenge: hash,
    usedUntil: z.number().int(),
  }),
);
type Entries = z.infer<typeof registry>;

async function snapshot() {
  const blob = await read(name);
  return {
    entries: blob ? registry.parse(JSON.parse(blob.data.toString())) : [],
    etag: blob?.etag,
  };
}

async function change(update: (entries: Entries, now: number) => boolean) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { entries, etag } = await snapshot();
    const now = Date.now();
    const live = entries.filter((x) => Math.max(x.until, x.usedUntil) > now);
    if (!update(live, now)) return false;
    try {
      await write(
        name,
        Buffer.from(JSON.stringify(live)),
        "application/json",
        etag,
      );
      return true;
    } catch (e) {
      if (!(e instanceof Conflict)) throw e;
    }
  }
  throw Error("Sessioni occupate");
}

// Solo dopo la verifica della prova. Due istanze non possono accettare
// la stessa sfida, neppure se il primo browser è già uscito.
export async function begin(user: number, nonce: string, ticket: string) {
  const cookie = token(user);
  const challenge = digest(nonce);
  const usedUntil = Number(ticket.split(".")[0]);
  const ok = await change((entries, now) => {
    if (usedUntil <= now || entries.some((x) => x.challenge === challenge))
      return false;
    entries.push({
      id: digest(cookie),
      until: Number(cookie.split(".")[1]),
      challenge,
      usedUntil,
    });
    return true;
  });
  return ok ? cookie : undefined;
}

export async function current(cookie = "") {
  const user = verify(cookie);
  if (user < 0) return -1;
  const id = digest(cookie);
  const { entries } = await snapshot();
  return entries.some((x) => x.id === id && x.until > Date.now()) ? user : -1;
}

export async function revoke(cookie = "") {
  if (verify(cookie) < 0) return;
  const id = digest(cookie);
  await change((entries, now) => {
    const active = entries.find((x) => x.id === id && x.until > now);
    if (!active) return false;
    active.until = 0;
    return true;
  });
}
