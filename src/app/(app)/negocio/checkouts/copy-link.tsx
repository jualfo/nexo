"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          window.prompt("Copia el enlace:", url);
        }
      }}
      className="flex items-center gap-2 rounded-xl border bg-surface-2 px-3 py-2 text-left text-xs text-muted transition-colors hover:text-foreground"
    >
      <span className="flex-1 truncate font-mono">{url.replace(/^https?:\/\//, "")}</span>
      {copied ? <Check className="h-3.5 w-3.5 text-accent-strong" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}
