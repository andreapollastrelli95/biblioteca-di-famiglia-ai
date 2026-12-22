import { essay, extension } from "./essay";
import { z } from "zod";
const short = z.string().max(350),
  date = z.iso.datetime(),
  id = z.uuid();
const pointer = z.string().regex(/^[a-f0-9]{64}$/);
export const studySchema = z.object({
  engine: z.enum(["locale", "cloudflare", "groq"]),
  parts: z.array(z.string().min(1).max(3200)).min(1).max(4),
  partial: z.boolean(),
  guided: z.boolean().optional(),
  created: date,
});
export type Study = z.infer<typeof studySchema>;
const label = short.trim().min(1);
const link = z
  .url({ protocol: /^https$/ })
  .max(1500)
  .refine((value) => {
    const url = new URL(value);
    return !url.username && !url.password;
  });
export const guideSchema = z.object({
  date: z.iso.date(),
  checked: z.iso.date(),
  language: label,
  price: label.optional(),
  genre: label,
  categories: z.array(label).min(1).max(10),
  collections: z.array(label).max(12),
  publisherUrl: link,
  buyUrl: link.optional(),
  coverUrl: link,
  sources: z.array(link).min(1).max(16),
  description: z.string().trim().min(1).max(1400),
  deep: z.string().trim().min(1).max(4000),
  why: z.string().trim().min(1).max(1400),
  questions: z.array(label).length(5),
  subjects: z.array(label).min(1).max(10),
  bio: z.string().trim().min(1).max(1400),
  difficulty: z.string().trim().min(1).max(1000),
  connections: z
    .array(
      z.object({ isbn: z.string().regex(/^97[89]\d{10}$/), reason: label }),
    )
    .max(8),
});
export type Guide = z.infer<typeof guideSchema>;
const edition = z.object({
  guide: guideSchema.optional(),
  essay: essay.optional(),
  extension: extension.optional(),
  original: short.optional(),
  alias: short.optional(),
  reference: link.optional(),
  description: z.string().max(3200).optional(),
  study: studySchema.optional(),
  title: short.min(1),
  author: short,
  isbn: short,
  publisher: short,
  year: short,
  pages: short,
  category: short,
  source: z.array(short).max(40),
  text: z.string().max(180000),
  summary: z.string().max(8000),
  level: z.number().int().min(1).max(4),
  topics: z.array(short).max(12),
  updated: date,
  cover: pointer.optional(),
  audio: pointer.optional(),
  podcast: pointer.optional(),
  podcastDuration: z.number().nonnegative().optional(),
  duration: z.number().nonnegative().optional(),
});
export const book = edition.extend({
  id,
  added: date,
  by: z.number().int().min(0).max(2),
  history: z.array(edition).max(10),
});
export type Book = z.infer<typeof book>;
export const progress = z.object({
  note: z.string().max(12000),
  status: z.enum(["Da leggere", "In lettura", "Letto"]),
  star: z.boolean(),
  queue: z.boolean(),
  time: z.number().nonnegative(),
  podcastTime: z.number().nonnegative().optional(),
  last: z.string().max(35),
  readAt: short.optional(),
  learned: z.array(short).optional(),
});
export type Progress = z.infer<typeof progress>;
export const empty: Progress = {
  note: "",
  status: "Da leggere",
  star: false,
  queue: false,
  time: 0,
  last: "",
};
export const profile = z.object({
  states: z.record(id, progress),
  theme: z.enum(["avorio", "seppia", "notte"]),
  simple: z.boolean(),
  opened: z.boolean(),
  queries: z.array(short).max(30),
  backup: short.optional(),
  listened: z.number().nonnegative(),
});
export const initial = (): z.infer<typeof profile> => ({
  states: {},
  theme: "avorio",
  simple: false,
  opened: false,
  queries: [],
  listened: 0,
});
export const shared = z.object({
  books: z.array(book).max(1000),
  diary: z
    .array(
      z.object({
        id,
        by: z.number().int().min(0).max(2),
        book: id,
        message: z.string().min(1).max(3000),
        date,
        gift: z.boolean(),
      }),
    )
    .max(1500),
});
export const view = shared.extend({
  me: profile,
  rev: z.number().int().nonnegative(),
});
export type View = z.infer<typeof view>;
export type Session = View & {
  user: number;
  names: string[];
  gift: string;
  local: boolean;
  remote?: "cloudflare" | "groq";
};
export const archive = shared.extend({
  profiles: z.tuple([profile, profile]),
  family: profile.optional(),
  rev: z.number().int().nonnegative(),
});
export type Archive = z.infer<typeof archive>;
export function project(db: Archive, user: number): View {
  return {
    rev: db.rev,
    me: user === 2 ? (db.family ?? initial()) : db.profiles[user],
    books: db.books,
    diary: db.diary,
  };
}
export const fresh = (): Archive => ({
  rev: 0,
  profiles: [initial(), initial()],
  books: [],
  diary: [],
});
