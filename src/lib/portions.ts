import type { Session } from "./schema";
import { view } from "./schema";
export function backupView(s: Session, part: number, group = 10) {
  const all = view.parse(s);
  if (part < 0) return all;
  const start = part * group;
  const books = [...all.books]
    .sort((a, b) => a.added.localeCompare(b.added) || a.id.localeCompare(b.id))
    .slice(start, start + group);
  const included = new Set(books.map((b) => b.id));
  const states = Object.fromEntries(
    Object.entries(all.me.states).filter(([id]) => included.has(id)),
  );
  return {
    ...all,
    books,
    me: { ...all.me, states },
    diary: all.diary.filter((d) => included.has(d.book)),
  };
}
