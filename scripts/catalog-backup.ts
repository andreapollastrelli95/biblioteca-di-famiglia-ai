import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { digest } from "../src/lib/access";
import { unpack } from "../src/lib/codec";
import { archive, type Archive } from "../src/lib/schema";
import { backend, local, read } from "../src/lib/storage";

export async function snapshot() {
  if (local) {
    if (!/^qa-[a-z0-9]+$/.test(process.env.TEST_STORAGE || ""))
      throw Error("qa");
  } else {
    const p = JSON.parse(await readFile(".vercel/project.json", "utf8"));
    if (
      p.projectName !== "biblioteca-di-famiglia-ai" ||
      !p.projectId ||
      p.projectId !== process.env.VERCEL_PROJECT_ID ||
      p.orgId !== process.env.VERCEL_ORG_ID ||
      (backend === "blob" && !process.env.BLOB_READ_WRITE_TOKEN)
    )
      throw Error("scope");
  }
  const item = await read("catalogo-v1.json");
  if (!item) throw Error("catalogo");
  const raw = unpack(item.data),
    db = archive.parse(raw);
  if (!isDeepStrictEqual(raw, db)) throw Error("schema");
  return { ...item, db };
}

export function protect(bytes: Buffer, undo = false) {
  const cmd = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$m=New-Object IO.MemoryStream",
    "[Console]::OpenStandardInput().CopyTo($m)",
    "$b=[Security.Cryptography.ProtectedData]::" +
      (undo ? "Unprotect" : "Protect") +
      "($m.ToArray(),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::OpenStandardOutput().Write($b,0,$b.Length)",
  ].join(";");
  return execFileSync(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", cmd],
    {
      input: bytes,
      maxBuffer: bytes.length + 1024 * 1024,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
}
export async function backup({ data, db }: { data: Buffer; db: Archive }) {
  const dir =
    "private/backups/" +
    (local ? "qa" : "cloud") +
    "-" +
    Date.now() +
    "-r" +
    db.rev;
  await mkdir(dir, { recursive: true });
  async function copy(name: string, bytes: Buffer) {
    const dest = dir + "/" + name + ".dpapi";
    await writeFile(dest, protect(bytes), { flag: "wx" });
    if (!bytes.equals(protect(await readFile(dest), true)))
      throw Error("verifica");
  }
  await copy("catalogo-v1.json", data);
  const files = new Set<string>();
  for (const book of db.books)
    for (const version of [book, ...book.history]) {
      if (version.cover) files.add(version.cover + ".jpg");
      for (const id of [version.audio, version.podcast])
        if (id) files.add(id + ".mp3");
    }
  for (const name of files) {
    const asset = await read(name);
    if (!asset || digest(asset.data) !== name.split(".")[0])
      throw Error("allegato");
    await copy(name, asset.data);
  }
  for (const name of ["gemini-v1.bin", "voice-eleven-v1.bin"]) {
    const config = await read(name);
    if (config) await copy(name, config.data);
  }
  console.log(
    "Backup cifrato e riletto",
    dir,
    "libri",
    db.books.length,
    "allegati",
    files.size,
  );
}
