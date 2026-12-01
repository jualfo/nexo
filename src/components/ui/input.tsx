import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border bg-surface px-3.5 text-base sm:text-[15px] outline-none transition-shadow placeholder:text-muted focus:shadow-[0_0_0_3px_var(--ring)]",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
