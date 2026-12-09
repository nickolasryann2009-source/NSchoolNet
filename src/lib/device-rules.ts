export const DEVICE_TYPES = {
  COMPUTADOR: "Computador", NOTEBOOK: "Notebook", IMPRESSORA: "Impressora", CAMERA_IP: "Câmera IP",
  ACCESS_POINT: "Access point", TELEFONE_IP: "Telefone IP", SERVIDOR: "Servidor", OUTRO: "Outro",
} as const;
export const DEVICE_STATUS = { ATIVO: "Ativo", INATIVO: "Inativo", MANUTENCAO: "Em manutenção" } as const;

export function isValidIPv4(value: string) {
  const parts = value.trim().split(".");
  return parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
}

/** Normaliza MAC para AA:BB:CC:DD:EE:FF; retorna null se inválido. */
export function normalizeMac(value: string): string | null {
  const hex = value.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
  if (hex.length !== 12 || value.replace(/[0-9a-fA-F:.\-\s]/g, "") !== "") return null;
  return hex.match(/.{2}/g)!.join(":");
}

export function validateDevice(values: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const ip = values["ip_address"];
  if (typeof ip === "string" && ip && !isValidIPv4(ip)) errors["ip_address"] = "IP inválido. Use o formato 192.168.0.10.";
  const mac = values["mac_address"];
  if (typeof mac === "string" && mac) {
    const n = normalizeMac(mac);
    if (!n) errors["mac_address"] = "MAC inválido. Use o formato AA:BB:CC:DD:EE:FF.";
    else values["mac_address"] = n;
  }
  return errors;
}
