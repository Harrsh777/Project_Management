import path from "node:path";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { isDocumentMime } from "@/lib/documents";
import { MAX_UPLOAD_BYTES, deleteObjects, documentKeyIsPublic, keyBelongsToUserDocs, statObject } from "@/lib/storage";

/** Step 2 of a document upload: confirm the file reached S3, then record it. */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 });

  const { key, filename } = await req.json().catch(() => ({}));
  if (typeof key !== "string") return Response.json({ error: "Invalid upload." }, { status: 400 });

  // The key was issued by step 1, so it tells us which kind of document this is.
  const isPublic = documentKeyIsPublic(key);
  if (isPublic ? user.role !== "admin" : !keyBelongsToUserDocs(key, user.id))
    return Response.json({ error: "Invalid upload." }, { status: 400 });

  const stored = await statObject(key);
  if (!stored || stored.size > MAX_UPLOAD_BYTES || !isDocumentMime(stored.mime)) {
    await deleteObjects([key]);
    return Response.json({ error: "The upload didn't finish. Please try again." }, { status: 422 });
  }

  const name = path.basename(String(filename ?? "document")).slice(0, 200) || "document";
  await run(
    "INSERT INTO documents (user_id, filename, mime, size, s3_key, is_public) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (s3_key) DO NOTHING",
    user.id, name, stored.mime, stored.size, key, isPublic,
  );
  revalidatePath("/documents");
  return Response.json({ ok: true });
}
