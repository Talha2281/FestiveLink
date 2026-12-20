import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Db } from './db-adapter.ts';

// node:sqlite implementation of the shared Db interface (local dev, tests, self-hosting).
export function createNodeDb(dbFilePath?: string): Db & { close(): void } {
  const resolved = dbFilePath ?? path.resolve(process.cwd(), 'data', 'festivelink.sqlite');
  if (resolved !== ':memory:') fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const sqlite = new DatabaseSync(resolved);
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA journal_mode = WAL;');

  const asParams = (p: unknown[]) => p as Array<string | number | bigint | null | Uint8Array>;

  return {
    prepare(sql) {
      return {
        get: async <T>(...p: unknown[]) =>
          sqlite.prepare(sql).get(...asParams(p)) as T | undefined,
        all: async <T>(...p: unknown[]) => sqlite.prepare(sql).all(...asParams(p)) as T[],
        run: async (...p: unknown[]) => ({
          changes: Number(sqlite.prepare(sql).run(...asParams(p)).changes),
        }),
        bind: (...p: unknown[]) => ({ sql, params: p }),
      };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const out = statements.map((s) => ({
          changes: Number(sqlite.prepare(s.sql).run(...asParams(s.params)).changes),
        }));
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    close() {
      sqlite.close();
    },
  };
}
