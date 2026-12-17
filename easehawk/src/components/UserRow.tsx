"use client";

import { Button } from "@makeplane/propel/components/button";
import { useState, useTransition } from "react";
import { resetPasswordAction, setUserActiveAction, updateUserAction } from "@/lib/user-actions";
import type { ManagedUser } from "@/lib/types";
import { Field, SimpleForm } from "./AccountForms";
import { useConfirm } from "./Confirm";
import { Avatar, input, label } from "./ui";

export function UserRow({ user, isSelf }: { user: ManagedUser; isSelf: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const confirm = useConfirm();
  const active = !!user.active;

  return (
    <li className={`rounded-xl border border-subtle shadow-raised-100 ${active ? "" : "opacity-60"}`}>
      <div className="flex items-center gap-3 p-3">
        <Avatar name={user.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-13 font-medium">
            {user.name} {isSelf && <span className="text-tertiary">(you)</span>}
            {user.role === "admin" && <span className="ml-2 rounded bg-layer-2 px-1.5 py-0.5 text-11">Admin</span>}
            {!active && <span className="ml-2 rounded bg-danger-subtle px-1.5 py-0.5 text-11 text-danger-primary">Removed</span>}
          </div>
          <div className="truncate text-12 text-tertiary">{user.email}</div>
        </div>
        {active && <Button variant="secondary" size="sm" stretch="auto" label={open ? "Close" : "Edit"} onClick={() => setOpen(!open)} />}
        {!isSelf && (
          <Button
            variant={active ? "danger-outline" : "secondary"} size="sm" stretch="auto" loading={pending}
            label={active ? "Remove" : "Restore"}
            onClick={async () => {
              const ok = await confirm(active
                ? { title: `Remove ${user.name}?`, message: "They can no longer sign in and their open tasks become unassigned. Their history is kept.", confirmLabel: "Remove", danger: true }
                : { title: `Restore ${user.name}?`, message: "They'll be able to sign in again. Set a new password afterwards.", confirmLabel: "Restore" });
              if (ok) start(() => setUserActiveAction(user.id, !active));
            }}
          />
        )}
      </div>
      {open && active && (
        <div className="grid gap-8 border-t border-subtle bg-layer-1 p-4 md:grid-cols-2">
          <SimpleForm action={updateUserAction.bind(null, user.id)} submit="Save details" resetOnSuccess={false}>
            <Field name="name" title="Name" defaultValue={user.name} />
            <Field name="email" title="Email" type="email" defaultValue={user.email} />
            <div>
              <label className={label} htmlFor={`role-${user.id}`}>Role</label>
              <select id={`role-${user.id}`} name="role" defaultValue={user.role} className={input}>
                <option value="employee">Employee</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </SimpleForm>
          <SimpleForm action={resetPasswordAction.bind(null, user.id)} submit="Set new password">
            <Field name="password" title="New password (min. 8 characters)" type="text" autoComplete="off" />
            <p className="text-12 text-tertiary">They'll be signed out everywhere and must use the new password.</p>
          </SimpleForm>
        </div>
      )}
    </li>
  );
}
