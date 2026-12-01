"use client";

import { useTransition } from "react";
import { Button, type ButtonProps } from "./button";
import { useNotify } from "./notify";

/** Botón que llama a una server action sin formulario, se desactiva mientras corre y avisa al terminar. */
export function ActionButton({
  action,
  success,
  children,
  ...props
}: Omit<ButtonProps, "onClick"> & { action: () => Promise<unknown>; success?: string }) {
  const [pending, start] = useTransition();
  const notify = useNotify();
  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      aria-busy={pending || undefined}
      onClick={() =>
        start(async () => {
          try {
            await action();
            if (success) notify.success(success);
          } catch (e) {
            if (isRedirect(e)) throw e;
            notify.error();
          }
        })
      }
    >
      {children}
    </Button>
  );
}

export function isRedirect(e: unknown) {
  return typeof e === "object" && e !== null && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");
}
