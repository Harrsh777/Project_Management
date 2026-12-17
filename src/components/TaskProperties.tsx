"use client";

import { Icon } from "@makeplane/propel/components/icon";
import { Select, SelectContent, SelectItem, SelectList, SelectTrigger } from "@makeplane/propel/components/select";
import { CalendarOutline, FolderOutline } from "@makeplane/propel/icons";
import { PRIORITIES, STATUSES, STATUS_LABEL, type Priority, type Project, type Status, type User } from "@/lib/types";
import { PriorityIcon, StatusIcon } from "./icons";
import { Avatar } from "./ui";

type Item = { value: string; label: string; icon?: React.ReactNode };
type Variant = "pill" | "field";

/** One dropdown, styled as a Plane "pill" (new-task dialog) or a field (ticket sidebar). */
export function Picker({ label, value, items, onChange, icon, variant, disabled, placeholder }: {
  label: string; value: string; items: Item[]; onChange: (v: string) => void;
  icon?: React.ReactNode; variant: Variant; disabled?: boolean; placeholder?: string;
}) {
  const trigger =
    variant === "pill"
      ? <SelectTrigger aria-label={label} variant="pill" size="md" icon={icon} placeholder={placeholder} />
      : <SelectTrigger aria-label={label} variant="ghost" size="md" width="fit" icon={icon} placeholder={placeholder} />;
  return (
    <Select<string> items={items} value={value} disabled={disabled} onValueChange={(v) => v !== null && onChange(v)}>
      {trigger}
      <SelectContent side="bottom" align="start">
        <SelectList>
          {items.map((i) => <SelectItem key={i.value} value={i.value} size="md" label={i.label} icon={i.icon} />)}
        </SelectList>
      </SelectContent>
    </Select>
  );
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function StatusSelect({ value, onChange, variant = "pill", disabled }: { value: Status; onChange: (v: Status) => void; variant?: Variant; disabled?: boolean }) {
  return <Picker label="Status" variant={variant} disabled={disabled} value={value} onChange={(v) => onChange(v as Status)} icon={<StatusIcon status={value} />}
    items={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], icon: <StatusIcon status={s} /> }))} />;
}

export function PrioritySelect({ value, onChange, variant = "pill", disabled }: { value: Priority; onChange: (v: Priority) => void; variant?: Variant; disabled?: boolean }) {
  return <Picker label="Priority" variant={variant} disabled={disabled} value={value} onChange={(v) => onChange(v as Priority)} icon={<PriorityIcon priority={value} />}
    items={PRIORITIES.map((p) => ({ value: p, label: cap(p), icon: <PriorityIcon priority={p} /> }))} />;
}

export function AssigneeSelect({ users, value, onChange, variant = "pill", disabled }: { users: User[]; value: number | null; onChange: (v: number | null) => void; variant?: Variant; disabled?: boolean }) {
  const current = users.find((u) => u.id === value);
  return <Picker label="Assignee" variant={variant} disabled={disabled} value={value ? String(value) : "none"} onChange={(v) => onChange(v === "none" ? null : Number(v))}
    icon={current ? <Avatar name={current.name} size="2xs" /> : undefined}
    items={[{ value: "none", label: "Unassigned" }, ...users.map((u) => ({ value: String(u.id), label: u.name, icon: <Avatar name={u.name} size="2xs" /> }))]} />;
}

export function ProjectSelect({ projects, value, onChange, variant = "pill", disabled }: { projects: Project[]; value: number | null; onChange: (v: number | null) => void; variant?: Variant; disabled?: boolean }) {
  return <Picker label="Project" variant={variant} disabled={disabled} value={value ? String(value) : "none"} onChange={(v) => onChange(v === "none" ? null : Number(v))}
    icon={<Icon icon={FolderOutline} />}
    items={[{ value: "none", label: "No project" }, ...projects.map((p) => ({ value: String(p.id), label: p.name }))]} />;
}

export function DueDate({ value, onChange, disabled, variant = "pill" }: { value: string | null; onChange: (v: string | null) => void; disabled?: boolean; variant?: Variant }) {
  return (
    <label className={`flex items-center gap-1.5 text-13 text-secondary ${variant === "pill" ? "rounded-full border border-subtle px-3 py-1 hover:bg-layer-1-hover" : "rounded-md px-2 py-1 hover:bg-layer-1-hover"}`}>
      <Icon icon={CalendarOutline} />
      <input
        type="date" aria-label="Due date" disabled={disabled} value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="bg-transparent text-13 text-primary outline-none disabled:opacity-60"
      />
    </label>
  );
}
