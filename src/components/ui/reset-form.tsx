"use client";

import { useRef } from "react";
import { useNotify } from "./notify";
import { isRedirect } from "./action-button";

/** Formulario que llama a una server action, se limpia al terminar y muestra un aviso. */
export function ResetForm({
  action,
  children,
  className,
  success = "Guardado",
}: {
  action: (fd: FormData) => Promise<unknown>;
  children: React.ReactNode;
  className?: string;
  success?: string | false;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const notify = useNotify();
  return (
    <form
      ref={ref}
      className={className}
      action={async (fd) => {
        try {
          await action(fd);
          ref.current?.reset();
          if (success) notify.success(success);
        } catch (e) {
          if (isRedirect(e)) throw e;
          notify.error();
        }
      }}
    >
      {children}
    </form>
  );
}
