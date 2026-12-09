import { Network } from "lucide-react";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/netschool/ThemeToggle";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col bg-background">
      <header className="flex items-center gap-3 px-6 py-6 sm:px-10">
        <div className="gradient-brand flex size-10 shrink-0 items-center justify-center rounded-lg text-primary-foreground">
          <Network className="size-5" aria-hidden="true" />
        </div>
        <span className="font-display text-sm font-semibold text-foreground">School Cables Connect</span>
        <ThemeToggle className="ml-auto" />
      </header>
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <section className="w-full max-w-sm">
          <h1 className="font-display text-3xl font-bold leading-tight text-foreground">{title}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </section>
      </div>
      <footer className="px-6 py-6 text-center text-xs text-muted-foreground">NetSchool · Rede Estruturada Escolar</footer>
    </main>
  );
}

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  );
}
