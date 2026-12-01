// Crea el usuario inicial y (opcional) datos de ejemplo para los tres módulos.
import "dotenv/config";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

const { DATABASE_URL, SEED_NAME = "Admin", SEED_EMAIL, SEED_PASSWORD, SEED_DEMO = "true" } = process.env;
if (!DATABASE_URL || !SEED_EMAIL || !SEED_PASSWORD) {
  console.error("Faltan DATABASE_URL, SEED_EMAIL o SEED_PASSWORD en .env");
  process.exit(1);
}

const db = await mysql.createConnection({ uri: DATABASE_URL });
const hash = await bcrypt.hash(SEED_PASSWORD, 12);

const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [SEED_EMAIL]);
let userId;
if (existing.length) {
  userId = existing[0].id;
  await db.query("UPDATE users SET name = ?, password_hash = ? WHERE id = ?", [SEED_NAME, hash, userId]);
  console.log(`✓ Usuario ${SEED_EMAIL} actualizado`);
} else {
  const [r] = await db.query("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)", [SEED_NAME, SEED_EMAIL, hash]);
  userId = r.insertId;
  console.log(`✓ Usuario ${SEED_EMAIL} creado`);
}

if (SEED_DEMO !== "true") {
  await db.end();
  process.exit(0);
}

const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM tasks WHERE user_id = ?", [userId]);
if (n > 0) {
  console.log("· Ya hay datos de ejemplo, no se duplican");
  await db.end();
  process.exit(0);
}

const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};
const rand = (min, max) => Math.round(min + Math.random() * (max - min));

// ── Mi día
for (const [title, done] of [
  ["Planificar el día", 1],
  ["Bloque de trabajo profundo (2h)", 0],
  ["Revisar propuestas de clientes", 0],
  ["Caminar 30 minutos", 0],
  ["Leer 20 páginas", 1],
]) {
  await db.query("INSERT INTO tasks (user_id, title, done, due_date) VALUES (?, ?, ?, ?)", [userId, title, done, day(0)]);
}

const habitNames = ["Meditar", "Ejercicio", "Lectura", "Sin teléfono al dormir", "Levantarme temprano", "Beber agua"];
for (const [i, name] of habitNames.entries()) {
  const [h] = await db.query("INSERT INTO habits (user_id, name, position) VALUES (?, ?, ?)", [userId, name, i]);
  for (let d = -13; d <= 0; d++) {
    if (Math.random() < 0.7) await db.query("INSERT IGNORE INTO habit_logs (habit_id, log_date) VALUES (?, ?)", [h.insertId, day(d)]);
  }
}

const areas = ["Trabajo", "Aprendizaje", "Casa", "Salud"];
for (let d = -27; d <= 0; d++) {
  const sessions = rand(0, 4);
  for (let s = 0; s < sessions; s++) {
    await db.query("INSERT INTO focus_sessions (user_id, minutes, area, started_at) VALUES (?, ?, ?, ?)", [
      userId, [25, 25, 50, 45][rand(0, 3)], areas[rand(0, 3)], `${day(d)} ${String(8 + s * 2).padStart(2, "0")}:00:00`,
    ]);
  }
}

for (const [title, area, progress] of [
  ["Lanzar Nexo fase 1", "Trabajo", 35],
  ["Leer 12 libros este año", "Aprendizaje", 75],
  ["Correr 10 km", "Salud", 45],
  ["Meditar 100 días seguidos", "Salud", 42],
]) {
  await db.query("INSERT INTO goals (user_id, title, area, target, progress, due_date) VALUES (?, ?, ?, 100, ?, ?)", [userId, title, area, progress, day(rand(30, 200))]);
}

for (let d = -6; d <= 0; d++) {
  await db.query("INSERT INTO wellness_logs (user_id, log_date, water_ml, sleep_min, mood) VALUES (?, ?, ?, ?, ?)", [
    userId, day(d), rand(1200, 2500), rand(360, 480), rand(3, 5),
  ]);
}

// ── Negocio
const clientRows = [
  ["Hotel Brisas del Caribe", "Daniel Pérez", "Punta Cana"],
  ["Café Lumen", "Sara Núñez", "Santo Domingo"],
  ["Estudio Arcoíris", "Pablo Reyes", "Santiago"],
  ["Viajes Tidewater", "Ana Gómez", "Puerto Plata"],
  ["Clínica Norte", "Luis Marte", "Santiago"],
];
const clientIds = [];
for (const [name, contact, city] of clientRows) {
  const [c] = await db.query("INSERT INTO clients (user_id, name, contact, city) VALUES (?, ?, ?, ?)", [userId, name, contact, city]);
  clientIds.push(c.insertId);
}

let inv = 2001;
for (let m = -11; m <= 0; m++) {
  const count = rand(2, 4);
  for (let k = 0; k < count; k++) {
    const issued = new Date();
    issued.setMonth(issued.getMonth() + m, rand(1, 25));
    const due = new Date(issued);
    due.setDate(due.getDate() + 30);
    const isRecent = m >= -1;
    const status = isRecent && Math.random() < 0.6 ? "sent" : "paid";
    const paid = status === "paid" ? new Date(issued.getTime() + rand(5, 35) * 864e5) : null;
    await db.query(
      "INSERT INTO invoices (user_id, client_id, number, title, amount, status, issued_at, due_at, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [userId, clientIds[rand(0, clientIds.length - 1)], `FAC-${inv++}`, ["Sesión de fotos", "Campaña digital", "Diseño de marca", "Video promocional"][rand(0, 3)],
        rand(15000, 120000), status, issued.toISOString().slice(0, 10), due.toISOString().slice(0, 10), paid ? paid.toISOString().slice(0, 10) : null],
    );
  }
}
// dos facturas vencidas
for (let k = 0; k < 2; k++) {
  await db.query(
    "INSERT INTO invoices (user_id, client_id, number, title, amount, status, issued_at, due_at) VALUES (?, ?, ?, ?, ?, 'sent', ?, ?)",
    [userId, clientIds[k], `FAC-${inv++}`, "Retoque y entrega final", rand(20000, 60000), day(-50), day(-20 + k * 5)],
  );
}

let est = 101;
for (const status of ["draft", "sent", "sent", "accepted", "accepted", "declined"]) {
  await db.query("INSERT INTO estimates (user_id, client_id, number, title, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    userId, clientIds[rand(0, clientIds.length - 1)], `COT-${est++}`, ["Serie para redes", "Lanzamiento de producto", "Fotos de catálogo"][rand(0, 2)],
    rand(25000, 150000), status, day(-rand(1, 30)),
  ]);
}

// ── Finanzas
const [a1] = await db.query("INSERT INTO accounts (user_id, name, kind, last4, opening_balance) VALUES (?, 'Cuenta corriente', 'checking', '4182', 85000)", [userId]);
const [a2] = await db.query("INSERT INTO accounts (user_id, name, kind, last4, opening_balance) VALUES (?, 'Ahorros', 'savings', '7730', 240000)", [userId]);
await db.query("INSERT INTO accounts (user_id, name, kind, last4, opening_balance) VALUES (?, 'Tarjeta de crédito', 'credit', '0457', 0)", [userId]);

const cats = [["Supermercado", 2500, 7000], ["Restaurantes", 800, 3500], ["Servicios", 1500, 5000], ["Transporte", 400, 2000], ["Salud", 500, 4000], ["Suscripciones", 300, 1200]];
for (let d = -179; d <= 0; d++) {
  if (d % 15 === 0) await db.query("INSERT INTO transactions (user_id, account_id, amount, category, description, occurred_at) VALUES (?, ?, ?, 'Ingresos', 'Depósito de nómina', ?)", [userId, a1.insertId, rand(60000, 75000), day(d)]);
  if (Math.random() < 0.55) {
    const [cat, min, max] = cats[rand(0, cats.length - 1)];
    await db.query("INSERT INTO transactions (user_id, account_id, amount, category, description, occurred_at) VALUES (?, ?, ?, ?, ?, ?)", [userId, a1.insertId, -rand(min, max), cat, cat, day(d)]);
  }
  if (d % 30 === 0) await db.query("INSERT INTO transactions (user_id, account_id, amount, category, description, occurred_at) VALUES (?, ?, ?, 'Ahorro', 'Transferencia a ahorros', ?)", [userId, a2.insertId, 10000, day(d)]);
}

for (const [category, limit] of [["Supermercado", 30000], ["Restaurantes", 9000], ["Servicios", 12000], ["Transporte", 6000], ["Salud", 8000], ["Suscripciones", 3000]]) {
  await db.query("INSERT INTO budgets (user_id, category, monthly_limit) VALUES (?, ?, ?)", [userId, category, limit]);
}

for (const [name, target, saved] of [["Viaje a Lisboa", 180000, 72000], ["Fondo de emergencia", 300000, 214000], ["Laptop nueva", 95000, 43000]]) {
  await db.query("INSERT INTO savings_goals (user_id, name, target, saved, due_date) VALUES (?, ?, ?, ?, ?)", [userId, name, target, saved, day(rand(60, 300))]);
}

console.log("✓ Datos de ejemplo cargados");
await db.end();
