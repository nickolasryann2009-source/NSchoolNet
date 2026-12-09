import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

// O schema do NetSchool é acessado de forma genérica para manter um CRUD reutilizável.
const db = supabase as unknown as {
  from: (table: string) => any;
};

export type TableName =
  | "sectors"
  | "racks"
  | "patch_panels"
  | "switches"
  | "network_points"
  | "certifications"
  | "certification_criteria"
  | "devices"
  | "maintenances";

const DEFAULT_ORDER: Record<TableName, string> = {
  sectors: "code",
  racks: "code",
  patch_panels: "code",
  switches: "code",
  network_points: "code",
  certifications: "tested_at",
  certification_criteria: "category",
  devices: "name",
  maintenances: "opened_at",
};

export function useRows<T>(table: TableName, options?: { descending?: boolean }) {
  return useQuery({
    queryKey: [table],
    queryFn: async (): Promise<T[]> => {
      const { data, error } = await db
        .from(table)
        .select("*")
        .order(DEFAULT_ORDER[table], { ascending: !options?.descending });
      if (error) throw error;
      return (data ?? []) as T[];
    },
  });
}

function friendlyError(error: { message?: string; code?: string }) {
  const msg = error.message ?? "";
  if (msg.includes("patch_port_uniq")) return "Essa porta do patch panel já está ocupada por outro ponto.";
  if (msg.includes("switch_port_uniq")) return "Essa porta do switch já está ocupada por outro ponto.";
  const ns = msg.match(/NS_[A-Z_]+: (.*)/);
  if (ns?.[1]) return ns[1];
  if (msg.includes("ports_positive") || msg.includes("port_count_positive")) return "Números de porta devem ser a partir de 1.";
  if (error.code === "42501" || msg.includes("row-level security")) return "Você não tem permissão para alterar este registro.";
  if (msg.includes("devices_mac_uniq")) return "Já existe um dispositivo com esse MAC.";
  if (msg.includes("devices_asset_tag_uniq")) return "Já existe um dispositivo com esse patrimônio.";
  if (msg.includes("inet")) return "IP inválido.";
  if (msg.includes("mgmt_ip_uniq")) return "Já existe um switch com esse IP de gerenciamento.";
  if (error.code === "23505" || msg.includes("duplicate key")) {
    return "Já existe um registro com esse código.";
  }
  return error.message ?? "Erro inesperado ao salvar.";
}

export function useSaveRow(table: TableName, label: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string | undefined; values: Record<string, unknown> }) => {
      const query = id
        ? db.from(table).update(values).eq("id", id)
        : db.from(table).insert(values);
      const { error } = await query;
      if (error) throw error;
      return true;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries();
      toast.success(variables.id ? `${label} atualizado com sucesso.` : `${label} cadastrado com sucesso.`);
    },
    onError: (error: any) => toast.error(friendlyError(error)),
  });
}

export function useDeleteRow(table: TableName, label: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from(table).delete().eq("id", id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries();
      toast.success(`${label} excluído.`);
    },
    onError: (error: any) =>
      toast.error(
        error?.message?.includes("violates foreign key") || error?.code === "23503"
          ? "Não é possível excluir: existem registros vinculados (pontos, equipamentos, dispositivos, manutenções ou certificações). Para dispositivos com histórico, marque como "Inativo". Remova ou altere os vínculos antes."
          : (error?.message ?? "Erro ao excluir."),
      ),
  });
}
