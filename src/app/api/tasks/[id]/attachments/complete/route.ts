import path from "node:path";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { getTask } from "@/lib/queries";
import { MAX_UPLOAD_BYTES, deleteObjects, keyBelongsToTask, statObject } from "@/lib/storage";

/** Step 2 of an upload: confirm the file really reached S3, then attach it to the task. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 });

  const taskId = Number((await params).id);
  if (!(await getTask(taskId))) return Response.json({ error: "Task not found." }, { status: 404 });

  const { key, filename } = await req.json().catch(() => ({}));
  if (typeof key !== "string" || !keyBelongsToTask(key, taskId))
    return Response.json({ error: "Invalid upload." }, { status: 400 });

  // Trust what S3 stored, not what the browser claims.
  const stored = await statObject(key);
  if (!stored || stored.size > MAX_UPLOAD_BYTES || !/^(image|audio|video)\//.test(stored.mime)) {
    await deleteObjects([key]);
    return Response.json({ error: "The upload didn't finish. Please try again." }, { status: 422 });
  }

  const name = path.basename(String(filename ?? "file")).slice(0, 200) || "file";
  await run(
    "INSERT INTO attachments (task_id, user_id, filename, mime, size, s3_key) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (s3_key) DO NOTHING",
    taskId, user.id, name, stored.mime, stored.size, key,
  );
  revalidatePath(`/tasks/${taskId}`);
  return Response.json({ ok: true });
}
