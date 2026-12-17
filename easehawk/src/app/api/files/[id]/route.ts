import { getUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { downloadUrl } from "@/lib/storage";

/** Signed-in users are sent to a temporary S3 link (it handles streaming and video seeking). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUser())) return new Response("Unauthorized", { status: 401 });

  const row = await get<{ filename: string; mime: string; s3_key: string }>(
    "SELECT filename, mime, s3_key FROM attachments WHERE id = ?",
    Number((await params).id),
  );
  if (!row) return new Response("Not found", { status: 404 });

  return new Response(null, {
    status: 302,
    headers: {
      Location: await downloadUrl(row.s3_key, row.filename, row.mime),
      // Reuse the redirect for a few minutes so a page full of thumbnails isn't re-signed constantly.
      "Cache-Control": "private, max-age=600",
    },
  });
}
