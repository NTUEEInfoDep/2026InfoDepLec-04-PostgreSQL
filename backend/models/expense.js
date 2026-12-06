import pg from "pg";

const initialExpenses = [
  {
    id: "69862077-f127-45a0-9cb2-39fa73592aca",
    title: "expense 1",
    value: 100,
    updateDate: "2026/9/13 下午11:00:51",
  },
  {
    id: "69862077-f127-45a0-9cb2-39fa4359facb",
    title: "expense 2",
    value: 200,
    updateDate: "2026/9/15 上午12:13:03",
  },
];

const { Pool } = pg;
let pool;

export async function connectToDatabase() {
  pool ??= new Pool({
    connectionString:
      process.env.DATABASE_URL ??
      "postgres://expense_tracker:expense_tracker@127.0.0.1:5432/expense_tracker",
  });
  await pool.query("SELECT 1");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      value NUMERIC NOT NULL,
      update_date TEXT NOT NULL
    )
  `);

  const { rows } = await pool.query("SELECT COUNT(*) FROM expenses");
  if (rows[0].count === "0") {
    const values = initialExpenses.flatMap(({ id, title, value, updateDate }) => [
      id,
      title,
      value,
      updateDate,
    ]);
    await pool.query(
      `INSERT INTO expenses (id, title, value, update_date)
       VALUES ($1, $2, $3, $4), ($5, $6, $7, $8)`,
      values,
    );
  }

  return pool;
}

export function getDatabasePool() {
  if (!pool) {
    throw new Error("PostgreSQL has not been connected");
  }
  return pool;
}
