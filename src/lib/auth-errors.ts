// Traduz erros do Supabase Auth/PostgREST para mensagens em português.
// O erro real NUNCA é descartado: use authErrorLog() junto do console.error.
type ErrorLike = {
  name?: string;
  message?: string;
  code?: string;
  status?: number;
  error_description?: string;
  reasons?: string[];
  __isAuthError?: boolean;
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

function errorText(error: ErrorLike) {
  return `${error.message ?? ""} ${error.error_description ?? ""}`.trim();
}

/** Objeto enxuto para logar no console sem expor senha/token. */
export function authErrorLog(error: unknown) {
  const e = asError(error);
  const reasons = Array.isArray(e.reasons) ? e.reasons.map(String) : undefined;
  return {
    name: e.name ?? null,
    message: e.message ?? e.error_description ?? null,
    code: e.code ?? null,
    status: e.status ?? null,
    ...(reasons && reasons.length ? { reasons } : {}),
  };
}

function isAlreadyRegistered(e: ErrorLike, text: string) {
  return (
    e.code === "email_exists" ||
    e.code === "user_already_exists" ||
    /already (been )?registered|already exists|user already|email address is already/i.test(text)
  );
}

function isInvalidEmail(e: ErrorLike) {
  return e.code === "email_address_invalid" || /email address .* is invalid/i.test(errorText(e));
}

function isUnauthorizedEmail(e: ErrorLike) {
  return (
    e.code === "email_address_not_authorized" ||
    /email sending is not allowed|not authorized/i.test(errorText(e))
  );
}

function isRateLimited(e: ErrorLike, text: string) {
  return (
    e.code === "over_email_send_rate_limit" ||
    e.code === "over_request_rate_limit" ||
    /rate limit|too many requests|for security purposes/i.test(text)
  );
}

function isNetworkFailure(e: ErrorLike, text: string) {
  return (
    /failed to fetch|network ?error|fetch failed|load failed/i.test(text) ||
    e.name === "AuthRetryableFetchError"
  );
}

function weakPasswordMessage(error: ErrorLike) {
  const reasons = (error.reasons ?? []).map((reason) => String(reason).toLowerCase());
  if (reasons.includes("pwned")) {
    return "Esta senha apareceu em vazamentos públicos de dados. Escolha outra senha.";
  }
  if (reasons.includes("characters")) {
    return "A senha precisa combinar letras e números.";
  }
  if (reasons.includes("length")) {
    return "A senha deve ter pelo menos 8 caracteres.";
  }
  return "A senha não atende aos requisitos de segurança. Use pelo menos 8 caracteres, combinando letras e números.";
}

function databaseFailureMessage(text: string) {
  if (/NS_PROFILE_CREATE_FAILED|\bprofiles\b|perfil/i.test(text)) {
    return "Sua conta não foi criada porque o perfil não pôde ser gerado no banco. Avise o administrador.";
  }
  if (/NS_ROLE_ASSIGN_FAILED|\buser_roles\b|cargo inicial/i.test(text)) {
    return "Sua conta não foi criada porque o cargo inicial não pôde ser atribuído. Avise o administrador.";
  }
  if (/row-level security|permission denied|42501/i.test(text)) {
    return "Falha de permissão (RLS) ao concluir o cadastro. Avise o administrador.";
  }
  return "Erro no banco ao concluir o cadastro. Avise o administrador.";
}

export function signupErrorMessage(error: unknown): string {
  const e = asError(error);
  const text = errorText(e);
  const lower = text.toLowerCase();

  if (isAlreadyRegistered(e, text)) {
    return "Este e-mail já possui conta. Se ainda não confirmou o e-mail, reenvie a confirmação na tela de login.";
  }

  if (isUnauthorizedEmail(e)) {
    return "O projeto está usando o envio de e-mail padrão do Supabase, que só entrega para membros da organização. Peça ao administrador para configurar um SMTP próprio.";
  }

  if (isInvalidEmail(e)) {
    return "O serviço de autenticação recusou este endereço de e-mail. Verifique se digitou corretamente. Se estiver correto, tente novamente em instantes; se persistir, avise o administrador para revisar as configurações de e-mail do Supabase (SMTP).";
  }

  if (e.code === "weak_password" || /password.*(weak|short)|should be at least|senha.*fraca/i.test(text)) {
    return weakPasswordMessage(e);
  }

  if (isRateLimited(e, text)) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }

  if (
    e.code === "email_provider_disabled" ||
    /email.*(provider|signups?).*(disabled|not enabled)/i.test(text)
  ) {
    return "O cadastro por e-mail está desativado no momento. Avise o administrador.";
  }

  if (e.code === "signup_disabled" || /signups?.*disabled/i.test(text)) {
    return "O cadastro de novos usuários está desativado no momento.";
  }

  if (e.code === "email_not_confirmed" || /email not confirmed/i.test(text)) {
    return "Esta conta já existe, mas o e-mail ainda não foi confirmado. Confirme pelo link enviado ou reenvie a confirmação na tela de login.";
  }

  if (
    e.code === "email_send_failed" ||
    /error sending confirmation email|smtp|confirmation email/i.test(text)
  ) {
    return "A conta não foi criada porque o e-mail de confirmação não pôde ser enviado. Avise o administrador para configurar o SMTP do Supabase.";
  }

  if (
    e.code === "unexpected_failure" ||
    /database error saving new user|error creating user|NS_PROFILE|NS_ROLE|row-level security|permission denied/i.test(
      text,
    )
  ) {
    return databaseFailureMessage(text);
  }

  if (isNetworkFailure(e, text) || lower === "failed to fetch") {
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
  const text = errorText(e);

  if (e.code === "email_not_confirmed" || /email not confirmed/i.test(text)) {
    return "E-mail ainda não confirmado. Confirme pelo link enviado ou reenvie a confirmação abaixo.";
  }

  if (isRateLimited(e, text)) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }

  if (e.code === "email_provider_disabled" || /email.*provider.*disabled/i.test(text)) {
    return "O login por e-mail está desativado no Supabase.";
  }

  if (isInvalidEmail(e)) {
    return "O serviço de autenticação recusou este endereço de e-mail. Verifique se digitou corretamente.";
  }

  if (
    e.code === "invalid_credentials" ||
    /invalid login credentials|invalid grant|user not found/i.test(text)
  ) {
    return "E-mail ou senha inválidos.";
  }

  if (isNetworkFailure(e, text)) {
    return "Falha de conexão com o servidor. Verifique sua internet e tente novamente.";
  }

  return "Não foi possível entrar. Tente novamente.";
}

export function resendConfirmationErrorMessage(error: unknown): string {
  const e = asError(error);
  const text = errorText(e);

  if (isRateLimited(e, text)) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }

  if (isUnauthorizedEmail(e)) {
    return "O projeto está usando o envio de e-mail padrão do Supabase, que só entrega para membros da organização. Peça ao administrador para configurar um SMTP próprio.";
  }

  if (isInvalidEmail(e)) {
    return "O serviço de autenticação recusou este endereço de e-mail. Verifique se digitou corretamente.";
  }

  if (/error sending confirmation email|smtp|confirmation email/i.test(text)) {
    return "Não foi possível enviar o e-mail de confirmação agora. Avise o administrador para conferir o SMTP do Supabase.";
  }

  if (isNetworkFailure(e, text)) {
    return "Falha de conexão com o servidor. Verifique sua internet e tente novamente.";
  }

  return "Não foi possível reenviar o e-mail agora. Tente novamente em instantes.";
}
