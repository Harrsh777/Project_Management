"use client";

import { Button } from "@makeplane/propel/components/button";
import {
  Dialog, DialogActions, DialogBody, DialogContent, DialogHeader, DialogHeading, DialogMain, DialogTitle,
} from "@makeplane/propel/components/dialog";
import { createContext, useContext, useEffect, useState, useTransition } from "react";
import { createTaskAction } from "@/lib/actions";
import { toast } from "@/lib/toast";
import type { Priority, Project, Status, User } from "@/lib/types";
import { AssigneeSelect, DueDate, PrioritySelect, ProjectSelect, StatusSelect } from "./TaskProperties";

type Defaults = { status?: Status; assignee_id?: number | null; project_id?: number | null };
const Ctx = createContext<(defaults?: Defaults) => void>(() => {});
export const useNewTask = () => useContext(Ctx);

type Form = { title: string; description: string; status: Status; priority: Priority; assignee_id: number | null; project_id: number | null; due_date: string | null };
const blank = (d: Defaults = {}): Form => ({ title: "", description: "", status: d.status ?? "todo", priority: "medium", assignee_id: d.assignee_id ?? null, project_id: d.project_id ?? null, due_date: null });

export function NewTaskProvider({ users, projects, children }: { users: User[]; projects: Project[]; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(blank());
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const show = (defaults?: Defaults) => { setForm(blank(defaults)); setError(""); setOpen(true); };

  // Press "c" anywhere (outside inputs) to create a task.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "c" && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        show();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  function submit() {
    if (!form.title.trim()) return setError("Give the task a title.");
    start(async () => {
      const res = await createTaskAction(form);
      if (res.error !== undefined) return setError(res.error);
      setOpen(false);
      toast("success", "Task created", form.title.trim(), { label: "View task", href: `/tasks/${res.id}` });
    });
  }

  return (
    <Ctx value={show}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg">
          <DialogMain>
            <DialogHeader><DialogHeading><DialogTitle>New task</DialogTitle></DialogHeading></DialogHeader>
            <DialogBody>
              <form id="new-task" onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-3">
                <input
                  autoFocus aria-label="Title" placeholder="Task title" value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className="w-full bg-transparent text-18 font-medium outline-none placeholder:text-placeholder"
                />
                <textarea
                  aria-label="Description" placeholder="Add a description…" rows={4} value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && submit()}
                  className="w-full resize-none bg-transparent text-13 outline-none placeholder:text-placeholder"
                />
                <div className="flex flex-wrap gap-2">
                  <StatusSelect value={form.status} onChange={(v) => set("status", v)} />
                  <PrioritySelect value={form.priority} onChange={(v) => set("priority", v)} />
                  <AssigneeSelect users={users} value={form.assignee_id} onChange={(v) => set("assignee_id", v)} />
                  <ProjectSelect projects={projects} value={form.project_id} onChange={(v) => set("project_id", v)} />
                  <DueDate value={form.due_date} onChange={(v) => set("due_date", v)} />
                </div>
                {error && <p className="text-13 text-danger-primary">{error}</p>}
                <p className="text-11 text-tertiary">Attach images, voice notes and videos once the task is created.</p>
              </form>
            </DialogBody>
          </DialogMain>
          <DialogActions>
            <Button variant="secondary" size="sm" stretch="auto" label="Cancel" onClick={() => setOpen(false)} />
            <Button type="submit" form="new-task" variant="primary" size="sm" stretch="auto" label="Create task" loading={pending} />
          </DialogActions>
        </DialogContent>
      </Dialog>
    </Ctx>
  );
}

/** A button anywhere in the app that opens the dialog with optional defaults. */
export function NewTaskButton({ defaults, label = "New task", variant = "primary" }: { defaults?: Defaults; label?: string; variant?: "primary" | "secondary" | "ghost" }) {
  const open = useNewTask();
  return <Button variant={variant} size="sm" stretch="auto" label={label} onClick={() => open(defaults)} />;
}
