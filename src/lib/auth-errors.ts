// Traduz erros do Supabase Auth/PostgREST para mensagens em português.
// O erro real NUNCA é descartado: use authErrorLog() junto do console.error.
type ErrorLike = {
  name?: string;
  message?: string;
  code?: string;
  status?: number;
  error_description?: string;
};

function asError(error: unknown): ErrorLike {
  if (typeof error === "string") return { message: error };
  if (error && typeof error === "object") return error as ErrorLike;
  return { message: String(error ?? "") };
}

function isAuthError(error: unknown) {
  const e = error as (ErrorLike & { __isAuthError?: boolean }) | null;
  return Boolean(e && (e.__isAuthError || e.status !== undefined || e.code !== undefined));
}

/** Objeto enxuto para logar no console sem expor senha/token. */
export function authErrorLog(error: unknown) {
  const e = asError(error);
  return {
    name: e.name ?? null,
    message: e.message ?? e.error_description ?? null,
    code: e.code ?? null,
    status: e.status ?? null,
  };
}

export function signupErrorMessage(error: unknown): string {
  const e = asError(error);
  const code = String(e.code ?? "");
  const message = `${e.message ?? ""} ${e.error_description ?? ""}`.trim();
  const lower = message.toLowerCase();

  if (
    code === "email_exists" ||
    code === "user_already_exists" ||
    /already (been )?registered|already exists|user already|email address is already/i.test(message)
  ) {
    return "Este e-mail já possui conta. Use “Esqueceu sua senha?” para recuperar o acesso.";
  }

  if (
    code === "weak_password" ||
    /password.*(weak|short)|should be at least|senha.*fraca/i.test(message)
  ) {
    return "A senha é muito fraca. Use pelo menos 8 caracteres, combinando letras e números.";
  }

  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    /rate limit|too many requests|for security purposes/i.test(message)
  ) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }

  if (
    code === "email_provider_disabled" ||
    /email.*(provider|signups?).*(disabled|not enabled)/i.test(message)
  ) {
    return "O cadastro por e-mail está desativado no momento. Avise o administrador.";
  }

  if (code === "signup_disabled" || /signups?.*disabled/i.test(message)) {
    return "O cadastro de novos usuários está desativado no momento.";
  }

  // Não deveria ocorrer no fluxo via admin.createUser (email_confirm: true),
  // mas fica como proteção caso a configuração do projeto mude.
  if (code === "email_not_confirmed" || /email not confirmed/i.test(message)) {
    return "A conta foi criada, mas ainda precisa ser ativada. Avise o administrador.";
  }

  if (/error sending confirmation email|smtp|confirmation email/i.test(message)) {
    return "Não foi possível concluir o cadastro agora. Tente novamente em instantes.";
  }

  if (/database error saving new user|error creating user/i.test(message)) {
    return "Erro no banco ao concluir o cadastro. Verifique o gatilho que cria o perfil no Supabase.";
  }

  if (
    lower.includes("failed to fetch") ||
    lower.includes("network") ||
    e.name === "AuthRetryableFetchError"
  ) {
    return "Falha de conexão com o servidor. Verifique sua internet e tente novamente.";
  }

  return "Não foi possível criar a conta. Tente novamente.";
}

export function loginErrorMessage(error: unknown): string {
  // Erros lançados pelo próprio app (ex.: "Acesso não autorizado") não são do Supabase.
  if (!isAuthError(error)) {
    return error instanceof Error && error.message
      ? error.message
      : "Não foi possível entrar. Tente novamente.";
  }

  const e = asError(error);
  const code = String(e.code ?? "");
  const message = `${e.message ?? ""} ${e.error_description ?? ""}`.trim();

  if (code === "email_not_confirmed" || /email not confirmed/i.test(message)) {
    return "E-mail ainda não confirmado. Peça ao administrador para ativar a conta.";
  }

  if (
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    /rate limit|too many requests|for security purposes/i.test(message)
  ) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }

  if (code === "email_provider_disabled" || /email.*provider.*disabled/i.test(message)) {
    return "O login por e-mail está desativado no Supabase.";
  }

  if (
    code === "invalid_credentials" ||
    /invalid login credentials|invalid grant|user not found/i.test(message)
  ) {
    return "E-mail ou senha inválidos.";
  }

  return "Não foi possível entrar. Tente novamente.";
}
