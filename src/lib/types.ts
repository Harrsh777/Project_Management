export const STATUSES = ["todo", "in_progress", "done"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

export type Role = "admin" | "employee";

export type User = { id: number; name: string; email: string; role: Role; must_change?: boolean };
export type ManagedUser = User & { active: boolean };
export type Project = { id: number; name: string; description: string };

export type Task = {
  id: number;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  due_date: string | null;
  project_id: number | null;
  project_name: string | null;
  assignee_id: number | null;
  assignee_name: string | null;
  creator_id: number;
  creator_name: string;
  created_at: string;
  completed_at: string | null;
};

export type Attachment = {
  id: number;
  task_id: number;
  user_id: number;
  user_name: string;
  filename: string;
  mime: string;
  size: number;
  created_at: string;
};

export type Comment = { id: number; user_name: string; body: string; created_at: string };

export type Notification = { id: number; message: string; link: string; read: boolean; created_at: string };

export type Doc = {
  id: number;
  user_id: number;
  user_name: string;
  filename: string;
  mime: string;
  size: number;
  is_public: boolean;
  created_at: string;
};
