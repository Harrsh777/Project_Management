import { CircularProgress } from "@makeplane/propel/components/circular-progress";
import Link from "next/link";
import { StatusIcon } from "@/components/icons";
import { Avatar, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listTasks, listUsers } from "@/lib/queries";
import { STATUSES, STATUS_LABEL } from "@/lib/types";

export default async function PeoplePage() {
  await requireUser();
  const tasks = await listTasks();
  return (
    <>
      <PageHeader title="People" subtitle="See what everyone is working on" />
      <div className="grid gap-4 p-6 sm:grid-cols-2 xl:grid-cols-3">
        {(await listUsers()).map((u) => {
          const mine = tasks.filter((t) => t.assignee_id === u.id);
          const done = mine.filter((t) => t.status === "done").length;
          const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
          return (
            <Link key={u.id} href={`/people/${u.id}`} className="lift flex items-center gap-4 rounded-xl border border-subtle bg-surface-1 p-4 shadow-raised-100 hover:border-strong hover:shadow-raised-200">
              <Avatar name={u.name} size="xl" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-14 font-semibold">{u.name}{u.role === "admin" && <span className="ml-2 rounded bg-layer-2 px-1.5 py-0.5 text-11 font-normal text-secondary">Admin</span>}</div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-12 text-secondary">
                  {STATUSES.map((s) => (
                    <span key={s} className="flex items-center gap-1" title={STATUS_LABEL[s]}><StatusIcon status={s} size="sm" />{mine.filter((t) => t.status === s).length}</span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1" title={`${pct}% complete`}>
                <CircularProgress aria-label={`${u.name} completion`} size="md" variant="success" value={pct} />
                <span className="text-11 text-tertiary">{pct}%</span>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
