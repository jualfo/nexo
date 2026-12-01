"use client";

import { useTransition } from "react";
import { Button, type ButtonProps } from "./button";

/** Botón que llama a una server action sin formulario y se desactiva mientras corre. */
export function ActionButton({ action, children, ...props }: Omit<ButtonProps, "onClick"> & { action: () => Promise<unknown> }) {
  const [pending, start] = useTransition();
  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      onClick={() =>
        start(async () => {
          await action();
        })
      }
    >
      {children}
    </Button>
  );
}
