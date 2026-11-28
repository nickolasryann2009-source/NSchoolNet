// Regras de ocupação de portas: a porta é única por equipamento.
export interface PortPoint {
  id: string;
  code: string;
  rack_id: string | null;
  patch_panel_id: string | null;
  patch_panel_port: number | null;
  switch_id: string | null;
  switch_port: number | null;
}
export interface PortEquipment {
  id: string;
  code: string;
  rack_id: string | null;
  port_count: number;
}

export type PortStatus = "free" | "occupied" | "reserved";

export function portStatus(
  kind: "panel" | "switch",
  equipmentId: string,
  port: number,
  points: PortPoint[],
  reserved: number[] = [],
): { status: PortStatus; point?: PortPoint } {
  const point = points.find((p) =>
    kind === "panel"
      ? p.patch_panel_id === equipmentId && p.patch_panel_port === port
      : p.switch_id === equipmentId && p.switch_port === port,
  );
  if (point) return { status: "occupied", point };
  if (reserved.includes(port)) return { status: "reserved" };
  return { status: "free" };
}

export function validatePointValues(
  values: Record<string, unknown>,
  ctx: { editingId?: string | undefined; points: PortPoint[]; panels: PortEquipment[]; switches: PortEquipment[] },
): Record<string, string> {
  const errors: Record<string, string> = {};
  const others = ctx.points.filter((p) => p.id !== ctx.editingId);
  const code = String(values["code"] ?? "").trim().toUpperCase();
  if (code && others.some((p) => p.code.trim().toUpperCase() === code))
    errors["code"] = "Já existe um ponto com esse código.";

  const rackId = (values["rack_id"] as string | null) ?? null;
  const check = (kind: "panel" | "switch") => {
    const idKey = kind === "panel" ? "patch_panel_id" : "switch_id";
    const portKey = kind === "panel" ? "patch_panel_port" : "switch_port";
    const name = kind === "panel" ? "patch panel" : "switch";
    const eqId = (values[idKey] as string | null) ?? null;
    const port = values[portKey] as number | null;
    if (port != null && (!Number.isInteger(port) || port < 1)) {
      errors[portKey] = "A porta deve ser um número inteiro a partir de 1.";
      return;
    }
    if (!eqId) {
      if (port != null) errors[idKey] = `Selecione o ${name} desta porta.`;
      return;
    }
    const eq = (kind === "panel" ? ctx.panels : ctx.switches).find((e) => e.id === eqId);
    if (!eq) return;
    if (rackId && eq.rack_id && eq.rack_id !== rackId)
      errors[idKey] = `Este ${name} não pertence ao rack selecionado.`;
    if (port == null) return;
    if (port > eq.port_count) errors[portKey] = `O ${name} tem apenas ${eq.port_count} portas.`;
    const { status, point } = portStatus(kind, eqId, port, others);
    if (status === "occupied") errors[portKey] = `Porta ocupada pelo ponto ${point?.code}.`;
  };
  check("panel");
  check("switch");
  return errors;
}
