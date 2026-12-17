import "server-only";
import { all, get } from "./db";
import type { Attachment, Comment, Doc, ManagedUser, Notification, Project, Task, User } from "./types";

const TASK_SELECT = `
  SELECT t.id, t.title, t.description, t.status, t.priority, t.due_date,
         t.project_id, p.name AS project_name,
         t.assignee_id, a.name AS assignee_name,
         t.creator_id, c.name AS creator_name,
         t.created_at, t.completed_at
  FROM tasks t
  LEFT JOIN projects p ON p.id = t.project_id
  LEFT JOIN users a ON a.id = t.assignee_id
  JOIN users c ON c.id = t.creator_id`;

export function listTasks(filter: { assigneeId?: number; projectId?: number; q?: string } = {}): Promise<Task[]> {
  const where: string[] = [];
  const params: (number | string)[] = [];
  if (filter.assigneeId) (where.push("t.assignee_id = ?"), params.push(filter.assigneeId));
  if (filter.projectId) (where.push("t.project_id = ?"), params.push(filter.projectId));
  const q = filter.q?.trim();
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    where.push("(t.title ILIKE ? OR t.description ILIKE ?)");
    params.push(like, like);
  }
  return all<Task>(`${TASK_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY t.id DESC`, ...params);
}

export const getTask = (id: number) => get<Task>(`${TASK_SELECT} WHERE t.id = ?`, id);

export const listUsers = () =>
  all<User>("SELECT id, name, email, role FROM users WHERE active ORDER BY role, name");

export const listAllUsers = () =>
  all<ManagedUser>("SELECT id, name, email, role, active FROM users ORDER BY active DESC, role, name");

export const getUserById = (id: number) => get<User>("SELECT id, name, email, role FROM users WHERE id = ?", id);

export const listProjects = () => all<Project>("SELECT id, name, description FROM projects ORDER BY name");

export const getProject = (id: number) =>
  get<Project>("SELECT id, name, description FROM projects WHERE id = ?", id);

export const listAttachments = (taskId: number) =>
  all<Attachment>(
    `SELECT a.id, a.task_id, a.user_id, u.name AS user_name, a.filename, a.mime, a.size, a.created_at
     FROM attachments a JOIN users u ON u.id = a.user_id
     WHERE a.task_id = ? ORDER BY a.id`,
    taskId,
  );

export const listComments = (taskId: number) =>
  all<Comment>(
    `SELECT c.id, u.name AS user_name, c.body, c.created_at
     FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.task_id = ? ORDER BY c.id`,
    taskId,
  );

export const unreadCount = async (userId: number) =>
  (await get<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND NOT read", userId))!.n;

export const listNotifications = (userId: number) =>
  all<Notification>(
    "SELECT id, message, link, read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 100",
    userId,
  );

/** Company-wide documents plus the user's own private ones. */
export const listDocuments = (userId: number) =>
  all<Doc>(
    `SELECT d.id, d.user_id, u.name AS user_name, d.filename, d.mime, d.size, d.is_public, d.created_at
     FROM documents d JOIN users u ON u.id = d.user_id
     WHERE d.is_public OR d.user_id = ? ORDER BY d.id DESC`,
    userId,
  );
