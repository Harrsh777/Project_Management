"use server";

import { revalidatePath } from "next/cache";
import { dropSessions, requireAdmin, requireUser } from "./auth";
import { get, hashPassword, run, verifyPassword } from "./db";
import type { FormState } from "./actions";
import type { Role } from "./types";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

async function checkEmail(email: string, exceptId?: number) {
  if (!EMAIL.test(email)) return "Enter a valid email address.";
  const taken = await get<{ id: number }>("SELECT id FROM users WHERE email = ?", email);
  if (taken && taken.id !== exceptId) return "That email is already in use.";
}

const checkPassword = (pw: string) =>
  pw.length < MIN_PASSWORD ? `Password must be at least ${MIN_PASSWORD} characters.` : undefined;

const passwordHashOf = async (userId: number) =>
  (await get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", userId))!.password_hash;

// ---- the signed-in user's own account ----

export async function changeEmailAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const email = text(data, "email").toLowerCase();
  if (!verifyPassword(String(data.get("current_password") ?? ""), await passwordHashOf(user.id)))
    return { error: "Current password is incorrect." };
  const error = await checkEmail(email, user.id);
  if (error) return { error };
  await run("UPDATE users SET email = ? WHERE id = ?", email, user.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function changePasswordAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser({ allowPending: true });
  const next = String(data.get("new_password") ?? "");
  if (!verifyPassword(String(data.get("current_password") ?? ""), await passwordHashOf(user.id)))
    return { error: "Current password is incorrect." };
  if (next !== String(data.get("confirm_password") ?? "")) return { error: "New passwords don't match." };
  const error = checkPassword(next);
  if (error) return { error };
  if (next === String(data.get("current_password") ?? "")) return { error: "Choose a different password from the current one." };
  await run("UPDATE users SET password_hash = ?, must_change = FALSE WHERE id = ?", hashPassword(next), user.id);
  await dropSessions(user.id, true); // sign out other devices
  return { ok: true };
}

// ---- admin: manage employees ----

export async function createUserAction(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const name = text(data, "name");
  const email = text(data, "email").toLowerCase();
  const password = String(data.get("password") ?? "");
  const role: Role = text(data, "role") === "admin" ? "admin" : "employee";
  if (!name) return { error: "Name is required." };
  const error = checkPassword(password);
  if (error) return { error };

  // Re-adding a removed employee's email restores that account.
  const existing = await get<{ id: number; active: boolean }>("SELECT id, active FROM users WHERE email = ?", email);
  if (existing?.active) return { error: "That email is already in use." };
  if (!existing) {
    const emailError = await checkEmail(email);
    if (emailError) return { error: emailError };
    await run("INSERT INTO users (name, email, password_hash, role, must_change) VALUES (?, ?, ?, ?, TRUE)", name, email, hashPassword(password), role);
  } else {
    await run("UPDATE users SET name = ?, password_hash = ?, role = ?, active = TRUE WHERE id = ?", name, hashPassword(password), role, existing.id);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateUserAction(id: number, _: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const name = text(data, "name");
  const email = text(data, "email").toLowerCase();
  const role: Role = text(data, "role") === "admin" ? "admin" : "employee";
  if (!name) return { error: "Name is required." };
  const error = await checkEmail(email, id);
  if (error) return { error };
  if (id === admin.id && role !== "admin") return { error: "You can't remove your own admin access." };
  await run("UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?", name, email, role, id);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resetPasswordAction(id: number, _: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const password = String(data.get("password") ?? "");
  const error = checkPassword(password);
  if (error) return { error };
  await run("UPDATE users SET password_hash = ?, must_change = TRUE WHERE id = ?", hashPassword(password), id);
  await dropSessions(id);
  return { ok: true };
}

/** "Removing" keeps the person's history but blocks login and frees up their open tasks. */
export async function setUserActiveAction(id: number, active: boolean) {
  const admin = await requireAdmin();
  if (id === admin.id) return;
  await run("UPDATE users SET active = ? WHERE id = ?", active, id);
  if (!active) {
    await run("UPDATE tasks SET assignee_id = NULL WHERE assignee_id = ? AND status <> 'done'", id);
    await dropSessions(id);
  }
  revalidatePath("/", "layout");
}
