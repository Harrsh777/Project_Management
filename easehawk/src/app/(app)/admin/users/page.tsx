import { Field, SimpleForm } from "@/components/AccountForms";
import { UserRow } from "@/components/UserRow";
import { PageHeader, input, label } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { listAllUsers } from "@/lib/queries";
import { createUserAction } from "@/lib/user-actions";

export default async function EmployeesPage() {
  const admin = await requireAdmin();
  return (
    <>
      <PageHeader title="Employees" subtitle="Add people, change emails and passwords, or remove access" />
      <div className="max-w-4xl space-y-8 p-6">
        <section className="rounded-xl border border-subtle bg-layer-1 p-5">
          <h2 className="mb-3 text-14 font-semibold">Add employee</h2>
          <SimpleForm action={createUserAction} submit="Add employee" className="grid items-end gap-3 sm:grid-cols-2">
            <Field name="name" title="Name" />
            <Field name="email" title="Email" type="email" autoComplete="off" />
            <Field name="password" title="Password (min. 8 characters)" type="text" autoComplete="off" />
            <div>
              <label className={label} htmlFor="new-role">Role</label>
              <select id="new-role" name="role" className={input}>
                <option value="employee">Employee</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </SimpleForm>
        </section>
        <ul className="space-y-2">
          {(await listAllUsers()).map((u) => <UserRow key={u.id} user={u} isSelf={u.id === admin.id} />)}
        </ul>
      </div>
    </>
  );
}
