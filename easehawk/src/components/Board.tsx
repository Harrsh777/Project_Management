"use client";

import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { AddOutline, CalendarOutline, FolderOutline } from "@makeplane/propel/icons";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { updateTaskAction } from "@/lib/actions";
import { toast } from "@/lib/toast";
import { STATUSES, STATUS_LABEL, type Status, type Task } from "@/lib/types";
import { PriorityIcon, StatusIcon } from "./icons";
import { useNewTask } from "./TaskDialog";
import { Avatar, Day, EmptyState, taskKey } from "./ui";

export type BoardTask = Task & { canEdit: boolean };
type Defaults = { assignee_id?: number | null; project_id?: number | null };

const isOverdue = (t: Task, today: string) => t.status !== "done" && !!t.due_date && t.due_date < today;

function Card({ t, today }: { t: BoardTask; today: string }) {
  return (
    <Link
      href={`/tasks/${t.id}`}
      draggable={t.canEdit}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(t.id))}
      className="lift block rounded-lg border border-subtle bg-surface-1 p-3 shadow-raised-100 hover:border-strong hover:shadow-raised-200 active:cursor-grabbing"
    >
      <div className="flex items-center justify-between text-11 text-tertiary">
        <span className="font-medium">{taskKey(t.id)}</span>
        {t.assignee_name && <Avatar name={t.assignee_name} size="xs" />}
      </div>
      <div className="mt-1 line-clamp-2 text-13 font-medium">{t.title}</div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-11 text-secondary">
        <span className="flex items-center gap-1 rounded-full border border-subtle px-2 py-0.5 capitalize"><PriorityIcon priority={t.priority} />{t.priority}</span>
        {t.due_date && (
          <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 ${isOverdue(t, today) ? "border-danger-subtle bg-danger-subtle text-danger-primary" : "border-subtle"}`}>
            <Icon icon={CalendarOutline} size="xs" /><Day day={t.due_date} />
          </span>
        )}
        {t.project_name && <span className="flex max-w-full items-center gap-1 truncate rounded-full border border-subtle px-2 py-0.5"><Icon icon={FolderOutline} size="xs" />{t.project_name}</span>}
      </div>
    </Link>
  );
}

function Row({ t, today }: { t: BoardTask; today: string }) {
  return (
    <Link href={`/tasks/${t.id}`} className="flex items-center gap-3 border-b border-subtle px-4 py-2.5 text-13 transition-colors last:border-0 hover:bg-layer-1-hover">
      <PriorityIcon priority={t.priority} />
      <span className="w-14 shrink-0 text-12 text-tertiary">{taskKey(t.id)}</span>
      <StatusIcon status={t.status} />
      <span className="min-w-0 flex-1 truncate font-medium">{t.title}</span>
      {t.project_name && <span className="hidden max-w-40 truncate rounded-full border border-subtle px-2 py-0.5 text-11 text-secondary md:block">{t.project_name}</span>}
      {t.due_date && <span className={`w-16 text-right text-12 ${isOverdue(t, today) ? "text-danger-primary" : "text-tertiary"}`}><Day day={t.due_date} /></span>}
      <span className="w-6">{t.assignee_name && <Avatar name={t.assignee_name} size="xs" />}</span>
    </Link>
  );
}

export function Board({ tasks, today, view = "board", defaults }: { tasks: BoardTask[]; today: string; view?: "board" | "list"; defaults?: Defaults }) {
  const [shown, move] = useOptimistic(tasks, (cur, m: { id: number; status: Status }) =>
    cur.map((t) => (t.id === m.id ? { ...t, status: m.status } : t)),
  );
  const [, startTransition] = useTransition();
  const [over, setOver] = useState<Status | null>(null);
  const newTask = useNewTask();

  function drop(status: Status, e: React.DragEvent) {
    e.preventDefault();
    setOver(null);
    const id = Number(e.dataTransfer.getData("text/plain"));
    const task = shown.find((t) => t.id === id);
    if (!task || task.status === status) return;
    startTransition(async () => {
      move({ id, status });
      const res = await updateTaskAction(id, { status });
      if (res.error) toast("error", "Couldn't move task", res.error);
    });
  }

  if (!tasks.length)
    return (
      <div className="p-6">
        <EmptyState title="No tasks here yet" hint="Press C or use the button to create one.">
          <button onClick={() => newTask(defaults)} className="mt-2 rounded-md bg-accent-primary px-3 py-1.5 text-13 font-medium text-on-color hover:bg-accent-primary-hover">New task</button>
        </EmptyState>
      </div>
    );

  if (view === "list")
    return (
      <div className="space-y-6 p-6">
        {STATUSES.map((status) => {
          const rows = shown.filter((t) => t.status === status);
          if (!rows.length) return null;
          return (
            <section key={status} className="overflow-hidden rounded-lg border border-subtle">
              <h2 className="flex items-center gap-2 bg-layer-1 px-4 py-2 text-13 font-medium">
                <StatusIcon status={status} />{STATUS_LABEL[status]}<span className="text-tertiary">{rows.length}</span>
              </h2>
              {rows.map((t) => <Row key={t.id} t={t} today={today} />)}
            </section>
          );
        })}
      </div>
    );

  return (
    <div className="grid gap-4 p-6 md:grid-cols-3">
      {STATUSES.map((status) => {
        const column = shown.filter((t) => t.status === status);
        return (
          <section
            key={status}
            onDragOver={(e) => { e.preventDefault(); setOver(status); }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
            onDrop={(e) => drop(status, e)}
            className={`min-h-56 rounded-xl p-2 transition-colors ${over === status ? "bg-accent-subtle outline-2 -outline-offset-2 outline-accent-strong" : "bg-layer-1"}`}
          >
            <h2 className="mb-1 flex items-center gap-2 px-2 py-1.5 text-13 font-medium">
              <StatusIcon status={status} />
              {STATUS_LABEL[status]}
              <span className="text-tertiary">{column.length}</span>
              <span className="ml-auto">
                <IconButton aria-label={`Add task to ${STATUS_LABEL[status]}`} variant="ghost" size="xs" icon={<Icon icon={AddOutline} />} onClick={() => newTask({ ...defaults, status })} />
              </span>
            </h2>
            <div className="flex flex-col gap-2">
              {column.map((t) => <Card key={t.id} t={t} today={today} />)}
              {!column.length && <div className="rounded-lg border border-dashed border-subtle-1 py-8 text-center text-12 text-tertiary">Drop tasks here</div>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
