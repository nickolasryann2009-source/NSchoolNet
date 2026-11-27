import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { applyTheme, nextTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, showLabel }: { className?: string; showLabel?: boolean }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  const isDark = theme === "dark";
  const label = isDark ? "Ativar modo claro" : "Ativar modo escuro";

  function toggle() {
    const next = nextTheme(theme);
    applyTheme(next);
    setTheme(next);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size={showLabel ? "default" : "icon"}
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn("text-muted-foreground", className)}
    >
      {isDark ? <Sun /> : <Moon />}
      {showLabel ? (isDark ? "Modo claro" : "Modo escuro") : null}
    </Button>
  );
}
