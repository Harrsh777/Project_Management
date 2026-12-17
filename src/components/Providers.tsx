"use client";

import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { ToastProvider } from "@makeplane/propel/components/toast";
import { TooltipProvider } from "@makeplane/propel/components/tooltip";
import { CloseOutline } from "@makeplane/propel/icons";
import { toastManager } from "@/lib/toast";
import { ConfirmProvider } from "./Confirm";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <ToastProvider
        toastManager={toastManager}
        close={<IconButton variant="ghost" size="xs" aria-label="Close" icon={<Icon icon={CloseOutline} />} />}
      >
        <ConfirmProvider>{children}</ConfirmProvider>
      </ToastProvider>
    </TooltipProvider>
  );
}
