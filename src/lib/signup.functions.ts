import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";

import { authErrorLog, signupErrorMessage } from "@/lib/auth-errors";
import { validateSignup } from "@/lib/auth-rules";

type SignupInput = { name: string; email: string; password: string; confirm: string };

export type SignupResult = { ok: true } | { ok: false; message: string };

const MISSING_SERVER_CONFIG =
  "Cadastro indisponível: a conexão do servidor com o Supabase não está configurada. Avise o administrador.";

const CONFIRM_EMAIL_ON =
  "O Supabase está exigindo confirmação por e-mail, então a conta não fica ativa. Desative “Confirm email” em Authentication → Providers → Email ou configure SUPABASE_SERVICE_ROLE_KEY no servidor.";

function serverConfig() {
  return {
    url: process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"],
    publishableKey:
      process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"],
    serviceRoleKey: process.env["SUPABASE_SERVICE_ROLE_KEY"],
  };
}

function isOpaqueKey(value: string) {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

// Mesmo tratamento de chaves opacas usado em src/integrations/supabase/client(.server).ts.
function createSupabaseFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, name) => headers.set(name, value));
    }

    if (isOpaqueKey(key) && headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }

    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

function createAuthClient(url: string, key: string) {
  return createClient(url, key, {
    global: { fetch: createSupabaseFetch(key) },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

// "Confirm email" ligado => mailer_autoconfirm = false. Sem service_role, o signUp
// criaria uma conta pendente (sem sessão) e ainda tentaria enviar e-mail.
type AuthSettings = {
  emailEnabled: boolean | null;
  signupDisabled: boolean | null;
  autoConfirm: boolean | null;
};

async function readAuthSettings(url: string, key: string): Promise<AuthSettings | null> {
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, {
      headers: { apikey: key },
    });
    if (!response.ok) return null;
    const settings = (await response.json()) as {
      external?: { email?: boolean };
      disable_signup?: boolean;
      mailer_autoconfirm?: boolean;
    };
    return {
      emailEnabled: settings.external?.email ?? null,
      signupDisabled: settings.disable_signup ?? null,
      autoConfirm: settings.mailer_autoconfirm ?? null,
    };
  } catch (error) {
    console.warn("[signup] não foi possível ler as configurações de Auth:", authErrorLog(error));
    return null;
  }
}

// Rede de segurança além do gatilho do banco: garante perfil e papel padrão
// (visualização = teacher). Nunca sobrescreve um papel já existente.
type UntypedTable = {
  upsert: (
    values: Record<string, unknown>,
    options: { onConflict: string; ignoreDuplicates: boolean },
  ) => Promise<{ error: { message?: string; code?: string; status?: number } | null }>;
};

async function ensureDefaultProfileAndRole(userId: string, fullName: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as { from: (table: string) => UntypedTable };

  try {
    const { error } = await db
      .from("profiles")
      .upsert({ id: userId, full_name: fullName }, { onConflict: "id", ignoreDuplicates: true });
    if (error) console.warn("[signup] perfil não criado:", authErrorLog(error));
  } catch (error) {
    console.warn("[signup] perfil não criado:", authErrorLog(error));
  }

  try {
    const { error } = await db
      .from("user_roles")
      .upsert(
        { user_id: userId, role: "teacher" },
        { onConflict: "user_id", ignoreDuplicates: true },
      );
    if (error) console.warn("[signup] papel padrão não criado:", authErrorLog(error));
  } catch (error) {
    console.warn("[signup] papel padrão não criado:", authErrorLog(error));
  }
}

// Cria a conta já ativa (sem e-mail de confirmação) usando a service_role apenas
// no servidor. A chave nunca chega ao navegador.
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
    const { url, publishableKey, serviceRoleKey } = serverConfig();

    if (!url || !publishableKey) {
      console.error("[signup] configuração incompleta no servidor", {
        hasUrl: Boolean(url),
        hasPublishableKey: Boolean(publishableKey),
      });
      return { ok: false, message: MISSING_SERVER_CONFIG };
    }

    // Caminho preferido: Admin API. Cria a conta já confirmada e não envia e-mail.
    if (serviceRoleKey) {
      try {
        // O cliente admin gerado lê apenas process.env.SUPABASE_URL; aceita o VITE_* como fallback.
        if (!process.env["SUPABASE_URL"]) process.env["SUPABASE_URL"] = url;
      } catch (envError) {
        console.warn("[signup] não foi possível preparar SUPABASE_URL:", authErrorLog(envError));
      }

      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
          email: data.email,
          password: data.password,
          email_confirm: true,
          user_metadata: { full_name: name },
        });

        if (error) {
          console.error("[signup] admin.createUser falhou", {
            email: data.email,
            ...authErrorLog(error),
          });
          return { ok: false, message: signupErrorMessage(error) };
        }

        console.info("[signup] conta criada pela Admin API", {
          userId: created.user.id,
          email: created.user.email,
          confirmedAt: created.user.email_confirmed_at,
        });

        await ensureDefaultProfileAndRole(created.user.id, name);
        return { ok: true };
      } catch (error) {
        console.error("[signup] admin.createUser lançou exceção", {
          email: data.email,
          ...authErrorLog(error),
        });
        return { ok: false, message: signupErrorMessage(error) };
      }
    }

    // Alternativa sem service_role: signUp público. Só funciona com "Confirm email" desligado.
    const settings = await readAuthSettings(url, publishableKey);
    if (settings?.emailEnabled === false) {
      console.error("[signup] provedor de e-mail desativado no Supabase", { email: data.email });
      return {
        ok: false,
        message:
          "O cadastro por e-mail está desativado no Supabase. Ative em Authentication → Providers → Email.",
      };
    }
    if (settings?.signupDisabled === true) {
      console.error("[signup] cadastro de novos usuários desativado no Supabase", {
        email: data.email,
      });
      return { ok: false, message: "O cadastro de novos usuários está desativado no Supabase." };
    }
    if (settings?.autoConfirm === false) {
      console.error("[signup] signUp bloqueado: o projeto exige confirmação por e-mail", {
        email: data.email,
      });
      return { ok: false, message: CONFIRM_EMAIL_ON };
    }

    try {
      const client = createAuthClient(url, publishableKey);
      const { data: created, error } = await client.auth.signUp({
        email: data.email,
        password: data.password,
        options: { data: { full_name: name } },
      });

      if (error) {
        console.error("[signup] auth.signUp falhou", { email: data.email, ...authErrorLog(error) });
        return { ok: false, message: signupErrorMessage(error) };
      }

      if (!created.user || (created.user.identities?.length ?? 0) === 0) {
        console.error("[signup] auth.signUp não retornou usuário novo (e-mail já cadastrado)", {
          email: data.email,
        });
        return {
          ok: false,
          message:
            "Este e-mail já possui conta. Use “Esqueceu sua senha?” para recuperar o acesso.",
        };
      }

      if (!created.session) {
        console.error("[signup] conta criada sem sessão; confirmação de e-mail ativada", {
          userId: created.user.id,
          email: data.email,
        });
        return { ok: false, message: CONFIRM_EMAIL_ON };
      }

      // A conta já nasce ativa; descartamos a sessão para o usuário entrar manualmente.
      await client.auth.signOut();
      console.info("[signup] conta criada pelo signUp público", {
        userId: created.user.id,
        email: created.user.email,
        confirmedAt: created.user.email_confirmed_at,
      });
      return { ok: true };
    } catch (error) {
      console.error("[signup] signUp lançou exceção", {
        email: data.email,
        ...authErrorLog(error),
      });
      return { ok: false, message: signupErrorMessage(error) };
    }
  });
