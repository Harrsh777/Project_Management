"use client";

import { createToastManager, type ToastData } from "@makeplane/propel/components/toast";

export const toastManager = createToastManager<ToastData>();

type Kind = "success" | "error" | "info" | "warning";
const VARIANT = { success: "success", error: "danger", info: "info", warning: "warning" } as const;

export function toast(type: Kind, title: string, message?: string, action?: { label: string; href: string }) {
  toastManager.add({
    title,
    description: message,
    data: { variant: VARIANT[type], ...(action ? { actions: [action] } : {}) },
  });
}
