"use client";

import { useRef } from "react";

/** Formulario que llama a una server action y se limpia al terminar. */
export function ResetForm({
  action,
  children,
  className,
}: {
  action: (fd: FormData) => Promise<unknown>;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className={className}
      action={async (fd) => {
        await action(fd);
        ref.current?.reset();
      }}
    >
      {children}
    </form>
  );
}
