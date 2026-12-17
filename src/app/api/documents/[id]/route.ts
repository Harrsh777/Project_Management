import { getUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { downloadUrl } from "@/lib/storage";

/** Public documents are open to everyone signed in; private ones only to their owner. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const row = await get<{ filename: string; mime: string; s3_key: string; user_id: number; is_public: boolean }>(
    "SELECT filename, mime, s3_key, user_id, is_public FROM documents WHERE id = ?",
    Number((await params).id),
  );
  if (!row || (!row.is_public && row.user_id !== user.id)) return new Response("Not found", { status: 404 });

  return new Response(null, {
    status: 302,
    headers: { Location: await downloadUrl(row.s3_key, row.filename, row.mime), "Cache-Control": "private, max-age=600" },
  });
}
