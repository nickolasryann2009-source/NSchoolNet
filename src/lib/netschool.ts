// Domínio do NetSchool: tipos, rótulos e regras de certificação.

export const CABLE_CATEGORIES = [
  "CAT5e",
  "CAT6",
  "CAT6A",
  "CAT7",
  "FIBRA_OM3",
  "FIBRA_OM4",
] as const;

export type CableCategory = (typeof CABLE_CATEGORIES)[number];

export const CABLE_CATEGORY_LABELS: Record<CableCategory, string> = {
  CAT5e: "CAT 5e",
  CAT6: "CAT 6",
  CAT6A: "CAT 6A",
  CAT7: "CAT 7",
  FIBRA_OM3: "Fibra OM3",
  FIBRA_OM4: "Fibra OM4",
};

export type CertResult = "PASS" | "FAIL" | "PENDENTE";

export interface Sector {
  id: string;
  code: string;
  name: string;
  block: string | null;
  floor: string | null;
  notes: string | null;
}

export interface Rack {
  id: string;
  code: string;
  name: string;
  location: string | null;
  size_u: number | null;
  notes: string | null;
}

export interface PatchPanel {
  id: string;
  code: string;
  name: string | null;
  rack_id: string | null;
  port_count: number;
  reserved_ports?: number[];
  category: CableCategory | null;
  notes: string | null;
}

export interface Switch {
  id: string;
  code: string;
  model: string | null;
  rack_id: string | null;
  port_count: number;
  reserved_ports?: number[];
  management_ip: string | null;
  notes: string | null;
}

export interface NetworkPoint {
  id: string;
  code: string;
  sector_id: string | null;
  description: string | null;
  rack_id: string | null;
  patch_panel_id: string | null;
  patch_panel_port: number | null;
  switch_id: string | null;
  switch_port: number | null;
  cable_category: CableCategory;
  is_demo: boolean;
  notes: string | null;
}

export interface CertificationCriteria {
  id: string;
  category: CableCategory;
  max_length_m: number | null;
  max_insertion_loss_db: number | null;
  min_next_db: number | null;
  require_wiremap_ok: boolean;
  notes: string | null;
}

export interface Certification {
  id: string;
  point_id: string;
  tested_at: string;
  technician: string | null;
  link_length_m: number | null;
  cable_category: CableCategory | null;
  insertion_loss_db: number | null;
  next_db: number | null;
  wiremap_ok: boolean | null;
  result: CertResult;
  failed_criteria: string[];
  notes: string | null;
}

export interface CertificationInput {
  link_length_m: number | null;
  insertion_loss_db: number | null;
  next_db: number | null;
  wiremap_ok: boolean | null;
}

/**
 * Validação automática do teste de certificação.
 * Os limites NÃO são fixos no código: vêm da tabela de critérios configuráveis.
 * Um critério sem limite definido é ignorado na avaliação.
 */
export function evaluateCertification(
  input: CertificationInput,
  criteria: CertificationCriteria | undefined,
): { result: CertResult; failed: string[] } {
  if (!criteria) {
    return {
      result: "PENDENTE",
      failed: ["Nenhum critério configurado para esta categoria de cabo"],
    };
  }

  const failed: string[] = [];

  if (criteria.max_length_m != null) {
    if (input.link_length_m == null) failed.push("Comprimento do enlace não informado");
    else if (input.link_length_m > criteria.max_length_m)
      failed.push(`Comprimento ${input.link_length_m} m acima do limite ${criteria.max_length_m} m`);
  }

  if (criteria.max_insertion_loss_db != null) {
    if (input.insertion_loss_db == null) failed.push("Perda de inserção não informada");
    else if (input.insertion_loss_db > criteria.max_insertion_loss_db)
      failed.push(
        `Perda de inserção ${input.insertion_loss_db} dB acima do limite ${criteria.max_insertion_loss_db} dB`,
      );
  }

  if (criteria.min_next_db != null) {
    if (input.next_db == null) failed.push("NEXT não informado");
    else if (input.next_db < criteria.min_next_db)
      failed.push(`NEXT ${input.next_db} dB abaixo do mínimo ${criteria.min_next_db} dB`);
  }

  if (criteria.require_wiremap_ok && input.wiremap_ok !== true) {
    failed.push("Mapa de fios reprovado ou não informado");
  }

  return { result: failed.length === 0 ? "PASS" : "FAIL", failed };
}

/** Nomenclatura padronizada: R01-PP01-P12 */
export function buildPointCode(
  rackCode: string | undefined,
  panelCode: string | undefined,
  port: number | string | null | undefined,
): string {
  const parts: string[] = [];
  if (rackCode) parts.push(rackCode);
  if (panelCode) parts.push(panelCode);
  if (port !== null && port !== undefined && String(port).length > 0) {
    parts.push(`P${String(port).padStart(2, "0")}`);
  }
  return parts.join("-").toUpperCase();
}
