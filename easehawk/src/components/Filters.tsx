"use client";

import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { BoardOutline, ListOutline, SearchOutline } from "@makeplane/propel/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Project, User } from "@/lib/types";
import { Avatar } from "./ui";
import { Picker } from "./TaskProperties";

/** Search, assignee / project filters and board/list switch — all kept in the URL so views are shareable. */
export function Filters({ users, projects }: { users?: User[]; projects?: Project[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [q, setQ] = useState(urlQuery);
  const view = params.get("view") === "list" ? "list" : "board";

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    router.replace(`${pathname}?${next}`, { scroll: false });
  }

  // Search as you type, after a short pause.
  useEffect(() => {
    if (q === urlQuery) return;
    const timer = setTimeout(() => set("q", q.trim()), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-1.5 rounded-full border border-subtle px-3 py-1 text-secondary transition-colors focus-within:border-accent-strong hover:bg-layer-1-hover">
        <Icon icon={SearchOutline} />
        <input
          type="search" aria-label="Search tasks" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)}
          className="w-36 bg-transparent text-13 text-primary outline-none placeholder:text-placeholder"
        />
      </label>
      {users && (
        <Picker label="Assignee" variant="pill" value={params.get("assignee") ?? "all"} onChange={(v) => set("assignee", v === "all" ? "" : v)}
          items={[{ value: "all", label: "Everyone" }, ...users.map((u) => ({ value: String(u.id), label: u.name, icon: <Avatar name={u.name} size="2xs" /> }))]} />
      )}
      {projects && (
        <Picker label="Project" variant="pill" value={params.get("project") ?? "all"} onChange={(v) => set("project", v === "all" ? "" : v)}
          items={[{ value: "all", label: "All projects" }, ...projects.map((p) => ({ value: String(p.id), label: p.name }))]} />
      )}
      <div className="flex gap-0.5 rounded-md border border-subtle p-0.5">
        <IconButton aria-label="Board view" variant={view === "board" ? "secondary" : "ghost"} size="sm" icon={<Icon icon={BoardOutline} />} onClick={() => set("view", "")} />
        <IconButton aria-label="List view" variant={view === "list" ? "secondary" : "ghost"} size="sm" icon={<Icon icon={ListOutline} />} onClick={() => set("view", "list")} />
      </div>
    </div>
  );
}
