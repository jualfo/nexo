"use client";

import { useState } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { CommandMenu } from "./command-menu";
import { MobileNav } from "./mobile-nav";
import { ModuleTabs } from "./module-tabs";

export function AppShell({ user, children }: { user: { name: string; email: string }; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-dvh">
      <Sidebar user={user} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenCommand={() => setOpen(true)} user={user} />
        <ModuleTabs />
        <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:pb-10 lg:pt-6">{children}</main>
      </div>
      <MobileNav />
      <CommandMenu open={open} setOpen={setOpen} />
    </div>
  );
}
