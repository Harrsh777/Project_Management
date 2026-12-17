import { Board } from "@/components/Board";
import { Filters } from "@/components/Filters";
import { NewTaskButton } from "@/components/TaskDialog";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { today, withPermissions } from "@/lib/permissions";
import { listProjects, listTasks } from "@/lib/queries";

type Search = { project?: string; q?: string; view?: string };

export default async function MyTasksPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const { project, q, view } = await searchParams;
  const tasks = await listTasks({ assigneeId: user.id, projectId: Number(project) || undefined, q });
  return (
    <>
      <PageHeader title="My tasks" subtitle="Tasks assigned to you">
        <Filters projects={await listProjects()} />
        <NewTaskButton defaults={{ assignee_id: user.id }} />
      </PageHeader>
      <Board tasks={withPermissions(user, tasks)} today={today()} view={view === "list" ? "list" : "board"} defaults={{ assignee_id: user.id }} />
    </>
  );
}
