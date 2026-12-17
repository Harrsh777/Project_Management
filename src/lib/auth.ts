import "server-only";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { get, run, verifyPassword } from "./db";
import type { User } from "./types";

const COOKIE = "session";
const SESSION_DAYS = 7;

export async function login(email: string, password: string): Promise<boolean> {
  const row = await get<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = ? AND active",
    email.trim().toLowerCase(),
  );
  // Don't reveal whether the email exists.
  if (!row || !verifyPassword(password, row.password_hash)) return false;

  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  await run("DELETE FROM sessions WHERE expires_at < now()"); // tidy up old sessions
  await run("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", token, row.id, expires.toISOString());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    expires,
    path: "/",
  });
  return true;
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE token = ?", token);
  jar.delete(COOKIE);
}

/** The signed-in user, or null. Safe to call from route handlers and actions. */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = await get<User>(
    `SELECT u.id, u.name, u.email, u.role, u.must_change FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > now() AND u.active`,
    token,
  );
  return row ?? null;
});

/** For pages and actions: redirect to /login when signed out. */
export async function requireUser(opts: { allowPending?: boolean } = {}): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  // Accounts with a temporary password must choose their own first.
  if (user.must_change && !opts.allowPending) redirect("/welcome");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/tasks");
  return user;
}

/** Sign a user out everywhere, optionally keeping the current browser's session. */
export async function dropSessions(userId: number, keepCurrent = false) {
  const keep = keepCurrent ? (await cookies()).get(COOKIE)?.value : undefined;
  if (keep) await run("DELETE FROM sessions WHERE user_id = ? AND token <> ?", userId, keep);
  else await run("DELETE FROM sessions WHERE user_id = ?", userId);
}
