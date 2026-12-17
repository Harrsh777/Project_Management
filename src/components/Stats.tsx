import { Icon } from "@makeplane/propel/components/icon";
import { AlertCircleOutline, CheckDoneOutline, ClockOutline, WorkItemsOutline } from "@makeplane/propel/icons";
import type { UserStats } from "@/lib/analytics";

type IconSource = React.ReactNode;

export function StatCard({ label, value, hint, icon, tone = "" }: { label: string; value: string | number; hint?: string; icon: IconSource; tone?: string }) {
  return (
    <div className="lift rounded-xl border border-subtle bg-surface-1 p-4 shadow-raised-100">
      <div className="flex items-center justify-between text-12 text-tertiary">{label}<span className={tone}><Icon icon={icon} /></span></div>
      <div className="mt-2 text-28 font-semibold leading-none">{value}</div>
      {hint && <div className="mt-1.5 text-12 text-tertiary">{hint}</div>}
    </div>
  );
}

export const hours = (h: number | null) => (h === null ? "—" : h < 48 ? `${h.toFixed(1)} h` : `${(h / 24).toFixed(1)} d`);

export function StatCards({ s }: { s: Omit<UserStats, "id" | "name"> }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatCard icon={<WorkItemsOutline />} label="Assigned" value={s.total} hint={`${s.todo} to do · ${s.in_progress} in progress`} />
      <StatCard icon={<CheckDoneOutline />} tone="text-success-primary" label="Completed" value={s.done} hint={`${s.completion_rate}% completion rate`} />
      <StatCard icon={<ClockOutline />} label="Done in 7 / 30 days" value={`${s.done_7d} / ${s.done_30d}`} hint={`Avg. time to complete ${hours(s.avg_hours)}`} />
      <StatCard icon={<AlertCircleOutline />} tone={s.overdue ? "text-danger-primary" : ""} label="Overdue" value={s.overdue} hint={s.overdue ? "Needs attention" : "All on track"} />
    </div>
  );
}

export function DailyChart({ data, title }: { data: { day: string; n: number }[]; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <div className="rounded-xl border border-subtle bg-surface-1 p-4 shadow-raised-100">
      <div className="mb-4 text-13 font-medium">{title}</div>
      <div className="flex h-36 items-end gap-1.5">
        {data.map((d, i) => (
          <div key={d.day} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.day}: ${d.n} done`}>
            <span className="text-11 text-tertiary opacity-0 transition-opacity group-hover:opacity-100">{d.n}</span>
            <div
              className="grow-up w-full rounded-t-md bg-accent-primary opacity-80 transition-opacity group-hover:opacity-100"
              style={{ height: `${(d.n / max) * 100}%`, minHeight: d.n ? 4 : 2, animationDelay: `${i * 30}ms`, opacity: d.n ? undefined : 0.25 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-11 text-tertiary"><span>{data[0].day.slice(5)}</span><span>{data.at(-1)!.day.slice(5)}</span></div>
    </div>
  );
}
