// Runtime-neutral async database interface so the same API code runs on
// Cloudflare D1 (production) and node:sqlite (local dev and tests).
export interface RunResult {
  changes: number;
}

export interface BoundStatement {
  sql: string;
  params: unknown[];
}

export interface Statement {
  get<T = Record<string, unknown>>(...params: unknown[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(...params: unknown[]): Promise<T[]>;
  run(...params: unknown[]): Promise<RunResult>;
  bind(...params: unknown[]): BoundStatement;
}

export interface Db {
  prepare(sql: string): Statement;
  /** Runs all statements atomically (all succeed or none are applied). */
  batch(statements: BoundStatement[]): Promise<RunResult[]>;
}

// ---- Cloudflare D1 ----
interface D1PreparedLike {
  bind(...params: unknown[]): D1PreparedLike;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes?: number } }>;
}
export interface D1Like {
  prepare(sql: string): D1PreparedLike;
  batch(statements: D1PreparedLike[]): Promise<Array<{ meta: { changes?: number } }>>;
}

export function createD1Db(d1: D1Like): Db {
  return {
    prepare(sql) {
      return {
        get: async <T>(...p: unknown[]) =>
          ((await d1.prepare(sql).bind(...p).first<T>()) ?? undefined) as T | undefined,
        all: async <T>(...p: unknown[]) => (await d1.prepare(sql).bind(...p).all<T>()).results,
        run: async (...p: unknown[]) => ({
          changes: (await d1.prepare(sql).bind(...p).run()).meta.changes ?? 0,
        }),
        bind: (...p: unknown[]) => ({ sql, params: p }),
      };
    },
    async batch(statements) {
      const results = await d1.batch(statements.map((s) => d1.prepare(s.sql).bind(...s.params)));
      return results.map((r) => ({ changes: r.meta.changes ?? 0 }));
    },
  };
}
