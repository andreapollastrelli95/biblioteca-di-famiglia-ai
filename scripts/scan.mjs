import { execFileSync } from "node:child_process";
const git = (...args) => execFileSync("git", args, { maxBuffer: 20e6 });
const all = process.argv.includes("--all");
const names = git(
  ...(all
    ? ["ls-files", "-z"]
    : ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"]),
)
  .toString()
  .split("\0")
  .filter(Boolean);
const danger =
  /AIza[\w-]{30,}|gh[pousr]_[\w-]{20,}|github_pat_\w{20,}|(?:sb_secret_|vercel_blob_rw_|vcp_)[\w-]{15,}|-----BEGIN [\w ]*PRIVATE KEY|eyJhbGciO[\w.-]{32,}|[A-Z]:[\\/]Users[\\/]|[\w.+-]+@[\w-]+\.[a-z]{2,}\b|(?:PASSWORD|API_KEY|FAMILY_CONFIG|BLOB_READ_WRITE_TOKEN)[ \t]*=[ \t]*(?!Buffer\.from\()['"]?[A-Za-z0-9+/_.-]{8,}/i;
for (const f of names) {
  const body = git("show", ":" + f);
  const media = /^public\/(?:salone\.webp|icon-(192|512|180)\.png)$/.test(f);
  if (
    /(^|\/)(?:private|data|output|tmp|\.vercel(?:\/|$)|\.env(?!\.example$)|backup|uploads)|\.(?:zip|wav|mp3|db|sqlite|pem|pdf|docx|key|log|heic|jpg)$/i.test(
      f,
    ) ||
    body.length > 2000000 ||
    (!media && (body.includes(0) || danger.test(body.toString()) ||
      /\b[a-f0-9]{32}\.[a-f0-9]{64}\b/i.test(body.toString())))
  ) {
    console.error("Controllo manuale richiesto", f);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log(names.length, "file controllati");
