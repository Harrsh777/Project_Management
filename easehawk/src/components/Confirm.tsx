"use client";

import { Button } from "@makeplane/propel/components/button";
import {
  Dialog, DialogActions, DialogBody, DialogContent, DialogHeader, DialogHeading, DialogMain, DialogTitle,
} from "@makeplane/propel/components/dialog";
import { createContext, useCallback, useContext, useRef, useState } from "react";

type Options = { title: string; message: string; confirmLabel?: string; danger?: boolean };
type Ask = (options: Options) => Promise<boolean>;

const ConfirmContext = createContext<Ask>(async () => false);

/** `const confirm = useConfirm(); if (await confirm({...})) ...` — a nicer window.confirm. */
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<Options | null>(null);
  const resolver = useRef<(ok: boolean) => void>(null);

  const ask = useCallback<Ask>((o) => new Promise((resolve) => { resolver.current = resolve; setOptions(o); }), []);
  const close = (ok: boolean) => { resolver.current?.(ok); setOptions(null); };

  return (
    <ConfirmContext value={ask}>
      {children}
      <Dialog open={!!options} onOpenChange={(open) => !open && close(false)}>
        <DialogContent size="sm">
          <DialogMain>
            <DialogHeader><DialogHeading><DialogTitle>{options?.title}</DialogTitle></DialogHeading></DialogHeader>
            <DialogBody><p className="text-13 text-secondary">{options?.message}</p></DialogBody>
          </DialogMain>
          <DialogActions>
            <Button variant="secondary" size="sm" stretch="auto" label="Cancel" onClick={() => close(false)} />
            <Button variant={options?.danger ? "danger" : "primary"} size="sm" stretch="auto" label={options?.confirmLabel ?? "Confirm"} onClick={() => close(true)} />
          </DialogActions>
        </DialogContent>
      </Dialog>
    </ConfirmContext>
  );
}
