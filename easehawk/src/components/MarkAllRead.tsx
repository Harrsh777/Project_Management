"use client";

import { Button } from "@makeplane/propel/components/button";
import { useTransition } from "react";
import { markAllReadAction } from "@/lib/actions";

export function MarkAllRead() {
  const [pending, start] = useTransition();
  return <Button variant="secondary" size="sm" stretch="auto" label="Mark all as read" loading={pending} onClick={() => start(() => markAllReadAction())} />;
}
