import { LinearProgress } from "@makeplane/propel/components/linear-progress";
import Link from "next/link";
import { Avatar } from "@/components/ui";
import { DailyChart, StatCards, hours } from "@/components/Stats";
import { PageHeader } from "@/components/ui";
import { completionsPerDay, userStats } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth";

export default async function AnalyticsPage() {
  await requireAdmin();
  const rows = await userStats();
  const sum = (k: "total" | "todo" | "in_progress" | "done" | "overdue" | "done_7d" | "done_30d") =>
    rows.reduce((n, r) => n + r[k], 0);
  const total = sum("total");
  const done = sum("done");
  const avgs = rows.filter((r) => r.avg_hours !== null);
  const team = {
    total, todo: sum("todo"), in_progress: sum("in_progress"), done,
    overdue: sum("overdue"), done_7d: sum("done_7d"), done_30d: sum("done_30d"),
    completion_rate: total ? Math.round((done / total) * 100) : 0,
    avg_hours: avgs.length ? avgs.reduce((n, r) => n + r.avg_hours!, 0) / avgs.length : null,
  };

  return (
    <>
      <PageHeader title="Analytics" subtitle="Team productivity across all employees" />
      <div className="space-y-6 p-6">
        <StatCards s={team} />
        <DailyChart data={await completionsPerDay(14)} title="Team: tasks completed per day (14 days)" />
        <div className="overflow-x-auto rounded-xl border border-subtle shadow-raised-100">
          <table className="w-full text-left text-13">
            <thead className="bg-layer-1 text-12 text-tertiary">
              <tr>
                {["Employee", "Assigned", "To do", "In progress", "Done", "Completion", "Done 7d", "Done 30d", "Overdue", "Avg. time"].map((h) => (
                  <th key={h} className="px-3 py-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-subtle hover:bg-layer-1-hover">
                  <td className="px-3 py-2 font-medium"><Link href={`/people/${r.id}`} className="flex items-center gap-2 hover:underline"><Avatar name={r.name} size="xs" />{r.name}</Link></td>
                  <td className="px-3 py-2">{r.total}</td>
                  <td className="px-3 py-2">{r.todo}</td>
                  <td className="px-3 py-2">{r.in_progress}</td>
                  <td className="px-3 py-2">{r.done}</td>
                  <td className="px-3 py-2"><div className="flex w-28 items-center gap-2"><div className="flex-1"><LinearProgress aria-label={`${r.name} completion`} size="sm" variant="success" value={r.completion_rate} /></div><span className="text-12">{r.completion_rate}%</span></div></td>
                  <td className="px-3 py-2">{r.done_7d}</td>
                  <td className="px-3 py-2">{r.done_30d}</td>
                  <td className={`px-3 py-2 ${r.overdue ? "text-danger-primary" : ""}`}>{r.overdue}</td>
                  <td className="px-3 py-2">{hours(r.avg_hours)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
