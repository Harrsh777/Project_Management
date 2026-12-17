"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { login, logout, requireUser } from "./auth";
import { all, get, insert, run } from "./db";
import { notify } from "./notify";
import { canModify } from "./permissions";
import { getTask } from "./queries";
import { deleteObjects } from "./storage";
import { PRIORITIES, STATUSES, type Priority, type Status } from "./types";

export type FormState = { error?: string; ok?: boolean } | undefined;

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();

// ---- auth ----

export async function loginAction(_: FormState, data: FormData): Promise<FormState> {
  const ok = await login(text(data, "email"), String(data.get("password") ?? ""));
  if (!ok) return { error: "Invalid email or password." };
  redirect("/tasks");
}

export async function logoutAction() {
  await logout();
  redirect("/login");
}

// ---- tasks ----

export type TaskInput = {
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  due_date: string | null;
  assignee_id: number | null;
  project_id: number | null;
};
type Result<T = object> = { error: string } | ({ error?: undefined } & T);

/** Returns an error message if any provided field is invalid. */
async function validate(t: Partial<TaskInput>): Promise<string | undefined> {
  if (t.title !== undefined && !t.title.trim()) return "Title is required.";
  if (t.status !== undefined && !STATUSES.includes(t.status)) return "Invalid status.";
  if (t.priority !== undefined && !PRIORITIES.includes(t.priority)) return "Invalid priority.";
  if (t.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(t.due_date)) return "Invalid due date.";
  if (t.assignee_id && !(await get("SELECT 1 FROM users WHERE id = ? AND active", t.assignee_id))) return "Unknown assignee.";
  if (t.project_id && !(await get("SELECT 1 FROM projects WHERE id = ?", t.project_id))) return "Unknown project.";
}

export async function createTaskAction(input: Partial<TaskInput>): Promise<Result<{ id: number }>> {
  const user = await requireUser();
  const error = await validate(input);
  if (error) return { error };
  if (!input.title) return { error: "Title is required." };
  const status = input.status ?? "todo";
  const id = await insert(
    `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id, project_id, creator_id, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ${status === "done" ? "now()" : "NULL"})`,
    input.title.trim(), input.description?.trim() ?? "", status, input.priority ?? "medium",
    input.due_date || null, input.assignee_id || null, input.project_id || null, user.id,
  );
  if (input.assignee_id && input.assignee_id !== user.id)
    await notify(input.assignee_id, `${user.name} assigned you "${input.title.trim()}"`, `/tasks/${id}`);
  revalidatePath("/", "layout");
  return { id };
}

const EDITABLE = ["title", "description", "status", "priority", "due_date", "assignee_id", "project_id"] as const;

/** Updates only the fields present in `patch` (used by auto-save, drag-and-drop and the status menu). */
export async function updateTaskAction(id: number, patch: Partial<TaskInput>): Promise<Result> {
  const user = await requireUser();
  const task = await getTask(id);
  if (!task || !canModify(user, task)) return { error: "You can't edit this task." };
  const error = await validate(patch);
  if (error) return { error };

  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  for (const key of EDITABLE) {
    if (!(key in patch)) continue;
    let value = patch[key] as string | number | null | undefined;
    if (typeof value === "string" && key !== "description") value = value.trim() || (key === "due_date" ? null : value);
    sets.push(`${key} = ?`);
    values.push(value === undefined || value === "" ? (key === "description" ? "" : null) : value);
  }
  if (patch.status !== undefined) {
    // Keep the original completion time if it was already done.
    sets.push(patch.status === "done" ? "completed_at = COALESCE(completed_at, now())" : "completed_at = NULL");
  }
  if (!sets.length) return {};
  await run(`UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`, ...values, id);

  if (patch.assignee_id && patch.assignee_id !== task.assignee_id && patch.assignee_id !== user.id)
    await notify(patch.assignee_id, `${user.name} assigned you "${(patch.title ?? task.title).trim()}"`, `/tasks/${id}`);
  revalidatePath("/", "layout");
  return {};
}

export async function deleteTaskAction(id: number): Promise<Result> {
  const user = await requireUser();
  const task = await getTask(id);
  if (!task || !canModify(user, task)) return { error: "You can't delete this task." };
  const files = await all<{ s3_key: string }>("SELECT s3_key FROM attachments WHERE task_id = ?", id);
  await run("DELETE FROM tasks WHERE id = ?", id); // comments and attachment rows go with it
  await deleteObjects(files.map((f) => f.s3_key));
  revalidatePath("/", "layout");
  return {};
}

// ---- comments / attachments ----

export async function addCommentAction(taskId: number, body: string): Promise<Result> {
  const user = await requireUser();
  body = body.trim();
  if (!body) return { error: "Write something first." };
  const task = await getTask(taskId);
  if (!task) return { error: "Task not found." };
  await run("INSERT INTO comments (task_id, user_id, body) VALUES (?, ?, ?)", taskId, user.id, body);
  const others = new Set([task.assignee_id, task.creator_id]);
  others.delete(user.id);
  for (const id of others) if (id) await notify(id, `${user.name} commented on "${task.title}"`, `/tasks/${taskId}`);
  revalidatePath(`/tasks/${taskId}`);
  return {};
}

export async function deleteAttachmentAction(id: number) {
  const user = await requireUser();
  const row = await get<{ user_id: number; task_id: number; s3_key: string }>(
    "SELECT user_id, task_id, s3_key FROM attachments WHERE id = ?",
    id,
  );
  if (!row || (row.user_id !== user.id && user.role !== "admin")) return;
  await run("DELETE FROM attachments WHERE id = ?", id);
  await deleteObjects([row.s3_key]);
  revalidatePath(`/tasks/${row.task_id}`);
}

// ---- documents ----

export async function deleteDocumentAction(id: number) {
  const user = await requireUser();
  const row = await get<{ user_id: number; is_public: boolean; s3_key: string }>(
    "SELECT user_id, is_public, s3_key FROM documents WHERE id = ?",
    id,
  );
  // Owners remove their own files; admins can also remove any public document.
  if (!row || (row.user_id !== user.id && !(user.role === "admin" && row.is_public))) return;
  await run("DELETE FROM documents WHERE id = ?", id);
  await deleteObjects([row.s3_key]);
  revalidatePath("/documents");
}

// ---- projects ----

export async function createProjectAction(name: string, description: string): Promise<Result<{ id: number }>> {
  await requireUser();
  name = name.trim();
  if (!name) return { error: "Project name is required." };
  if (await get("SELECT 1 FROM projects WHERE lower(name) = lower(?)", name))
    return { error: "A project with this name already exists." };
  const id = await insert("INSERT INTO projects (name, description) VALUES (?, ?)", name, description.trim());
  revalidatePath("/", "layout");
  return { id };
}

// ---- notifications ----

export async function markAllReadAction() {
  const user = await requireUser();
  await run("UPDATE notifications SET read = TRUE WHERE user_id = ?", user.id);
  revalidatePath("/notifications");
}
