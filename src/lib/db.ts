import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Pool, types } from "pg";

// ---- value parsing: keep JSON-friendly values (ids and counts as numbers, dates as strings) ----
types.setTypeParser(20, Number); // BIGINT (ids, COUNT)
types.setTypeParser(1082, (v) => v); // DATE        -> "2026-12-31"
types.setTypeParser(1184, (v) => new Date(v).toISOString()); // TIMESTAMPTZ -> ISO string

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, "hex"));
}

// Accounts are created on first run. Password = first name + "@123".
const PEOPLE: [name: string, role: "admin" | "employee"][] = [
  ["Rajat", "admin"],
  ["Harsh", "employee"],
  ["Mayukh", "employee"],
  ["Palak", "employee"],
  ["Anish", "employee"],
  ["Suraj", "employee"],
  ["Soubhik", "employee"],
];

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'employee')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    must_change BOOLEAN NOT NULL DEFAULT FALSE
  );
  ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change BOOLEAN NOT NULL DEFAULT FALSE;
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
  );
  CREATE TABLE IF NOT EXISTS projects (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    due_date DATE,
    project_id BIGINT REFERENCES projects(id) ON DELETE SET NULL,
    assignee_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    creator_id BIGINT NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
  );
  CREATE INDEX IF NOT EXISTS tasks_assignee ON tasks(assignee_id);
  CREATE INDEX IF NOT EXISTS tasks_project ON tasks(project_id);
  CREATE TABLE IF NOT EXISTS attachments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    filename TEXT NOT NULL,
    mime TEXT NOT NULL,
    size BIGINT NOT NULL,
    s3_key TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS attachments_task ON attachments(task_id);
  CREATE TABLE IF NOT EXISTS comments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS comments_task ON comments(task_id);
  CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    link TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS notifications_user ON notifications(user_id, read);
  CREATE TABLE IF NOT EXISTS documents (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    filename TEXT NOT NULL,
    mime TEXT NOT NULL,
    size BIGINT NOT NULL,
    s3_key TEXT NOT NULL UNIQUE,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS documents_user ON documents(user_id);
`;

function createPool() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");
  const url = new URL(raw);
  const local = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  // We control TLS ourselves, so drop any sslmode from the URL.
  url.searchParams.delete("sslmode");

  let ssl: false | { ca?: string; rejectUnauthorized: boolean } = false;
  if (!local && process.env.DATABASE_SSL !== "false") {
    // Aurora/RDS certificates are signed by the AWS RDS CA bundle (certs/rds-global-bundle.pem).
    let ca: string | undefined;
    try {
      ca = readFileSync(path.join(process.cwd(), "certs", "rds-global-bundle.pem"), "utf8");
    } catch {}
    ssl = { ca, rejectUnauthorized: true };
  }
  const pool = new Pool({
    connectionString: url.toString(),
    ssl,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    // Aurora Serverless can take ~15 s to resume after being idle.
    connectionTimeoutMillis: 45_000,
  });
  pool.on("error", (err) => console.error("Postgres pool error:", err.message));
  return pool;
}

/** Creates the tables and seeds the accounts. A lock keeps parallel workers (e.g. `next build`) from racing. */
async function initialize(pool: Pool) {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(727274)");
    await client.query(SCHEMA);
    const { rows } = await client.query("SELECT COUNT(*)::int AS n FROM users");
    if (rows[0].n === 0) {
      for (const [name, role] of PEOPLE) {
        const first = name.toLowerCase();
        await client.query(
          "INSERT INTO users (name, email, password_hash, role, must_change) VALUES ($1, $2, $3, $4, TRUE) ON CONFLICT (email) DO NOTHING",
          [name, `${first}@easehawk.com`, hashPassword(`${first}@123`), role],
        );
      }
    }
  } finally {
    await client.query("SELECT pg_advisory_unlock(727274)").catch(() => {});
    client.release();
  }
}

// One pool for the whole process, reused across Next.js dev hot reloads.
const g = globalThis as unknown as { __pool?: Pool; __ready?: Promise<void> };

function ready(): Promise<void> {
  g.__pool ??= createPool();
  g.__ready ??= initialize(g.__pool).catch((err) => {
    g.__ready = undefined; // allow a retry on the next query
    throw err;
  });
  return g.__ready;
}

type Param = string | number | boolean | null;

/** Our SQL uses `?` placeholders; Postgres wants $1, $2, … */
const toPg = (text: string) => {
  let i = 0;
  return text.replace(/\?/g, () => `$${++i}`);
};

async function exec<T extends object>(text: string, params: Param[]) {
  await ready();
  return g.__pool!.query<T>(toPg(text), params);
}

export async function all<T extends object>(text: string, ...params: Param[]): Promise<T[]> {
  return (await exec<T>(text, params)).rows;
}

export async function get<T extends object>(text: string, ...params: Param[]): Promise<T | undefined> {
  return (await exec<T>(text, params)).rows[0];
}

/** Runs a statement; returns the number of rows it changed. */
export async function run(text: string, ...params: Param[]): Promise<number> {
  return (await exec(text, params)).rowCount ?? 0;
}

/** Runs an INSERT and returns the new row's id. */
export async function insert(text: string, ...params: Param[]): Promise<number> {
  return (await exec<{ id: number }>(`${text} RETURNING id`, params)).rows[0].id;
}

export const now = () => new Date().toISOString();
