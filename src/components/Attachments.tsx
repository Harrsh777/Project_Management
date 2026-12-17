"use client";

import { Button } from "@makeplane/propel/components/button";
import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { LinearProgress } from "@makeplane/propel/components/linear-progress";
import { AttachOutline, DeleteOutline, MicOutline, StopOutline } from "@makeplane/propel/icons";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteAttachmentAction } from "@/lib/actions";
import { toast } from "@/lib/toast";
import type { Attachment } from "@/lib/types";
import { useConfirm } from "./Confirm";
import { Time } from "./ui";

const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Attachments({ taskId, items, userId, isAdmin }: { taskId: number; items: Attachment[]; userId: number; isAdmin: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null); // recording length; null = not recording
  const recorder = useRef<MediaRecorder | null>(null);
  const [, start] = useTransition();

  useEffect(() => {
    if (seconds === null) return;
    const timer = setInterval(() => setSeconds((s) => (s ?? 0) + 1), 1000);
    return () => clearInterval(timer);
  }, [seconds === null]);

  /** Sends one file straight to S3 using a signed form, reporting progress as it goes. */
  function sendToS3(file: File, form: { url: string; fields: Record<string, string> }, onProgress: (fraction: number) => void) {
    return new Promise<void>((resolve, reject) => {
      const body = new FormData();
      Object.entries(form.fields).forEach(([k, v]) => body.append(k, v));
      body.append("file", file); // must be the last field
      const xhr = new XMLHttpRequest();
      xhr.open("POST", form.url);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onerror = () => reject(new Error("Couldn't reach storage. Check your connection."));
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Storage rejected the file.")));
      xhr.send(body);
    });
  }

  async function upload(files: File[]) {
    if (!files.length) return;
    setProgress(0);
    let attached = 0;
    for (const [i, file] of files.entries()) {
      try {
        const mime = file.type.split(";")[0];
        const signed = await fetch(`/api/tasks/${taskId}/attachments`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, mime, size: file.size }),
        });
        if (!signed.ok) throw new Error((await signed.json().catch(() => ({}))).error ?? "Upload failed.");
        const { url, fields, key } = await signed.json();
        await sendToS3(file, { url, fields }, (f) => setProgress(Math.round(((i + f) / files.length) * 100)));
        const done = await fetch(`/api/tasks/${taskId}/attachments/complete`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, filename: file.name }),
        });
        if (!done.ok) throw new Error((await done.json().catch(() => ({}))).error ?? "Upload failed.");
        attached++;
      } catch (err) {
        toast("error", `Couldn't attach ${file.name}`, err instanceof Error ? err.message : "Upload failed.");
      }
    }
    setProgress(null);
    if (attached) { toast("success", attached > 1 ? `${attached} files attached` : "File attached"); router.refresh(); }
  }

  async function toggleRecording() {
    if (recorder.current) return recorder.current.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        setSeconds(null);
        const type = rec.mimeType.split(";")[0] || "audio/webm";
        const ext = type.includes("mp4") ? "m4a" : type.split("/")[1];
        upload([new File(chunks, `voice-note-${Date.now()}.${ext}`, { type })]);
      };
      rec.start();
      recorder.current = rec;
      setSeconds(0);
    } catch {
      toast("error", "Microphone blocked", "Allow microphone access in your browser to record a voice note.");
    }
  }

  async function remove(a: Attachment) {
    if (!(await confirm({ title: "Remove attachment?", message: a.filename, confirmLabel: "Remove", danger: true }))) return;
    start(async () => { await deleteAttachmentAction(a.id); toast("success", "Attachment removed"); });
  }

  const recording = seconds !== null;

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-14 font-semibold">Attachments <span className="text-12 font-normal text-tertiary">{items.length}</span></h2>
        <div className="flex items-center gap-2">
          {recording && <span className="flex items-center gap-1.5 text-13 text-danger-primary"><span className="rec-dot size-2 rounded-full bg-danger-primary" />{clock(seconds)}</span>}
          <Button
            variant={recording ? "danger" : "secondary"} size="sm" stretch="auto"
            label={recording ? "Stop & attach" : "Record voice note"}
            icon={<Icon icon={recording ? StopOutline : MicOutline} />}
            onClick={toggleRecording}
          />
        </div>
      </div>

      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); upload([...e.dataTransfer.files]); }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-6 text-center transition-colors ${dragging ? "border-accent-strong bg-accent-subtle" : "border-subtle-1 hover:bg-layer-1-hover"}`}
      >
        <Icon icon={AttachOutline} size="lg" tint="tertiary" />
        <span className="text-13 text-secondary"><span className="font-medium text-primary">Click to upload</span> or drag images, videos and audio here</span>
        <span className="text-11 text-tertiary">Up to 100 MB each</span>
        <input type="file" multiple accept="image/*,audio/*,video/*" className="hidden" onChange={(e) => { upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </label>
      {progress !== null && <div className="mt-3"><LinearProgress aria-label="Uploading" size="sm" variant="brand" value={progress} showValue /></div>}

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((a) => (
          <li key={a.id} className={`overflow-hidden rounded-lg border border-subtle bg-layer-1 ${a.mime.startsWith("audio/") ? "sm:col-span-2" : ""}`}>
            {a.mime.startsWith("image/") && <a href={`/api/files/${a.id}`} target="_blank"><img src={`/api/files/${a.id}`} alt={a.filename} loading="lazy" className="h-48 w-full object-cover transition-transform hover:scale-[1.02]" /></a>}
            {a.mime.startsWith("video/") && <video src={`/api/files/${a.id}`} controls preload="metadata" className="h-48 w-full bg-black" />}
            {a.mime.startsWith("audio/") && <audio src={`/api/files/${a.id}`} controls preload="metadata" className="w-full p-2" />}
            <div className="flex items-center gap-2 p-2.5 text-12 text-tertiary">
              <span className="min-w-0 flex-1 truncate" title={a.filename}>{a.filename} · {size(a.size)} · {a.user_name} · <Time iso={a.created_at} /></span>
              {(isAdmin || a.user_id === userId) && <IconButton aria-label="Remove attachment" variant="ghost" size="xs" icon={<Icon icon={DeleteOutline} />} onClick={() => remove(a)} />}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
