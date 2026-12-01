import "server-only";
import mysql from "mysql2/promise";

type Pool = mysql.Pool;
const g = globalThis as unknown as { __nexoPool?: Pool };

export const pool: Pool =
  g.__nexoPool ??
  mysql.createPool({
    uri: process.env.DATABASE_URL,
    connectionLimit: 10,
    decimalNumbers: true,
    dateStrings: true,
    timezone: "Z",
  });

if (process.env.NODE_ENV !== "production") g.__nexoPool = pool;

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.query(sql, params);
  return rows as T[];
}

export async function one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}
