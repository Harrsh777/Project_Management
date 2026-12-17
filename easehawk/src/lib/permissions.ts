import type { Task, User } from "./types";

/** Only the assignee, the creator or an admin may change or delete a task. */
export function canModify(user: User, task: Pick<Task, "assignee_id" | "creator_id">) {
  return user.role === "admin" || task.assignee_id === user.id || task.creator_id === user.id;
}

export const today = () => new Date().toISOString().slice(0, 10);

export function withPermissions(user: User, tasks: Task[]) {
  return tasks.map((t) => ({ ...t, canEdit: canModify(user, t) }));
}
