import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { LogOutOutline } from "@makeplane/propel/icons";
import Link from "next/link";
import { logoutAction } from "@/lib/actions";
import { listProjects } from "@/lib/queries";
import type { User } from "@/lib/types";
import { SidebarNav } from "./SidebarNav";
import { NewTaskButton } from "./TaskDialog";
import { ThemeToggle } from "./ThemeToggle";
import { Avatar } from "./ui";

export async function Sidebar({ user }: { user: User }) {
  return (
    <aside className="flex w-60 shrink-0 flex-col gap-3 border-r border-subtle bg-surface-1 p-3">
      <div className="flex items-center gap-2 px-2 pt-1">
        <span className="flex size-7 items-center justify-center rounded-md bg-accent-primary text-14 font-bold text-on-color">E</span>
        <span className="text-14 font-semibold">EaseHawk</span>
      </div>
      <NewTaskButton label="New task  ·  C" />
      <SidebarNav isAdmin={user.role === "admin"} projects={await listProjects()} />
      <div className="flex items-center gap-1 border-t border-subtle pt-3">
        <Link href="/settings" title="Account settings" className="flex min-w-0 flex-1 items-center gap-2 rounded-md p-1.5 transition-colors hover:bg-layer-1-hover">
          <Avatar name={user.name} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-13 font-medium">{user.name}</span>
            <span className="block text-11 capitalize text-tertiary">{user.role}</span>
          </span>
        </Link>
        <ThemeToggle />
        <form action={logoutAction}>
          <IconButton type="submit" variant="ghost" size="sm" aria-label="Log out" icon={<Icon icon={<LogOutOutline />} />} />
        </form>
      </div>
    </aside>
  );
}
