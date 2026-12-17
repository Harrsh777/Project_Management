import { Icon } from "@makeplane/propel/components/icon";
import { InboxOutline } from "@makeplane/propel/icons";
import Link from "next/link";
import { MarkAllRead } from "@/components/MarkAllRead";
import { EmptyState, PageHeader, Time } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listNotifications } from "@/lib/queries";

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await listNotifications(user.id);
  return (
    <>
      <PageHeader title="Notifications" subtitle="Task assignments and comments">
        {items.some((n) => !n.read) && <MarkAllRead />}
      </PageHeader>
      <div className="max-w-2xl p-6">
        {!items.length && <EmptyState title="You're all caught up" hint="You'll see a notification here when someone assigns you a task or comments on yours." />}
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n.id}>
              <Link href={`/notifications/${n.id}`} prefetch={false} className={`flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-layer-1-hover ${n.read ? "border-subtle" : "border-accent-subtle bg-accent-subtle"}`}>
                <Icon icon={<InboxOutline />} tint={n.read ? "tertiary" : "inherit"} />
                <div className="min-w-0 flex-1">
                  <div className={`text-13 ${n.read ? "text-secondary" : "font-medium"}`}>{n.message}</div>
                  <div className="text-11 text-tertiary"><Time iso={n.created_at} /></div>
                </div>
                {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent-primary" />}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
