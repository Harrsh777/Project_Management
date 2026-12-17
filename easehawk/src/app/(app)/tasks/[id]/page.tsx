import Link from "next/link";
import { notFound } from "next/navigation";
import { Attachments } from "@/components/Attachments";
import { Comments } from "@/components/Comments";
import { TaskMain, TaskSidebar } from "@/components/TaskDetail";
import { taskKey } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { canModify } from "@/lib/permissions";
import { getTask, listAttachments, listComments, listProjects, listUsers } from "@/lib/queries";

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const task = await getTask(id);
  if (!task) notFound();
  const canEdit = canModify(user, task);

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-subtle bg-surface-1/90 px-6 py-3 text-13 backdrop-blur">
        <Link href="/tasks" className="text-tertiary transition-colors hover:text-primary">All tasks</Link>
        <span className="text-tertiary">/</span>
        {task.project_name && (<><Link href={`/projects/${task.project_id}`} className="text-tertiary transition-colors hover:text-primary">{task.project_name}</Link><span className="text-tertiary">/</span></>)}
        <span className="font-medium">{taskKey(task.id)}</span>
      </header>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-10 p-6">
          <TaskMain task={task} canEdit={canEdit} />
          <Attachments taskId={id} items={await listAttachments(id)} userId={user.id} isAdmin={user.role === "admin"} />
          <Comments taskId={id} items={await listComments(id)} />
        </div>
        <aside className="border-t border-subtle p-6 lg:border-l lg:border-t-0">
          <TaskSidebar task={task} users={await listUsers()} projects={await listProjects()} canEdit={canEdit} />
        </aside>
      </div>
    </>
  );
}
