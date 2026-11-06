import { Pool, type QueryResult } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
let pool: Pool | undefined;
export function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw new Error('Veri kaydı şu anda kullanılamıyor. Lütfen daha sonra yeniden deneyin.');
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 });
    attachDatabasePool(pool);
  }
  return pool;
}
// Application-owned SQL stays parameterized when moving its repository interface to Postgres.
export function postgresParameters(sql: string) {
  let result = '', parameter = 0, quote = '';
  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    if (quote) {
      result += char;
      if (char === quote) {
        if (sql[i + 1] === quote) result += sql[++i];
        else quote = '';
      }
    } else if (char === "'" || char === '"') { quote = char; result += char; }
    else result += char === '?' ? `$${++parameter}` : char;
  }
  return result;
}
function normalizedRow(row: Record<string, unknown>) {
  for (const key of ['likes', 'comments']) if (typeof row[key] === 'string') row[key] = Number(row[key]);
  return row;
}
function resultOf<T>(result: QueryResult) {
  return { results: result.rows.map(normalizedRow) as T[], meta: { changes: result.rowCount ?? 0 } };
}
class Statement {
  constructor(readonly sql: string, readonly values: unknown[] = []) {}
  bind(...values: unknown[]) { return new Statement(this.sql, values); }
  async all<T = Record<string, unknown>>() { return resultOf<T>(await getPool().query(postgresParameters(this.sql), this.values)); }
  async first<T = Record<string, unknown>>() { return (await this.all<T>()).results[0] ?? null; }
  async run() { return this.all(); }
}
export function database() {
  return {
    prepare: (sql: string) => new Statement(sql),
    async batch(statements: Statement[]) {
      const client = await getPool().connect();
      try {
        await client.query('BEGIN');
        const results = [];
        for (const statement of statements) results.push(resultOf(await client.query(postgresParameters(statement.sql), statement.values)));
        await client.query('COMMIT');
        return results;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally { client.release(); }
    },
  };
}
