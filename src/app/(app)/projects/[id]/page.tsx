import { notFound } from "next/navigation";
import { Board } from "@/components/Board";
import { Filters } from "@/components/Filters";
import { NewTaskButton } from "@/components/TaskDialog";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { today, withPermissions } from "@/lib/permissions";
import { getProject, listTasks, listUsers } from "@/lib/queries";

type Search = { assignee?: string; q?: string; view?: string };

export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const project = await getProject(id);
  if (!project) notFound();
  const { assignee, q, view } = await searchParams;
  const tasks = await listTasks({ projectId: id, assigneeId: Number(assignee) || undefined, q });
  return (
    <>
      <PageHeader title={project.name} subtitle={project.description}>
        <Filters users={await listUsers()} />
        <NewTaskButton defaults={{ project_id: id }} />
      </PageHeader>
      <Board tasks={withPermissions(user, tasks)} today={today()} view={view === "list" ? "list" : "board"} defaults={{ project_id: id }} />
    </>
  );
}
