import { z } from "zod";
const line = z.string().trim().min(8).max(9000);
export function words(t: string) {
  return t.trim().split(/\s+/).filter(Boolean).length;
}
const rawEssay = z
  .object({
    original: z.string().min(2).max(90),
    access: z.enum([
      "Testo integrale consultato",
      "Estratti e anteprime consultati",
      "Fonti secondarie approfondite consultate",
      "Informazioni limitate disponibili",
    ]),
    scope: line,
    flash: line,
    argument: line,
    concepts: z.array(line).length(10),
    cases: line,
    lesson: line,
    actions: z.array(line).min(2).max(8),
    critique: line,
    memory: z.array(line).length(3),
    verdict: line,
    extended: line,
    script: line.refine((t) => words(t) >= 245 && words(t) <= 300),
    sources: z
      .array(
        z.object({
          name: z.string().min(2),
          url: z.url({ protocol: /^https$/ }).refine((v) => {
            const u = new URL(v);
            return !u.username && !u.password;
          }),
        }),
      )
      .min(1),
  })
  .strict();
export const essay = rawEssay.refine(
  (e) =>
    modes.every((m, i) => lengthOf(e, m) <= [1200, 200, 900, 1200, 3500][i]),
  "Limite di parole",
);
export type Essay = z.infer<typeof rawEssay>;
export const extension = z
  .object({
    checked: z.iso.date(),
    worldview: line,
    context: line,
    questions: z.array(line).length(5),
    comparisons: line,
    relevance: line,
    surprises: z.array(line).length(5),
    disciplines: z.array(line).min(2).max(5),
    sources: rawEssay.shape.sources,
  })
  .strict();
export type Extension = z.infer<typeof extension>;
export function extraSections(e: Extension): [string, string[]][] {
  return [
    ["Il pensiero profondo dell’autore", [e.worldview]],
    ["Il contesto storico, sociale e culturale", [e.context]],
    ["Le cinque domande che il libro ti lascia", e.questions],
    ["Cosa sostiene l’autore e cosa dicono gli altri", [e.comparisons]],
    ["Quanto è attuale questo libro", [e.relevance]],
    ["Cinque idee sorprendenti e controintuitive", e.surprises],
    ["Collegamenti interdisciplinari", e.disciplines],
  ];
}
export const modes = [
  "Sintesi + guida",
  "Flash",
  "Sintesi",
  "Guida",
  "Completa",
] as const;
export type Mode = (typeof modes)[number];
export function sections(e: Essay, m: Mode): [string, string[]][] {
  const blocks: [string, string[]][] = [
    ["Il libro in 30 secondi", [e.flash]],
    ["Riassunto ragionato", e.argument.split("\n")],
    ["I 10 concetti fondamentali", e.concepts],
    ["Esempi e casi nel libro", [e.cases]],
    ["Vita e lavoro · la nostra lettura", [e.lesson]],
    ["Guida pratica", e.actions],
    ["Punti di forza e limiti", [e.critique]],
    ["Tre cose da ricordare", e.memory],
    ["Vale la pena leggerlo integralmente?", [e.verdict]],
  ];
  if (m === "Completa")
    blocks.splice(2, 0, ["Approfondimento critico", e.extended.split("\n")]);
  if (m === "Guida") return [blocks[4], blocks[5], blocks[7]];
  if (m === "Flash") return [blocks[0], blocks[7]];
  if (m === "Sintesi") return blocks.filter((_, i) => i !== 4 && i !== 5);
  return blocks;
}
export function lengthOf(e: Essay, m: Mode): number {
  return words(
    [
      ...sections(e, m).flat(2),
      e.scope,
      e.access,
      ...e.sources.map((s) => s.name),
    ].join(" "),
  );
}
