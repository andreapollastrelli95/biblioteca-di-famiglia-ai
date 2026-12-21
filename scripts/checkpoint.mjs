import { execFileSync as exec } from "node:child_process";
const git = (...args) => exec("git", args, { encoding: "utf8" }).trim();
const [message, ...files] = process.argv.slice(2);
if (
  !message ||
  !files.length ||
  files.some(
    (f) =>
      !/^[-a-zA-Z0-9_.\[\]\/]+$/.test(f) ||
      f.includes("..") ||
      f === "." ||
      !requireFile(f),
  ) ||
  git("diff", "--cached", "--name-only")
)
  throw Error(
    "Indicare messaggio e singoli file revisionati con indice pulito",
  );
import { lstatSync } from "node:fs";
function requireFile(f) {
  return lstatSync(f).isFile();
}
const branch = git("branch", "--show-current");
if (
  !branch ||
  !/[/:]biblioteca-di-famiglia-ai(?:\.git)?$/.test(
    git("remote", "get-url", "origin"),
  )
)
  throw Error("Controllare origin e branch");
git("fetch", "origin");
git("--literal-pathspecs", "add", "--", ...files);
console.log(git("diff", "--cached", "--stat"));
git("diff", "--cached", "--check");
exec(process.execPath, ["scripts/scan.mjs", "--all"], { stdio: "inherit" });
if (requireFile("package.json"))
  for (const s of ["test", "typecheck", "lint", "build"])
    exec(process.execPath, [process.env.npm_execpath, "run", s], {
      stdio: "inherit",
    });
git("commit", "-m", message);
git("push", "-u", "origin", branch);
if (
  git("ls-remote", "origin", "refs/heads/" + branch).split(/\s/)[0] !==
  git("rev-parse", "HEAD")
)
  throw Error("SHA remoto da verificare");
console.log("Checkpoint verificato", git("rev-parse", "HEAD"));
