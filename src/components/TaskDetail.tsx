"use client";

import { Button } from "@makeplane/propel/components/button";
import { Icon } from "@makeplane/propel/components/icon";
import { CheckSquareOutline, DeleteOutline } from "@makeplane/propel/icons";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteTaskAction, updateTaskAction, type TaskInput } from "@/lib/actions";
import { toast } from "@/lib/toast";
import type { Project, Task, User } from "@/lib/types";
import { useConfirm } from "./Confirm";
import { AssigneeSelect, DueDate, PrioritySelect, ProjectSelect, StatusSelect } from "./TaskProperties";
import { Avatar, Time } from "./ui";

/** Saves a partial update and reports progress; shared by the title/description and the sidebar. */
function useSave(taskId: number) {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const save = (patch: Partial<TaskInput>) => {
    setState("saving");
    start(async () => {
      const res = await updateTaskAction(taskId, patch);
      if (res.error) { setState("idle"); return toast("error", "Couldn't save", res.error); }
      setState("saved");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), 1800);
    });
  };
  return { state, save };
}

function SaveIndicator({ state }: { state: "idle" | "saving" | "saved" }) {
  return (
    <span className="flex h-5 items-center gap-1 text-12 text-tertiary transition-opacity" style={{ opacity: state === "idle" ? 0 : 1 }}>
      {state === "saved" && <Icon icon={CheckSquareOutline} tint="tertiary" size="sm" />}
      {state === "saving" ? "Saving…" : "Saved"}
    </span>
  );
}

export function TaskMain({ task, canEdit }: { task: Task; canEdit: boolean }) {
  const { state, save } = useSave(task.id);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  return (
    <section className="space-y-3">
      <SaveIndicator state={state} />
      <input
        aria-label="Title" value={title} disabled={!canEdit} onChange={(e) => setTitle(e.target.value)}
        onBlur={() => {
          if (!title.trim()) return setTitle(task.title);
          if (title.trim() !== task.title) save({ title });
        }}
        className="w-full rounded-md bg-transparent px-2 py-1 -mx-2 text-24 font-semibold outline-none transition-colors hover:bg-layer-1-hover focus:bg-layer-1 disabled:hover:bg-transparent"
      />
      <textarea
        aria-label="Description" value={description} disabled={!canEdit} placeholder={canEdit ? "Add a description…" : "No description."}
        onChange={(e) => setDescription(e.target.value)}
        onBlur={() => description !== task.description && save({ description })}
        className="field-sizing-content min-h-24 w-full resize-none rounded-md bg-transparent px-2 py-1 -mx-2 text-14 leading-6 text-secondary outline-none transition-colors placeholder:text-placeholder hover:bg-layer-1-hover focus:bg-layer-1 disabled:hover:bg-transparent"
      />
    </section>
  );
}

export function TaskSidebar({ task, users, projects, canEdit }: { task: Task; users: User[]; projects: Project[]; canEdit: boolean }) {
  const { state, save } = useSave(task.id);
  const router = useRouter();
  const confirm = useConfirm();
  const [deleting, startDelete] = useTransition();

  // Mirror what the server has so the controls respond instantly.
  const [v, setV] = useState({ status: task.status, priority: task.priority, assignee_id: task.assignee_id, project_id: task.project_id, due_date: task.due_date });
  const change = <K extends keyof typeof v>(key: K, value: (typeof v)[K]) => { setV((s) => ({ ...s, [key]: value })); save({ [key]: value }); };

  async function remove() {
    if (!(await confirm({ title: "Delete this task?", message: "The task, its comments and all attachments will be permanently deleted.", confirmLabel: "Delete", danger: true }))) return;
    startDelete(async () => {
      const res = await deleteTaskAction(task.id);
      if (res.error) return toast("error", "Couldn't delete", res.error);
      toast("success", "Task deleted");
      router.push("/tasks");
    });
  }

  const Row = ({ name, children }: { name: string; children: React.ReactNode }) => (
    <div className="flex items-center gap-2 py-1">
      <span className="w-20 shrink-0 text-12 text-tertiary">{name}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-13 font-semibold">Properties</h2>
        <SaveIndicator state={state} />
      </div>
      <div>
        <Row name="Status"><StatusSelect variant="field" disabled={!canEdit} value={v.status} onChange={(x) => change("status", x)} /></Row>
        <Row name="Priority"><PrioritySelect variant="field" disabled={!canEdit} value={v.priority} onChange={(x) => change("priority", x)} /></Row>
        <Row name="Assignee"><AssigneeSelect variant="field" disabled={!canEdit} users={users} value={v.assignee_id} onChange={(x) => change("assignee_id", x)} /></Row>
        <Row name="Project"><ProjectSelect variant="field" disabled={!canEdit} projects={projects} value={v.project_id} onChange={(x) => change("project_id", x)} /></Row>
        <Row name="Due date"><DueDate variant="field" disabled={!canEdit} value={v.due_date} onChange={(x) => change("due_date", x)} /></Row>
      </div>
      <div className="space-y-1.5 border-t border-subtle pt-4 text-12 text-tertiary">
        <div className="flex items-center gap-2">Created by <Avatar name={task.creator_name} size="2xs" /><span className="text-secondary">{task.creator_name}</span></div>
        <div>Created <Time iso={task.created_at} /></div>
        {task.completed_at && <div className="text-success-primary">Completed <Time iso={task.completed_at} /></div>}
      </div>
      {!canEdit && <p className="rounded-md bg-layer-1 p-3 text-12 text-secondary">Only the assignee, the creator or an admin can edit this task. You can still comment and attach files.</p>}
      {canEdit && <Button variant="danger-outline" size="sm" stretch="full" label="Delete task" icon={<Icon icon={DeleteOutline} />} loading={deleting} onClick={remove} />}
    </div>
  );
}
