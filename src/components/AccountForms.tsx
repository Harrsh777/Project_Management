"use client";

import { Button } from "@makeplane/propel/components/button";
import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/lib/actions";
import { input, label } from "./ui";

type Action = (state: FormState, data: FormData) => Promise<FormState>;

/** A small form that shows its own error / "Saved" message and clears itself on success. */
export function SimpleForm({ action, submit, children, className = "space-y-4", resetOnSuccess = true, onDone }: {
  action: Action; submit: string; children: React.ReactNode; className?: string; resetOnSuccess?: boolean; onDone?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) { if (resetOnSuccess) form.current?.reset(); onDone?.(); } }, [state, resetOnSuccess, onDone]);
  return (
    // Submitting via onSubmit (not `action=`) stops React 19 from clearing the fields when the server returns an error.
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(() => formAction(new FormData(e.currentTarget)));
      }}
      className={className}
    >
      {children}
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="sm" stretch="auto" label={submit} loading={pending} />
        {state?.error && <span className="text-13 text-danger-primary">{state.error}</span>}
        {state?.ok && <span className="text-13 text-success-primary">Saved</span>}
      </div>
    </form>
  );
}

export function Field({ name, title, type = "text", defaultValue, autoComplete, required = true }: {
  name: string; title: string; type?: string; defaultValue?: string; autoComplete?: string; required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={name} className={label}>{title}</label>
      <input id={name} name={name} type={type} defaultValue={defaultValue} required={required} autoComplete={autoComplete} className={input} />
    </div>
  );
}
