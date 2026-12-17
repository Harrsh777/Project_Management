"use client";

import { startTransition, useActionState } from "react";
import { Button } from "@makeplane/propel/components/button";
import { input, label } from "@/components/ui";
import { loginAction } from "@/lib/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form
      // onSubmit (not `action=`) keeps the typed email after a failed attempt.
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(() => action(new FormData(e.currentTarget)));
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="email" className={label}>Email</label>
        <input id="email" name="email" type="email" required autoFocus autoComplete="username" className={input} placeholder="name@easehawk.com" />
      </div>
      <div>
        <label htmlFor="password" className={label}>Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={input} />
      </div>
      {state?.error && <p className="text-13 text-danger-primary">{state.error}</p>}
      <Button type="submit" variant="primary" size="lg" stretch="full" label="Sign in" loading={pending} />
    </form>
  );
}
