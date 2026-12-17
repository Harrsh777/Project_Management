import { DocumentList } from "@/components/DocumentList";
import { DocumentUpload } from "@/components/DocumentUpload";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listDocuments } from "@/lib/queries";

export default async function DocumentsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const docs = await listDocuments(user.id);
  const shared = docs.filter((d) => d.is_public);
  const mine = docs.filter((d) => !d.is_public);

  return (
    <>
      <PageHeader title="Documents" subtitle="Shared company documents and your own files" />
      <div className="mx-auto grid max-w-3xl gap-8 p-6">
        <section className="grid gap-3">
          <div>
            <h2 className="text-14 font-semibold">Company documents</h2>
            <p className="text-12 text-tertiary">Visible to everyone{isAdmin ? "; only admins can add or remove these" : ""}</p>
          </div>
          {isAdmin && <DocumentUpload isPublic title="Click to share a document with everyone" />}
          <DocumentList items={shared} userId={user.id} isAdmin={isAdmin} empty="No shared documents yet" />
        </section>

        <section className="grid gap-3">
          <div>
            <h2 className="text-14 font-semibold">My documents</h2>
            <p className="text-12 text-tertiary">Only you can see these</p>
          </div>
          <DocumentUpload isPublic={false} title="Click to upload a document" />
          <DocumentList items={mine} userId={user.id} isAdmin={isAdmin} empty="You haven't uploaded anything yet" />
        </section>
      </div>
    </>
  );
}
