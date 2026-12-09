import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/netschool/AppShell";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { PageHeader } from "@/components/netschool/PageHeader";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/usuarios")({
  head: () => ({ meta: [{ title: "Usuários — NetSchool" }, { name: "description", content: "Gestão de usuários e perfis de acesso." }] }),
  component: UsuariosPage,
});

type AdminUser = { id: string; full_name: string | null; email: string; created_at: string; email_confirmed_at: string | null; status: string; role: string | null };

const rpc = supabase as unknown as { rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: any; error: { message?: string } | null }> };

function message(error: { message?: string }) {
  const m = (error.message ?? "").match(/NS_[A-Z_]+: (.*)/);
  return m?.[1] ?? "Não foi possível concluir. Tente novamente.";
}

function UsuariosPage() {
  const { isManager, user } = useDemoSession();
  const qc = useQueryClient();
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["admin_users"],
    enabled: isManager,
    queryFn: async (): Promise<AdminUser[]> => {
      const { data, error } = await rpc.rpc("admin_list_users");
      if (error) throw error;
      return data ?? [];
    },
  });
  const act = useMutation({
    mutationFn: async ({ fn, args }: { fn: string; args: Record<string, unknown> }) => {
      const { error } = await rpc.rpc(fn, args);
      if (error) throw error;
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["admin_users"] }); toast.success("Alteração salva."); },
    onError: (e: { message?: string }) => toast.error(message(e)),
  });

  if (!isManager) {
    return <AppShell><PageHeader title="Usuários" description="Acesso restrito a administradores." /></AppShell>;
  }

  return (
    <AppShell>
      <PageHeader title="Usuários" description="Altere o perfil de acesso e bloqueie ou reative contas. O sistema sempre mantém ao menos um administrador ativo." />
      {error && <p className="mb-4 text-sm text-destructive">Não foi possível carregar os usuários.</p>}
      <div className="surface-card overflow-x-auto rounded-xl">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>{["Nome", "E-mail", "Perfil", "Situação", "Ações"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={5} className="px-4 py-6 text-muted-foreground">Carregando...</td></tr>}
            {data.map((u) => {
              const self = u.id === user?.id;
              const blocked = u.status === "blocked";
              return (
                <tr key={u.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{u.full_name ?? "—"}{self && <span className="ml-2 text-xs text-muted-foreground">(você)</span>}</td>
                  <td className="px-4 py-3">{u.email}{!u.email_confirmed_at && <span className="ml-2 text-xs text-warning">não confirmado</span>}</td>
                  <td className="px-4 py-3">
                    <select value={u.role ?? "teacher"} disabled={act.isPending}
                      onChange={(e) => act.mutate({ fn: "admin_set_role", args: { _user: u.id, _role: e.target.value } })}
                      className="h-9 rounded-md border border-input bg-card px-2">
                      <option value="manager">Administrador</option>
                      <option value="teacher">Visualizador</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span className={blocked ? "text-destructive" : "text-success"}>{blocked ? "Bloqueado" : "Ativo"}</span>
                  </td>
                  <td className="px-4 py-3">
                    {!self && (
                      <Button size="sm" variant={blocked ? "outline" : "destructive"} disabled={act.isPending}
                        onClick={() => act.mutate({ fn: "admin_set_status", args: { _user: u.id, _status: blocked ? "active" : "blocked" } })}>
                        {blocked ? "Reativar" : "Bloquear"}
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
