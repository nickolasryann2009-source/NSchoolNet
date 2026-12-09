import { createServerFn } from "@tanstack/react-start";

import { authErrorLog, signupErrorMessage } from "@/lib/auth-errors";
import { validateSignup } from "@/lib/auth-rules";

type SignupInput = { name: string; email: string; password: string; confirm: string };

export type SignupResult = { ok: true } | { ok: false; message: string };

const MISSING_SERVER_CONFIG =
  "Não foi possível concluir o cadastro agora. Tente novamente em instantes.";

function serverConfig() {
  return {
    url: process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"],
    serviceRoleKey: process.env["SUPABASE_SERVICE_ROLE_KEY"],
  };
}

// Rede de segurança além do gatilho do banco: garante perfil e papel padrão
// (visualização = teacher). Nunca sobrescreve um papel já existente.
type UntypedTable = {
  upsert: (
    values: Record<string, unknown>,
    options: { onConflict: string; ignoreDuplicates: boolean },
  ) => Promise<{ error: { message?: string; code?: string; status?: number } | null }>;
};

async function ensureDefaultProfileAndRole(
  supabaseAdmin: unknown,
  userId: string,
  fullName: string,
) {
  const db = supabaseAdmin as { from: (table: string) => UntypedTable };

  try {
    const { error } = await db
      .from("profiles")
      .upsert({ id: userId, full_name: fullName }, { onConflict: "id", ignoreDuplicates: true });
    if (error) console.error("[signup] perfil não criado:", { userId, ...authErrorLog(error) });
  } catch (error) {
    console.error("[signup] perfil não criado (exceção):", { userId, ...authErrorLog(error) });
  }

  try {
    const { error } = await db
      .from("user_roles")
      .upsert(
        { user_id: userId, role: "teacher" },
        { onConflict: "user_id", ignoreDuplicates: true },
      );
    if (error) console.error("[signup] papel padrão não criado:", { userId, ...authErrorLog(error) });
  } catch (error) {
    console.error("[signup] papel padrão não criado (exceção):", { userId, ...authErrorLog(error) });
  }
}

// Cria a conta já ativa no servidor (sem depender de "Confirm email").
// A chave service_role NUNCA chega ao navegador.
export const createAccount = createServerFn({ method: "POST" })
  .inputValidator((input: unknown): SignupInput => {
    const data = (input ?? {}) as Partial<SignupInput>;
    return {
      name: String(data.name ?? ""),
      email: String(data.email ?? "")
        .trim()
        .toLowerCase(),
      password: String(data.password ?? ""),
      confirm: String(data.confirm ?? ""),
    };
  })
  .handler(async ({ data }): Promise<SignupResult> => {
    const problem = validateSignup(data);
    if (problem) return { ok: false, message: problem };

    const name = data.name.trim();
    const { url, serviceRoleKey } = serverConfig();

    if (!url) {
      console.error("[signup] configuração incompleta no servidor: SUPABASE_URL ausente.", {
        email: data.email,
      });
      return { ok: false, message: MISSING_SERVER_CONFIG };
    }

    if (!serviceRoleKey) {
      console.error(
        "[signup] SUPABASE_SERVICE_ROLE_KEY ausente. Defina a chave service_role no .env local (servidor) e nas variáveis de ambiente da hospedagem, depois reinicie o servidor.",
        { email: data.email },
      );
      return { ok: false, message: MISSING_SERVER_CONFIG };
    }

    try {
      // O cliente admin gerado lê process.env.SUPABASE_URL; aceita VITE_* como fallback.
      if (!process.env["SUPABASE_URL"]) process.env["SUPABASE_URL"] = url;

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email: data.email,
        password: data.password,
        email_confirm: true,
        user_metadata: { name, full_name: name },
      });

      if (error) {
        console.error("[signup] admin.createUser falhou", {
          email: data.email,
          ...authErrorLog(error),
        });
        return { ok: false, message: signupErrorMessage(error) };
      }

      if (!created.user) {
        console.error("[signup] admin.createUser não retornou usuário", { email: data.email });
        return { ok: false, message: "Não foi possível criar a conta. Tente novamente." };
      }

      console.info("[signup] conta criada e confirmada pela Admin API", {
        userId: created.user.id,
        email: created.user.email,
        confirmedAt: created.user.email_confirmed_at,
      });

      await ensureDefaultProfileAndRole(supabaseAdmin, created.user.id, name);
      return { ok: true };
    } catch (error) {
      console.error("[signup] falha inesperada ao criar conta", {
        email: data.email,
        ...authErrorLog(error),
      });
      return { ok: false, message: signupErrorMessage(error) };
    }
  });
