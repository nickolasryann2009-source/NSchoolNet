import { Box, Square } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { useSaveRow } from "@/lib/db";
import { portStatus, type PortPoint, type PortStatus } from "@/lib/port-rules";
import { cn } from "@/lib/utils";

interface Equipment {
  id: string;
  code: string;
  port_count: number;
  reserved_ports?: number[] | undefined;
}

const STATUS_LABEL: Record<PortStatus, string> = {
  free: "Livre",
  occupied: "Ocupada",
  reserved: "Reservada / manutenção",
};
const STATUS_CLASS: Record<PortStatus, string> = {
  free: "bg-success text-success-foreground",
  occupied: "bg-destructive text-destructive-foreground",
  reserved: "bg-warning text-warning-foreground",
};

export function PortPanel({
  kind,
  equipments,
  points,
  canEdit,
}: {
  kind: "panel" | "switch";
  equipments: Equipment[];
  points: (PortPoint & { sectorName?: string; description?: string | null })[];
  canEdit: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [port, setPort] = useState<number | null>(null);
  const [view3d, setView3d] = useState(false);
  const save = useSaveRow(kind === "panel" ? "patch_panels" : "switches", "Equipamento");

  const eq = equipments.find((e) => e.id === selectedId) ?? equipments[0];
  const reserved = eq?.reserved_ports ?? [];
  const ports = useMemo(
    () => (eq ? Array.from({ length: eq.port_count }, (_, i) => i + 1) : []),
    [eq],
  );

  if (!eq) return null;

  const rows = ports.length > 12 ? [ports.filter((p) => p % 2 === 1), ports.filter((p) => p % 2 === 0)] : [ports];
  const info = port ? portStatus(kind, eq.id, port, points, reserved) : null;
  const counts = ports.reduce(
    (acc, p) => {
      acc[portStatus(kind, eq.id, p, points, reserved).status]++;
      return acc;
    },
    { free: 0, occupied: 0, reserved: 0 } as Record<PortStatus, number>,
  );

  const toggleReserved = () => {
    if (!port) return;
    const next = reserved.includes(port) ? reserved.filter((p) => p !== port) : [...reserved, port].sort((a, b) => a - b);
    save.mutate({ id: eq.id, values: { reserved_ports: next } });
  };

  return (
    <section className="surface-card mb-6 p-4" aria-label="Visualização das portas">
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={`eq-${kind}`} className="mb-1.5 block text-sm font-medium">
            {kind === "panel" ? "Patch panel" : "Switch"} exibido
          </label>
          <select
            id={`eq-${kind}`}
            value={eq.id}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setPort(null);
            }}
            className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground"
          >
            {equipments.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} ({e.port_count} portas)
              </option>
            ))}
          </select>
        </div>
        <Button variant="outline" size="sm" onClick={() => setView3d((v) => !v)}>
          {view3d ? <Square className="size-4" /> : <Box className="size-4" />}
          {view3d ? "Vista frontal 2D" : "Vista 3D"}
        </Button>
        <div className="ml-auto flex flex-wrap gap-3 text-xs">
          {(Object.keys(STATUS_LABEL) as PortStatus[]).map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span className={cn("size-3 rounded-sm", STATUS_CLASS[s])} />
              {STATUS_LABEL[s]} ({counts[s]})
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto pb-2" style={{ perspective: "900px" }}>
        <div
          className="inline-block min-w-full rounded-lg border-2 border-border bg-muted p-3 transition-transform duration-500"
          style={{
            transform: view3d ? "rotateX(22deg) rotateY(-12deg)" : "none",
            boxShadow: view3d ? "0 18px 0 -4px var(--color-border), 0 30px 40px -20px oklch(0 0 0 / 0.4)" : undefined,
          }}
        >
          <div className="mb-2 flex items-center justify-between font-mono text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{eq.code}</span>
            <span>{kind === "panel" ? "PATCH PANEL" : "SWITCH"} · {eq.port_count}p</span>
          </div>
          <div className="space-y-1.5">
            {rows.map((row, i) => (
              <div key={i} className="flex gap-1.5">
                {row.map((p) => {
                  const s = portStatus(kind, eq.id, p, points, reserved);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPort(p)}
                      title={`Porta ${p}: ${STATUS_LABEL[s.status]}${s.point ? ` — ${s.point.code}` : ""}`}
                      aria-label={`Porta ${p}, ${STATUS_LABEL[s.status]}`}
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-end justify-center rounded-sm pb-0.5 font-mono text-[10px] font-bold ring-offset-2 ring-offset-muted",
                        STATUS_CLASS[s.status],
                        port === p && "ring-2 ring-ring",
                      )}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {port && info ? (
        <div className="mt-4 rounded-md border border-border p-3 text-sm" role="status">
          <p className="font-semibold">
            Porta {port} — {STATUS_LABEL[info.status]}
          </p>
          {info.point ? (
            <p className="mt-1 text-muted-foreground">
              Ponto <span className="code-chip font-semibold text-foreground">{info.point.code}</span>
              {"sectorName" in info.point ? ` · ${(info.point as { sectorName?: string }).sectorName}` : ""}
            </p>
          ) : (
            <p className="mt-1 text-muted-foreground">Nenhum ponto de rede associado.</p>
          )}
          {canEdit && info.status !== "occupied" ? (
            <Button size="sm" variant="outline" className="mt-2" onClick={toggleReserved} disabled={save.isPending}>
              {info.status === "reserved" ? "Liberar porta" : "Marcar como reservada / manutenção"}
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">Clique em uma porta para ver o ponto de rede associado.</p>
      )}
    </section>
  );
}
