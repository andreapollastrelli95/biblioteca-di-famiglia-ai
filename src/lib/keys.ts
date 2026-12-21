import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";
import { z } from "zod";
import { config } from "./access";
import { read, write } from "./storage";
const file = "gemini-v1.bin";
const policy =
  "Uso familiare in Italia escluso dal piano gratuito. Nessuna chiamata a Google.";
const schema = z.union([
  z.object({ op: z.enum(["status", "verify", "remove"]) }).strict(),
  z
    .object({
      op: z.literal("save"),
      value: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9_-]{30,180}$/),
    })
    .strict(),
]);
export async function manage(input: unknown) {
  const command = schema.parse(input);
  const old = await read(file);
  const key = Buffer.from(
    hkdfSync("sha256", config().key, "biblioteca", "gemini-v1", 32),
  );
  const present = !!old?.data.length;
  if (command.op === "save") {
    const iv = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", key, iv);
    const data = Buffer.concat([
      iv,
      cipher.update(command.value, "utf8"),
      cipher.final(),
      cipher.getAuthTag(),
    ]);
    await write(file, data, "application/octet-stream", old?.etag);
    return { present: true, message: "Chiave salvata e cifrata. " + policy };
  }
  if (command.op === "remove" && present) {
    await write(file, Buffer.from([0]), "application/octet-stream", old?.etag);
    return { present: false, message: "Chiave rimossa." };
  }
  const configured = present && old!.data.length > 1;
  if (command.op === "verify" && configured) {
    const data = old!.data,
      decipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(-16));
    decipher.update(data.subarray(12, -16)).fill(0);
    decipher.final().fill(0);
    return {
      present: true,
      message: "Cifratura verificata. Connessione non testabile. " + policy,
    };
  }
  return { present: configured, message: policy };
}
