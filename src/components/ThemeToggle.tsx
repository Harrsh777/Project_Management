"use client";

import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { MoonOutline } from "@makeplane/propel/icons";

export function ThemeToggle() {
  return (
    <IconButton
      variant="ghost"
      size="sm"
      aria-label="Toggle dark mode"
      icon={<Icon icon={MoonOutline} />}
      onClick={() => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        localStorage.setItem("theme", next);
      }}
    />
  );
}
