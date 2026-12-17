import { Board } from "@/components/Board";
import { Filters } from "@/components/Filters";
import { NewTaskButton } from "@/components/TaskDialog";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { today, withPermissions } from "@/lib/permissions";
import { listProjects, listTasks, listUsers } from "@/lib/queries";

type Search = { assignee?: string; project?: string; q?: string; view?: string };

export default async function TasksPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const { assignee, project, q, view } = await searchParams;
  const tasks = await listTasks({ assigneeId: Number(assignee) || undefined, projectId: Number(project) || undefined, q });
  return (
    <>
      <PageHeader title="All tasks" subtitle="Everyone's work, in one place">
        <Filters users={await listUsers()} projects={await listProjects()} />
        <NewTaskButton />
      </PageHeader>
      <Board tasks={withPermissions(user, tasks)} today={today()} view={view === "list" ? "list" : "board"} />
    </>
  );
}
