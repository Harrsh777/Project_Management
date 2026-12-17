"use client";

import { Icon } from "@makeplane/propel/components/icon";
import {
  AnalyticsOutline, BoardOutline, FileOutline, FolderOutline, GroupOutline, InboxOutline, ProjectsOutline, UserCogOutline, WorkItemsOutline,
} from "@makeplane/propel/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/types";

function Item({ href, icon, children, badge }: { href: string; icon: React.ComponentProps<typeof Icon>["icon"]; children: React.ReactNode; badge?: number }) {
  const active = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      className={`group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-13 font-medium transition-colors hover:bg-layer-1-hover ${
        active ? "bg-layer-1-selected text-primary" : "text-secondary"
      }`}
    >
      <Icon icon={icon} tint={active ? "inherit" : "tertiary"} />
      <span className="flex-1 truncate">{children}</span>
      {!!badge && (
        <span className="rounded-full bg-accent-primary px-1.5 text-11 font-semibold text-on-color">{badge > 99 ? "99+" : badge}</span>
      )}
    </Link>
  );
}

const Heading = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-1 mt-5 px-2.5 text-11 font-semibold uppercase tracking-wide text-tertiary">{children}</div>
);

export function SidebarNav({ isAdmin, projects }: { isAdmin: boolean; projects: Project[] }) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  // Unread count: refreshed on every navigation and every 20 seconds.
  useEffect(() => {
    let live = true;
    const load = () =>
      fetch("/api/notifications/count").then((r) => r.json()).then((d) => live && setUnread(d.count)).catch(() => {});
    load();
    const timer = setInterval(load, 20_000);
    return () => { live = false; clearInterval(timer); };
  }, [pathname]);

  return (
    <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
      <Item href="/my-tasks" icon={WorkItemsOutline}>My tasks</Item>
      <Item href="/tasks" icon={BoardOutline}>All tasks</Item>
      <Item href="/notifications" icon={InboxOutline} badge={unread}>Notifications</Item>

      <Heading>Workspace</Heading>
      <Item href="/projects" icon={ProjectsOutline}>Projects</Item>
      <Item href="/people" icon={GroupOutline}>People</Item>
      <Item href="/documents" icon={FileOutline}>Documents</Item>

      {projects.length > 0 && (
        <>
          <Heading>Your projects</Heading>
          {projects.slice(0, 8).map((p) => (
            <Item key={p.id} href={`/projects/${p.id}`} icon={FolderOutline}>{p.name}</Item>
          ))}
        </>
      )}

      {isAdmin && (
        <>
          <Heading>Admin</Heading>
          <Item href="/analytics" icon={AnalyticsOutline}>Analytics</Item>
          <Item href="/admin/users" icon={UserCogOutline}>Employees</Item>
        </>
      )}
    </nav>
  );
}
