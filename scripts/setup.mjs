import { randomBytes, createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
mkdirSync("private", { recursive: true });
if (existsSync("private/accessi.txt") || existsSync(".env.local"))
  throw Error("Configurazione già presente. Nessun file sostituito.");
const names = process.argv.slice(2, 4);
if (names.length !== 2) throw Error("Indicare due nomi");
const codes = names.map(() =>
  Array.from(
    randomBytes(20),
    (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
  ).join(""),
);
const hashes = codes.map((c) => createHash("sha256").update(c).digest("hex"));
const config = {
  names,
  hashes,
  key: randomBytes(48).toString("base64url"),
  gift: existsSync("private/dedica.txt")
    ? readFileSync("private/dedica.txt", "utf8").trim()
    : "",
};
writeFileSync(
  "private/accessi.txt",
  codes
    .map((c, i) => names[i] + "    " + c.match(/.{4}/g).join("-"))
    .join("\n\n"),
  { flag: "wx", mode: 0o600 },
);
writeFileSync(
  ".env.local",
  "LOCAL_ARCHIVE=1\nFAMILY_CONFIG=" +
    Buffer.from(JSON.stringify(config)).toString("base64") +
    "\n",
  { flag: "wx", mode: 0o600 },
);
