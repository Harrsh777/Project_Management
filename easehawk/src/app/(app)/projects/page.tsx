import { Icon } from "@makeplane/propel/components/icon";
import { LinearProgress } from "@makeplane/propel/components/linear-progress";
import { FolderOutline } from "@makeplane/propel/icons";
import Link from "next/link";
import { NewProjectButton } from "@/components/NewProjectButton";
import { EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listProjects, listTasks } from "@/lib/queries";

export default async function ProjectsPage() {
  await requireUser();
  const tasks = await listTasks();
  const projects = await listProjects();
  return (
    <>
      <PageHeader title="Projects" subtitle="Group tasks by project"><NewProjectButton /></PageHeader>
      <div className="p-6">
        {!projects.length && <EmptyState title="No projects yet" hint="Create a project, then add tasks to it from the task dialog or ticket page." />}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const mine = tasks.filter((t) => t.project_id === p.id);
            const done = mine.filter((t) => t.status === "done").length;
            const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="lift rounded-xl border border-subtle bg-surface-1 p-4 shadow-raised-100 hover:border-strong hover:shadow-raised-200">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-accent-subtle"><Icon icon={<FolderOutline />} size="lg" /></span>
                  <div className="min-w-0"><div className="truncate text-14 font-semibold">{p.name}</div><div className="text-12 text-tertiary">{mine.length} {mine.length === 1 ? "task" : "tasks"}</div></div>
                </div>
                {p.description && <p className="mt-3 line-clamp-2 text-13 text-secondary">{p.description}</p>}
                <div className="mt-4 flex items-center gap-3">
                  <div className="flex-1"><LinearProgress aria-label={`${p.name} progress`} size="sm" variant="success" value={pct} /></div>
                  <span className="text-12 text-secondary">{pct}%</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
