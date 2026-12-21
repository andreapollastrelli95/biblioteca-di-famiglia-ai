import type { Book } from "./schema";
export const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export const words = (s: string) =>
  norm(s)
    .split(" ")
    .filter(
      (x) =>
        x.length > 3 &&
        !/^(come|quello|quella|questo|questa|anche|della|delle|sulla|sulle|essere|loro|sono|nella|nelle|alla|degli|dopo|libro|libri|prima|dalla|quando|senza|dove|perche|quali|cosa|dimmi|parla|dice|altri|ancora|ogni|molto|sara|tutto|solo|dello|altra|hanno|nello|nelle|dall|dell|nell|fino|cosi|sempre|mentre|dalle|dello|suoi|sotto|quanto|dello|questi|nelle|contro|\d+)$/.test(
          x,
        ),
    );
export function isbn(text: string) {
  const candidates = text.match(/(?:97[89][ -]?)?(?:\d[ -]?){9}[\dxX]/g) ?? [];
  for (const c of candidates) {
    const n = c.replace(/[ -]/g, "").toUpperCase();
    if (
      /^(\d)\1+$/.test(n) ||
      (n.length === 13 && (!/^97[89]/.test(n) || n.includes("X")))
    )
      continue;
    if (
      [...n].reduce(
        (a, v, i) =>
          a +
          (v === "X" ? 10 : +v) * (n.length === 10 ? 10 - i : i % 2 ? 3 : 1),
        0,
      ) %
        (n.length === 10 ? 11 : 10) ===
      0
    )
      return n;
  }
  return "";
}
export function split(text: string) {
  return text
    .split(/(?<=[.!?…])\s+|\n+/u)
    .map((x) => x.trim())
    .filter((x) => x.length > 25);
}
export function extract(text: string) {
  const counts = new Map<string, number>();
  for (const w of words(text)) counts.set(w, (counts.get(w) ?? 0) + 1);
  const topics = Array.from(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map((p) => p[0]);
  const list = Array.from(new Set(split(text))).filter((l) => l.length < 700);
  const ranked = list
    .map((line, i) => ({
      line,
      i,
      score:
        words(line).filter((w) => topics.includes(w)).length /
          Math.sqrt(line.length) +
        (i === 0 ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score);
  const summary =
    ranked
      .slice(0, 9)
      .sort((a, b) => a.i - b.i)
      .map((s) => s.line)
      .join("\n") || text.slice(0, 800);
  return { topics, summary };
}
export function script(
  b: Pick<Book, "title" | "author" | "summary" | "study" | "guide">,
) {
  const lines = (
    b.study?.parts[0] ||
    b.summary ||
    (b.guide
      ? "Presentazione AI basata sulle fonti editoriali. " +
        b.guide.description +
        "\n" +
        b.guide.deep
      : "")
  ).split("\n");
  let chosen = "";
  for (const s of lines) {
    if (chosen && chosen.length + s.length > 980) break;
    chosen += s + " ";
  }
  return [b.title, b.author, chosen.trim()]
    .filter(Boolean)
    .join(". ")
    .slice(0, 1500);
}
export function dialogue(
  b: Pick<Book, "title" | "summary" | "topics" | "study">,
) {
  if (b.study?.parts[3]) {
    const body = b.study.parts[3]
      .slice(0, 1420)
      .replace(/\?\s+/g, "?\n")
      .split(/\n+/)
      .map((t) =>
        t
          .replace(/^(?:[AB]|Domanda|Risposta|Conduttore|Ospite)\s*:\s*/i, "")
          .trim(),
      )
      .filter(Boolean);
    return [
      ...(b.study.guided
        ? [
            "Due voci in biblioteca. Oggi leggiamo " +
              b.title +
              ". Qual è il tema della lettura?",
            b.study.parts[0].slice(0, 650),
            "Torniamo al testo e completiamo insieme le frasi.",
          ]
        : ["Due voci in biblioteca. Un dialogo generato sul libro " + b.title]),
      ...body,
    ];
  }
  const lines = split(b.summary).filter((x) => x.length < 490);
  if (lines.length < 2) return [];
  const cues = [
    "Da quale passaggio possiamo partire?",
    "Quale altro dettaglio emerge?",
    "Quali parole possiamo portarci dietro?",
  ];
  const out = [
    "Due voci in biblioteca. Oggi sfogliamo " +
      b.title +
      ". Ascoltiamo alcuni estratti.",
  ];
  for (const [i, l] of lines.slice(0, 3).entries()) out.push(cues[i], l);
  out.push(
    "Una domanda per continuare. Quale di queste idee racconteresti a qualcuno?",
  );
  return out;
}
export function categories(b: Book) {
  return [
    ...new Set([b.category, ...(b.guide?.categories ?? [])].filter(Boolean)),
  ];
}
export function fields(b: Book) {
  return [
    b.title,
    b.author,
    b.publisher,
    b.isbn,
    b.year,
    b.guide?.genre,
    ...categories(b),
    ...(b.guide?.collections ?? []),
    ...b.topics,
    ...(b.guide?.subjects ?? []),
  ].join(" ");
}
export function shelfMatch(b: Book, query: string) {
  const terms = norm(query).split(" ");
  const data = norm(fields(b));
  return (
    terms.every((t) => data.includes(t)) ||
    (!!b.isbn &&
      /^[\d -]+$/.test(query) &&
      b.isbn.includes(query.replace(/[ -]/g, "")))
  );
}
export function search(books: Book[], q: string) {
  const tokens = words(q);
  if (!tokens.length && norm(q)) tokens.push(norm(q));
  const match = (s: string) =>
    tokens.reduce((n, w) => n + Number(norm(s).includes(w)), 0);
  return books
    .map((b) => {
      const ranked = split(b.text || b.summary || b.guide?.description || "")
        .map((line) => ({ line, score: match(line) }))
        .filter((l) => l.score)
        .sort((a, b) => b.score - a.score);
      return {
        b,
        score:
          match(fields(b)) * 3 +
          (ranked[0]?.score || 0) +
          match(b.topics.join(" ")),
        line:
          ranked[0]?.line || b.summary.split("\n")[0] || b.guide?.description,
      };
    })
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score);
}
type Identity = Pick<Book, "isbn" | "title" | "author">;
function isbnKey(value: string) {
  const code = isbn(value);
  if (code.length !== 10) return code;
  const prefix = "978" + code.slice(0, 9);
  return (
    prefix +
    ((10 -
      ([...prefix].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0) %
        10)) %
      10)
  );
}
export function duplicate(a: Identity, b: Identity) {
  const code = isbnKey(a.isbn);
  return (
    (!!code && code === isbnKey(b.isbn)) ||
    (norm(a.title) === norm(b.title) &&
      (!a.author || !b.author
        ? !(a.isbn && b.isbn)
        : norm(a.author) === norm(b.author)))
  );
}
export const related = (a: Book, b: Book) =>
  a.id === b.id
    ? []
    : [
        a.author && a.author === b.author ? a.author : "",
        a.category && a.category === b.category ? a.category : "",
        ...a.topics.filter((t) => b.topics.includes(t)),
      ].filter(Boolean);
export const mmss = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
