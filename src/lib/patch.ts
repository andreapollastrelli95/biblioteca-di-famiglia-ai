import type { Session } from "./schema";
// Si inviano solo libri diversi dalla revisione caricata e nuove voci di diario.
// Il server controlla la revisione prima di integrare le modifiche.
export function patch(before: Session, change: Partial<Session>) {
  const old = new Map(before.books.map((x) => [x.id, x]));
  const known = new Set(before.diary.map((d) => d.id));
  const books = (change.books || []).filter((b) => {
    const v = old.get(b.id);
    return b !== v && (!v || JSON.stringify(b) !== JSON.stringify(v));
  });
  return {
    patch: true,
    user: before.user,
    rev: change.rev ?? before.rev,
    me: change.me ?? before.me,
    books,
    diary: (change.diary || []).filter((d) => !known.has(d.id)),
  };
}
