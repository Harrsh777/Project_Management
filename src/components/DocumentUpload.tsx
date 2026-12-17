"use client";

import { Icon } from "@makeplane/propel/components/icon";
import { LinearProgress } from "@makeplane/propel/components/linear-progress";
import { AttachOutline } from "@makeplane/propel/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DOCUMENT_ACCEPT, DOCUMENT_TYPES_LABEL } from "@/lib/documents";
import { toast } from "@/lib/toast";
import { sendToS3 } from "@/lib/upload";

/** Drop zone that uploads documents straight to S3. `isPublic` documents are visible to everyone (admins only). */
export function DocumentUpload({ isPublic, title }: { isPublic: boolean; title: string }) {
  const router = useRouter();
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  async function upload(files: File[]) {
    if (!files.length) return;
    setProgress(0);
    let added = 0;
    for (const [i, file] of files.entries()) {
      try {
        const signed = await fetch("/api/documents", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, size: file.size, isPublic }),
        });
        if (!signed.ok) throw new Error((await signed.json().catch(() => ({}))).error ?? "Upload failed.");
        const { url, fields, key } = await signed.json();
        await sendToS3(file, { url, fields }, (f) => setProgress(Math.round(((i + f) / files.length) * 100)));
        const done = await fetch("/api/documents/complete", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, filename: file.name }),
        });
        if (!done.ok) throw new Error((await done.json().catch(() => ({}))).error ?? "Upload failed.");
        added++;
      } catch (err) {
        toast("error", `Couldn't upload ${file.name}`, err instanceof Error ? err.message : "Upload failed.");
      }
    }
    setProgress(null);
    if (added) { toast("success", added > 1 ? `${added} documents uploaded` : "Document uploaded"); router.refresh(); }
  }

  return (
    <div>
      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); upload([...e.dataTransfer.files]); }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-6 text-center transition-colors ${dragging ? "border-accent-strong bg-accent-subtle" : "border-subtle-1 hover:bg-layer-1-hover"}`}
      >
        <Icon icon={AttachOutline} size="lg" tint="tertiary" />
        <span className="text-13 text-secondary"><span className="font-medium text-primary">{title}</span> or drag files here</span>
        <span className="text-11 text-tertiary">{DOCUMENT_TYPES_LABEL} · up to 100 MB each</span>
        <input type="file" multiple accept={DOCUMENT_ACCEPT} className="hidden" onChange={(e) => { upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </label>
      {progress !== null && <div className="mt-3"><LinearProgress aria-label="Uploading" size="sm" variant="brand" value={progress} showValue /></div>}
    </div>
  );
}
