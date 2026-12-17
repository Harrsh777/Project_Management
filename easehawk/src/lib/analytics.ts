import "server-only";
import { all } from "./db";

export type UserStats = {
  id: number;
  name: string;
  total: number;
  todo: number;
  in_progress: number;
  done: number;
  overdue: number;
  done_7d: number;
  done_30d: number;
  completion_rate: number; // 0-100
  avg_hours: number | null; // average hours from creation to completion
};

const DAY = 864e5;

export async function userStats(onlyUserId?: number): Promise<UserStats[]> {
  const rows = await all<Omit<UserStats, "completion_rate">>(
    `SELECT u.id, u.name,
       COUNT(t.id) AS total,
       COUNT(*) FILTER (WHERE t.status = 'todo') AS todo,
       COUNT(*) FILTER (WHERE t.status = 'in_progress') AS in_progress,
       COUNT(*) FILTER (WHERE t.status = 'done') AS done,
       COUNT(*) FILTER (WHERE t.status <> 'done' AND t.due_date < CURRENT_DATE) AS overdue,
       COUNT(*) FILTER (WHERE t.status = 'done' AND t.completed_at >= now() - interval '7 days') AS done_7d,
       COUNT(*) FILTER (WHERE t.status = 'done' AND t.completed_at >= now() - interval '30 days') AS done_30d,
       (AVG(EXTRACT(EPOCH FROM (t.completed_at - t.created_at)) / 3600)
          FILTER (WHERE t.status = 'done' AND t.completed_at IS NOT NULL))::float8 AS avg_hours
     FROM users u LEFT JOIN tasks t ON t.assignee_id = u.id
     WHERE u.role = 'employee' AND u.active ${onlyUserId ? "AND u.id = ?" : ""}
     GROUP BY u.id ORDER BY u.name`,
    ...(onlyUserId ? [onlyUserId] : []),
  );
  return rows.map((r) => ({
    ...r,
    completion_rate: r.total ? Math.round((r.done / r.total) * 100) : 0,
  }));
}

/** Tasks completed per day for the last `days` days (oldest first). */
export async function completionsPerDay(days = 14, userId?: number) {
  const since = new Date(Date.now() - (days - 1) * DAY).toISOString().slice(0, 10);
  const rows = await all<{ day: string; n: number }>(
    `SELECT to_char(completed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, COUNT(*) AS n FROM tasks
     WHERE status = 'done' AND completed_at >= ?::date ${userId ? "AND assignee_id = ?" : ""}
     GROUP BY day`,
    since,
    ...(userId ? [userId] : []),
  );
  const byDay = new Map(rows.map((r) => [r.day, r.n]));
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(Date.now() - (days - 1 - i) * DAY).toISOString().slice(0, 10);
    return { day, n: byDay.get(day) ?? 0 };
  });
}
