export const MAINT_STATUS = { AGUARDANDO: "Aguardando", EM_MANUTENCAO: "Em manutenção", RESOLVIDO: "Resolvido" } as const;
export const MAINT_PRIORITY = { BAIXA: "Baixa", MEDIA: "Média", ALTA: "Alta" } as const;

export function validateMaintenance(values: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const opened = values["opened_at"] as string | null;
  const closed = values["closed_at"] as string | null;
  if (values["status"] === "RESOLVIDO") {
    if (!values["solution"]) errors["solution"] = "Informe a solução aplicada para resolver.";
    if (!closed) errors["closed_at"] = "Informe a data de conclusão para resolver.";
  }
  if (opened && closed && closed < opened) errors["closed_at"] = "A conclusão não pode ser anterior à abertura.";
  return errors;
}
