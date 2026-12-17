import { Field, SimpleForm } from "@/components/AccountForms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { changeEmailAction, changePasswordAction } from "@/lib/user-actions";

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Account settings" subtitle={`${user.name} · ${user.email}`} />
      <div className="grid max-w-4xl gap-10 p-6 md:grid-cols-2">
        <section className="rounded-xl border border-subtle p-5 shadow-raised-100">
          <h2 className="mb-4 text-14 font-semibold">Change email</h2>
          <SimpleForm action={changeEmailAction} submit="Update email" resetOnSuccess={false}>
            <Field name="email" title="New email" type="email" defaultValue={user.email} autoComplete="username" />
            <Field name="current_password" title="Current password" type="password" autoComplete="current-password" />
          </SimpleForm>
        </section>
        <section className="rounded-xl border border-subtle p-5 shadow-raised-100">
          <h2 className="mb-4 text-14 font-semibold">Change password</h2>
          <SimpleForm action={changePasswordAction} submit="Update password">
            <Field name="current_password" title="Current password" type="password" autoComplete="current-password" />
            <Field name="new_password" title="New password (min. 8 characters)" type="password" autoComplete="new-password" />
            <Field name="confirm_password" title="Confirm new password" type="password" autoComplete="new-password" />
          </SimpleForm>
          <p className="mt-2 text-12 text-tertiary">Other devices will be signed out.</p>
        </section>
      </div>
    </>
  );
}
