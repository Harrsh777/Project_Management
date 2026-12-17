"use client";

import { Button } from "@makeplane/propel/components/button";
import {
  Dialog, DialogActions, DialogBody, DialogContent, DialogHeader, DialogHeading, DialogMain, DialogTitle,
} from "@makeplane/propel/components/dialog";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createProjectAction } from "@/lib/actions";
import { toast } from "@/lib/toast";
import { input, label } from "./ui";

export function NewProjectButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function submit() {
    start(async () => {
      const res = await createProjectAction(name, description);
      if (res.error !== undefined) return setError(res.error);
      setOpen(false);
      toast("success", "Project created", name.trim());
      router.push(`/projects/${res.id}`);
    });
  }

  return (
    <>
      <Button variant="primary" size="sm" stretch="auto" label="New project" onClick={() => { setName(""); setDescription(""); setError(""); setOpen(true); }} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="md">
          <DialogMain>
            <DialogHeader><DialogHeading><DialogTitle>New project</DialogTitle></DialogHeading></DialogHeader>
            <DialogBody>
              <form id="new-project" onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
                <div><label htmlFor="project-name" className={label}>Name</label><input id="project-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} className={input} /></div>
                <div><label htmlFor="project-desc" className={label}>Description (optional)</label><textarea id="project-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={input} /></div>
                {error && <p className="text-13 text-danger-primary">{error}</p>}
              </form>
            </DialogBody>
          </DialogMain>
          <DialogActions>
            <Button variant="secondary" size="sm" stretch="auto" label="Cancel" onClick={() => setOpen(false)} />
            <Button type="submit" form="new-project" variant="primary" size="sm" stretch="auto" label="Create project" loading={pending} />
          </DialogActions>
        </DialogContent>
      </Dialog>
    </>
  );
}
