import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "default",
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string | undefined;
  tone?: "default" | "success" | "danger";
}) {
  return (
    <div className="surface-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p
            className={cn(
              "mt-2 text-3xl font-bold",
              tone === "success" && "text-success",
              tone === "danger" && "text-destructive",
              tone === "default" && "text-foreground",
            )}
          >
            {value}
          </p>
          {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        <span
          className={cn(
            "flex size-10 items-center justify-center rounded-lg",
            tone === "success" && "bg-success/10 text-success",
            tone === "danger" && "bg-destructive/10 text-destructive",
            tone === "default" && "bg-brand-soft text-brand",
          )}
        >
          <Icon className="size-5" />
        </span>
      </div>
    </div>
  );
}
