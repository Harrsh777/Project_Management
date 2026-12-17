import { notFound } from "next/navigation";
import { Board } from "@/components/Board";
import { DailyChart, StatCards } from "@/components/Stats";
import { Filters } from "@/components/Filters";
import { NewTaskButton } from "@/components/TaskDialog";
import { PageHeader } from "@/components/ui";
import { completionsPerDay, userStats } from "@/lib/analytics";
import { requireUser } from "@/lib/auth";
import { today, withPermissions } from "@/lib/permissions";
import { getUserById, listTasks } from "@/lib/queries";

export default async function PersonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; view?: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const { q, view } = await searchParams;
  const person = await getUserById(id);
  if (!person) notFound();
  // Productivity analytics are for admins only.
  const stats = user.role === "admin" ? (await userStats(id))[0] : undefined;
  return (
    <>
      <PageHeader title={person.name} subtitle={person.email}>
        <Filters />
        <NewTaskButton label="Assign a task" defaults={{ assignee_id: id }} />
      </PageHeader>
      {stats && (
        <div className="grid gap-4 px-6 pt-6 lg:grid-cols-[2fr_1fr]">
          <StatCards s={stats} />
          <DailyChart data={await completionsPerDay(14, id)} title="Completed per day (14 days)" />
        </div>
      )}
      <Board tasks={withPermissions(user, await listTasks({ assigneeId: id, q }))} today={today()} view={view === "list" ? "list" : "board"} defaults={{ assignee_id: id }} />
    </>
  );
}
