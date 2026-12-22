import { DatabaseSync } from "node:sqlite";
import type { D1Query } from "./d1-store";

export function sqliteQuery(db: DatabaseSync): D1Query {
  return async (batch) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const results = batch.map(({ sql, params = [] }) => {
        const statement = db.prepare(sql);
        if (/^SELECT\s/i.test(sql.trim()))
          return { success: true as const, results: statement.all(...params) };
        const run = statement.run(...params);
        return {
          success: true as const,
          results: [],
          meta: { changes: Number(run.changes) },
        };
      });
      db.exec("COMMIT");
      return results;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
}
