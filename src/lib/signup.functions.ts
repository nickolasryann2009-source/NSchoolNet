import { createServerFn } from "@tanstack/react-start";

import { validateSignup } from "@/lib/auth-rules";

type SignupInput = { name: string; email: string; password: string; confirm: string };

export type SignupResult = { ok: true } | { ok: false; message: string };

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

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.name.trim() },
    });

    if (error) {
      if (error.code === "email_exists" || /already|registered|exists/i.test(error.message)) {
        return { ok: false, message: "Este e-mail já possui conta." };
      }
      console.error(
        "[signup] não foi possível criar a conta:",
        error.code ?? error.status ?? error.message,
      );
      return { ok: false, message: "Não foi possível criar a conta. Tente novamente." };
    }

    return { ok: true };
  });
