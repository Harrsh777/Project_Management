"use client";

import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { DeleteOutline, DownloadOutline, FileOutline } from "@makeplane/propel/icons";
import { useTransition } from "react";
import { deleteDocumentAction } from "@/lib/actions";
import { toast } from "@/lib/toast";
import type { Doc } from "@/lib/types";
import { useConfirm } from "./Confirm";
import { EmptyState, Time } from "./ui";

const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

export function DocumentList({ items, userId, isAdmin, empty }: { items: Doc[]; userId: number; isAdmin: boolean; empty: string }) {
  const confirm = useConfirm();
  const [, start] = useTransition();

  async function remove(d: Doc) {
    if (!(await confirm({ title: "Delete document?", message: d.filename, confirmLabel: "Delete", danger: true }))) return;
    start(async () => { await deleteDocumentAction(d.id); toast("success", "Document deleted"); });
  }

  if (!items.length) return <EmptyState title={empty} />;
  return (
    <ul className="divide-y divide-subtle overflow-hidden rounded-lg border border-subtle bg-layer-1">
      {items.map((d) => (
        <li key={d.id} className="flex items-center gap-3 px-3 py-2.5">
          <Icon icon={FileOutline} tint="tertiary" />
          <a href={`/api/documents/${d.id}`} target="_blank" className="min-w-0 flex-1 hover:underline">
            <div className="truncate text-13 font-medium" title={d.filename}>{d.filename}</div>
            <div className="truncate text-12 text-tertiary">{size(d.size)} · {d.user_name} · <Time iso={d.created_at} /></div>
          </a>
          <a href={`/api/documents/${d.id}`} target="_blank" aria-label="Open"><Icon icon={DownloadOutline} tint="tertiary" /></a>
          {(d.user_id === userId || (isAdmin && d.is_public)) && (
            <IconButton aria-label="Delete document" variant="ghost" size="xs" icon={<Icon icon={DeleteOutline} />} onClick={() => remove(d)} />
          )}
        </li>
      ))}
    </ul>
  );
}
