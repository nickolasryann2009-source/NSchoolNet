import type { CertResult } from "@/lib/netschool";
import { cn } from "@/lib/utils";

export function ResultBadge({ result }: { result: CertResult | null | undefined }) {
  const value = result ?? "PENDENTE";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        value === "PASS" && "bg-success/12 text-success",
        value === "FAIL" && "bg-destructive/12 text-destructive",
        value === "PENDENTE" && "bg-muted text-muted-foreground",
      )}
    >
      {value === "PENDENTE" ? "Não certificado" : value}
    </span>
  );
}
