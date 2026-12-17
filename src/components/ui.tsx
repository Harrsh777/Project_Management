import { Avatar as PropelAvatar } from "@makeplane/propel/components/avatar";

export const input =
  "w-full rounded-md border border-subtle bg-surface-1 px-3 py-2 text-13 text-primary transition-colors placeholder:text-placeholder hover:border-strong focus:border-accent-strong focus:outline-none";
export const label = "mb-1 block text-12 font-medium text-secondary";

type AvatarSize = "2xs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

/** Initial-in-a-circle avatar; Propel picks a stable color from the name. */
export function Avatar({ name, size = "sm" }: { name: string; size?: AvatarSize }) {
  return <PropelAvatar size={size} fallback={name[0]?.toUpperCase()} alt={name} tooltip={name} />;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-subtle bg-surface-1/90 px-6 py-3 backdrop-blur">
      <div className="min-w-0">
        <h1 className="truncate text-16 font-semibold">{title}</h1>
        {subtitle && <p className="truncate text-12 text-tertiary">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}

export function EmptyState({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-subtle-1 px-6 py-12 text-center">
      <div className="text-14 font-medium">{title}</div>
      {hint && <div className="max-w-sm text-13 text-tertiary">{hint}</div>}
      {children}
    </div>
  );
}

const formatDate = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const formatDay = (day: string) => new Date(day + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });

// Server and browser format dates slightly differently (locale, time zone, ICU version), so these tell React
// not to complain when the browser re-renders them in the viewer's own format.
export const Time = ({ iso }: { iso: string }) => (
  <time dateTime={iso} suppressHydrationWarning>{formatDate(iso)}</time>
);
/** A calendar day ("2026-12-31") shown as "31 Dec". */
export const Day = ({ day }: { day: string }) => <time dateTime={day} suppressHydrationWarning>{formatDay(day)}</time>;

const RTF = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
export function timeAgo(iso: string) {
  const sec = (new Date(iso).getTime() - Date.now()) / 1000;
  for (const [unit, size] of [["day", 86400], ["hour", 3600], ["minute", 60]] as const)
    if (Math.abs(sec) >= size) return RTF.format(Math.round(sec / size), unit);
  return "just now";
}

export const taskKey = (id: number) => `EH-${id}`;
