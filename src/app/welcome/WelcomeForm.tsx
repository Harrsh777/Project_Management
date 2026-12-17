"use client";

import { useRouter } from "next/navigation";
import { Field, SimpleForm } from "@/components/AccountForms";
import { changePasswordAction } from "@/lib/user-actions";

export function WelcomeForm() {
  const router = useRouter();
  return (
    <SimpleForm action={changePasswordAction} submit="Save and continue" resetOnSuccess={false} onDone={() => router.replace("/tasks")}>
      <Field name="current_password" title="Temporary password" type="password" autoComplete="current-password" />
      <Field name="new_password" title="New password (min. 8 characters)" type="password" autoComplete="new-password" />
      <Field name="confirm_password" title="Confirm new password" type="password" autoComplete="new-password" />
    </SimpleForm>
  );
}
