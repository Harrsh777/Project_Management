import { Sidebar } from "@/components/Sidebar";
import { NewTaskProvider } from "@/components/TaskDialog";
import { requireUser } from "@/lib/auth";
import { listProjects, listUsers } from "@/lib/queries";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <NewTaskProvider users={await listUsers()} projects={await listProjects()}>
      <div className="flex h-screen">
        <Sidebar user={user} />
        <main className="min-w-0 flex-1 overflow-y-auto bg-surface-1">{children}</main>
      </div>
    </NewTaskProvider>
  );
}
