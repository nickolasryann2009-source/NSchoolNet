import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, Mail, Network } from "lucide-react";
import type { FormEvent } from "react";

import { useDemoSession } from "@/components/netschool/DemoSession";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar — School Cables Connect" },
      { name: "description", content: "Entrada demonstrativa do School Cables Connect para gestão da rede estruturada escolar." },
      { property: "og:title", content: "Entrar — School Cables Connect" },
      { property: "og:description", content: "School Cables Connect — Gestão da Rede Estruturada Escolar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DemoLogin,
});

function DemoLogin() {
  const { enter } = useDemoSession();
  const navigate = useNavigate();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    enter();
    void navigate({ to: "/", replace: true });
  }

  return (
    <main className="flex min-h-svh flex-col bg-background">
      <header className="flex items-center gap-3 px-6 py-6 sm:px-10">
        <div className="gradient-brand flex size-10 shrink-0 items-center justify-center rounded-lg text-primary-foreground">
          <Network className="size-5" aria-hidden="true" />
        </div>
        <span className="font-display text-sm font-semibold text-foreground">School Cables Connect</span>
      </header>

      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <section className="w-full max-w-sm" aria-labelledby="login-title">
          <div className="gradient-brand mb-6 flex size-14 items-center justify-center rounded-lg text-primary-foreground">
            <Network className="size-7" aria-hidden="true" />
          </div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary">Gestão da Rede Estruturada Escolar</p>
          <h1 id="login-title" className="font-display text-3xl font-bold leading-tight text-foreground">School Cables Connect</h1>
          <p className="mt-3 text-sm text-muted-foreground">Bem-vindo ao NetSchool.</p>
          <form onSubmit={handleSubmit} noValidate autoComplete="off" className="mt-8 space-y-5">
            <div className="space-y-2">
              <label htmlFor="demo-email" className="text-sm font-medium text-foreground">E-mail</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden="true" />
                <Input id="demo-email" name="demo-email" type="text" placeholder="Seu e-mail" autoComplete="off" className="h-11 bg-card pl-10" />
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="demo-password" className="text-sm font-medium text-foreground">Senha</label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden="true" />
                <Input id="demo-password" name="demo-password" type="password" placeholder="Sua senha" autoComplete="off" className="h-11 bg-card pl-10" />
              </div>
            </div>
            <Button type="submit" className="h-11 w-full">Entrar<ArrowRight aria-hidden="true" /></Button>
          </form>
          <div className="mt-6 border-t border-border pt-4 text-center text-xs text-muted-foreground">Ambiente de demonstração</div>
        </section>
      </div>

      <footer className="px-6 py-6 text-center text-xs text-muted-foreground">NetSchool · Rede Estruturada Escolar</footer>
    </main>
  );
}