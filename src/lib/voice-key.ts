import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";
import { z } from "zod";
import { config } from "./access";
import { read, write } from "./storage";

const endpoint = "https://api.elevenlabs.io/v1/";
const filename = "voice-eleven-v1.bin";
const mime = "application/octet-stream";
const credentials = z.string().regex(/^[A-Za-z0-9_-]{30,180}$/);
const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("save"), value: credentials }).strict(),
  z.object({ op: z.enum(["status", "verify", "remove"]) }).strict(),
]);
function sealingKey() {
  return Buffer.from(
    hkdfSync("sha256", config().key, "biblioteca", filename, 32),
  );
}
function decrypt(data: Buffer) {
  const d = createDecipheriv("aes-256-gcm", sealingKey(), data.subarray(0, 12));
  d.setAuthTag(data.subarray(-16));
  return credentials.parse(
    Buffer.concat([d.update(data.subarray(12, -16)), d.final()]).toString(),
  );
}

export async function freeAllowance(value: string) {
  const r = await fetch(endpoint + "user/subscription", {
    headers: { "xi-api-key": value },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
    redirect: "error",
  });
  if (!r.ok) throw Error("Connessione ElevenLabs non verificata.");
  const plan = z
    .object({
      tier: z.literal("free"),
      status: z.literal("active"),
      character_count: z.number().int().nonnegative(),
      character_limit: z.number().int().positive(),
      can_extend_character_limit: z.literal(false),
    })
    .safeParse(await r.json());
  if (!plan.success)
    throw Error("Serve un account Free attivo senza estensione del credito.");
  return Math.max(0, plan.data.character_limit - plan.data.character_count);
}

export async function voiceSettings(input: unknown) {
  const cmd = command.parse(input);
  const old = await read(filename);
  const configured = (old?.data.length ?? 0) > 28;
  if (cmd.op === "status")
    return {
      present: configured,
      message: "Modello Multilingual v2 · uso familiare gratuito.",
    };
  if (cmd.op === "remove") {
    if (configured) await write(filename, Buffer.of(0), mime, old?.etag);
    return { present: false, message: "Chiave audio rimossa." };
  }
  if (cmd.op === "save") {
    const remaining = await freeAllowance(cmd.value);
    const iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", sealingKey(), iv);
    const bytes = Buffer.concat([
      iv,
      c.update(cmd.value, "utf8"),
      c.final(),
      c.getAuthTag(),
    ]);
    await write(filename, bytes, mime, old?.etag);
    return {
      present: true,
      message:
        "Connessione verificata. Caratteri disponibili " + remaining + ".",
    };
  }
  if (!configured)
    return {
      present: false,
      message: "Inserisci una chiave per verificare la connessione.",
    };
  const remaining = await freeAllowance(decrypt(old!.data));
  return {
    present: true,
    message: "Connessione verificata. Caratteri disponibili " + remaining + ".",
  };
}

export async function externalVoice(script: string) {
  const old = await read(filename);
  if (!old || old.data.length <= 28) throw Error("Chiave audio assente");
  const key = decrypt(old.data);
  if (script.length > 3000 || (await freeAllowance(key)) < script.length)
    throw Error("Quota insufficiente");
  const r = await fetch(
    endpoint + "text-to-speech/JBFqnCBsd6RMkjVDRZzb?output_format=mp3_22050_32",
    {
      method: "POST",
      headers: {
        "xi-api-key": key,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: script,
        model_id: "eleven_multilingual_v2",
        language_code: "it",
      }),
      signal: AbortSignal.timeout(40000),
      cache: "no-store",
      redirect: "error",
    },
  );
  if (
    !r.ok ||
    !r.headers.get("content-type")?.startsWith("audio/mpeg") ||
    !r.body
  )
    throw Error("Risposta audio non valida");
  const reader = r.body.getReader(),
    chunks: Buffer[] = [];
  let size = 0;
  try {
    for (;;) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > 2000000) throw Error("Audio troppo grande");
      chunks.push(Buffer.from(item.value));
    }
  } finally {
    await reader.cancel();
  }
  const bytes = Buffer.concat(chunks);
  if (
    bytes.length < 1024 ||
    !(
      bytes.subarray(0, 3).toString() === "ID3" ||
      (bytes[0] === 255 && (bytes[1] & 224) === 224)
    )
  )
    throw Error("Formato MP3");
  return bytes;
}
