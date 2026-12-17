import { getUser } from "@/lib/auth";
import { get, run } from "@/lib/db";

/** Opening a notification marks it read, then goes to the task. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.redirect(new URL("/login", req.url));
  const id = Number((await params).id);
  const row = await get<{ link: string }>("SELECT link FROM notifications WHERE id = ? AND user_id = ?", id, user.id);
  if (!row) return Response.redirect(new URL("/notifications", req.url));
  await run("UPDATE notifications SET read = TRUE WHERE id = ?", id);
  return Response.redirect(new URL(row.link, req.url));
}
