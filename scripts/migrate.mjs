// Aplica db/schema.sql (idempotente) y luego los cambios de columnas que CREATE TABLE IF NOT EXISTS no cubre.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL en .env");
  process.exit(1);
}

const sql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
const conn = await mysql.createConnection({ uri: url, multipleStatements: true });
await conn.query(sql);

// Columnas añadidas después de la primera versión: [tabla, columna, definición]
const columns = [
  ["transactions", "member_id", "INT UNSIGNED NULL, ADD CONSTRAINT fk_tx_member FOREIGN KEY (member_id) REFERENCES household_members(id) ON DELETE SET NULL"],
  ["transactions", "shared", "TINYINT(1) NOT NULL DEFAULT 0"],
  ["savings_goals", "color", "VARCHAR(20) NULL"],
];

for (const [table, column, def] of columns) {
  const [rows] = await conn.query(
    "SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
    [table, column],
  );
  if (!rows.length) {
    await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${def}`);
    console.log(`  + ${table}.${column}`);
  }
}

await conn.end();
console.log("✓ Esquema aplicado");
