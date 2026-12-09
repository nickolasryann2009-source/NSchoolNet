
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Cable,
  LayoutDashboard,
  Menu,
  Network,
  Server,
  Settings,
  ShieldCheck,
  Tag,
  Boxes,
  Router as RouterIcon,
  LogOut,
  Monitor,
  Wrench,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/netschool/ThemeToggle";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/inventario", label: "Inventário", icon: Boxes },
  { to: "/pontos", label: "Pontos de Rede", icon: Network },
  { to: "/racks", label: "Racks", icon: Server },
  { to: "/patch-panels", label: "Patch Panels", icon: Cable },
  { to: "/switches", label: "Switches", icon: RouterIcon },
  { to: "/certificacao", label: "Certificação", icon: ShieldCheck },
  { to: "/etiquetas", label: "Etiquetas", icon: Tag },
  { to: "/dispositivos", label: "Dispositivos", icon: Monitor },
  { to: "/manutencoes", label: "Manutenções", icon: Wrench },
  { to: "/usuarios", label: "Usuários", icon: Users, managerOnly: true },
  { to: "/configuracoes", label: "Configurações", icon: Settings, managerOnly: true },
] as const;

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <div className="gradient-brand flex size-10 items-center justify-center rounded-xl text-primary-foreground">
        <Network className="size-5" />
      </div>
      <div className="leading-tight">
        <p className="font-display text-lg font-bold text-foreground">NetSchool</p>
        <p className="text-[11px] text-muted-foreground">Gestão da Rede Estruturada Escolar</p>
      </div>
    </div>
  );
}

function NavList({
  onNavigate,
  role,
}: {
  onNavigate?: () => void;
  role: "manager" | "teacher" | null;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const visibleNav = NAV.filter(
    (item) => !("managerOnly" in item && item.managerOnly) || role === "manager"
  );

  return (
    <nav className="flex flex-col gap-1 px-3 pb-6">
      {visibleNav.map(({ to, label, icon: Icon }) => {
        const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
        return (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-brand-soft text-accent-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { leave, role } = useDemoSession();
  const navigate = useNavigate();

  async function handleLeave() {
    await leave();
    setOpen(false);
    await navigate({ to: "/login", replace: true });
  }

  return (
    <div className="min-h-screen bg-background print:min-h-0">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-card lg:flex lg:flex-col print:hidden">
        <Brand />
        <div className="overflow-y-auto">
          <NavList role={role} />
        </div>
        <div className="mt-auto space-y-1 border-t border-border p-3">
          <ThemeToggle showLabel className="w-full justify-start" />
          <Button variant="ghost" onClick={handleLeave} className="w-full justify-start text-muted-foreground">
            <LogOut /> Sair
          </Button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-card/90 px-4 py-3 backdrop-blur lg:hidden print:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="rounded-lg border border-border p-2 text-foreground" aria-label="Abrir menu">
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <Brand />
            <NavList role={role} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <span className="font-display font-bold">NetSchool</span>
        <ThemeToggle className="ml-auto" />
        <Button variant="ghost" onClick={handleLeave} className="text-muted-foreground">
          <LogOut /> Sair
        </Button>
      </header>

      <main className="lg:pl-64 print:p-0">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
