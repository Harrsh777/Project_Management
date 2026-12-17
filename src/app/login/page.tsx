import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if (await getUser()) redirect("/tasks");
  return (
    <div className="flex min-h-screen items-center justify-center bg-layer-1 p-4">
      <div className="page-in w-full max-w-sm rounded-2xl border border-subtle bg-surface-1 p-8 shadow-raised-300">
        <span className="mb-5 flex size-11 items-center justify-center rounded-xl bg-accent-primary text-20 font-bold text-on-color">E</span>
        <h1 className="text-20 font-semibold">Welcome back</h1>
        <p className="mb-6 mt-1 text-13 text-tertiary">Sign in to EaseHawk Tasks with your work email.</p>
        <LoginForm />
      </div>
    </div>
  );
}
