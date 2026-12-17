import { redirect } from "next/navigation";
import { logoutAction } from "@/lib/actions";
import { getUser } from "@/lib/auth";
import { WelcomeForm } from "./WelcomeForm";

export default async function WelcomePage() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (!user.must_change) redirect("/tasks");
  return (
    <div className="flex min-h-screen items-center justify-center bg-layer-1 p-4">
      <div className="page-in w-full max-w-sm rounded-2xl border border-subtle bg-surface-1 p-8 shadow-raised-300">
        <h1 className="text-20 font-semibold">Choose your password</h1>
        <p className="mb-6 mt-1 text-13 text-tertiary">Hi {user.name}, you're using a temporary password. Pick a new one to continue.</p>
        <WelcomeForm />
        <form action={logoutAction} className="mt-4">
          <button className="text-13 text-tertiary hover:text-primary">Sign out</button>
        </form>
      </div>
    </div>
  );
}
