"use client";

import { Icon } from "@makeplane/propel/components/icon";
import {
  PriorityHigh, PriorityLow, PriorityMedium, PriorityNone, PriorityUrgent, StateGroupIcon,
} from "@makeplane/propel/icons";
import type { Priority, Status } from "@/lib/types";

const GROUP = { todo: "unstarted", in_progress: "started", done: "completed" } as const;

export function StatusIcon({ status, size = "md" }: { status: Status; size?: "xs" | "sm" | "md" | "lg" }) {
  return <StateGroupIcon stateGroup={GROUP[status]} size={size} percentage={status === "in_progress" ? 0.5 : undefined} />;
}

const PRIORITY = { urgent: PriorityUrgent, high: PriorityHigh, medium: PriorityMedium, low: PriorityLow } as const;

export function PriorityIcon({ priority }: { priority: Priority | null }) {
  return <Icon icon={priority ? PRIORITY[priority] : PriorityNone} size="md" />;
}
