import { getUser } from "@/lib/auth";
import { documentMime, DOCUMENT_TYPES_LABEL } from "@/lib/documents";
import { MAX_UPLOAD_BYTES, newDocumentKey, presignUpload } from "@/lib/storage";

/** Step 1 of a document upload: returns a signed form the browser POSTs the file to. */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 });

  const { filename, size, isPublic } = await req.json().catch(() => ({}));
  const name = String(filename ?? "That file");
  const mime = documentMime(name);
  if (!mime) return Response.json({ error: `${name}: only ${DOCUMENT_TYPES_LABEL} files are allowed.` }, { status: 415 });
  if (!(size > 0) || size > MAX_UPLOAD_BYTES) return Response.json({ error: `${name} is larger than 100 MB.` }, { status: 413 });
  if (isPublic && user.role !== "admin")
    return Response.json({ error: "Only admins can share documents with everyone." }, { status: 403 });

  const key = newDocumentKey(!!isPublic, user.id);
  const { url, fields } = await presignUpload(key, mime);
  return Response.json({ url, fields, key });
}
