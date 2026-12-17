import { getUser } from "@/lib/auth";
import { getTask } from "@/lib/queries";
import { MAX_UPLOAD_BYTES, newKey, presignUpload } from "@/lib/storage";

const ALLOWED = /^(image|audio|video)\/[\w.+-]+$/;

/**
 * Step 1 of an upload: returns a signed form the browser POSTs the file to (straight to S3).
 * S3 itself rejects anything that isn't the declared type or is over the size limit.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 });

  const taskId = Number((await params).id);
  if (!(await getTask(taskId))) return Response.json({ error: "Task not found." }, { status: 404 });

  const { filename, mime, size } = await req.json().catch(() => ({}));
  const type = String(mime ?? "").split(";")[0];
  if (!ALLOWED.test(type))
    return Response.json({ error: `${filename ?? "That file"}: only images, audio and video are allowed.` }, { status: 415 });
  if (!(size > 0) || size > MAX_UPLOAD_BYTES)
    return Response.json({ error: `${filename ?? "That file"} is larger than 100 MB.` }, { status: 413 });

  const key = newKey(taskId);
  const { url, fields } = await presignUpload(key, type);
  return Response.json({ url, fields, key });
}
