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

export type AuthErrorKind =
  | "already_registered"
  | "email_rate_limit"
  | "email_hourly_limit"
  | "request_rate_limit"
  | "email_not_authorized"
  | "email_invalid"
  | "email_send_failed"
  | "email_not_confirmed"
  | "weak_password"
  | "provider_disabled"
  | "signup_disabled"
  | "profile_failed"
  | "role_failed"
  | "rls_failed"
  | "database_error"
  | "network"
  | "invalid_credentials"
  | "unknown";

export type AuthErrorInfo = {
  kind: AuthErrorKind;
  message: string;
  /** Segundos informados pelo próprio Supabase (ex.: "after 30 seconds"). */
  retryAfterSeconds?: number;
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

function parseRetryAfterSeconds(text: string): number | undefined {
  const match = text.match(/(?:after|in)\s+(\d+)\s*(?:seconds?|segundos?)/i);
  if (!match) return undefined;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return undefined;
  return Math.ceil(seconds);
}

function formatSeconds(seconds: number) {
  if (seconds < 60) return `${seconds} segundo${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minuto${minutes === 1 ? "" : "s"}`;
}

/** Objeto enxuto para logar no console sem expor senha/token. */
export function authErrorLog(error: unknown) {
  const e = asError(error);
  const text = errorText(e);
  const reasons = Array.isArray(e.reasons) ? e.reasons.map(String) : undefined;
  const retryAfterSeconds = parseRetryAfterSeconds(text);
  return {
    name: e.name ?? null,
    message: e.message ?? e.error_description ?? null,
    code: e.code ?? null,
    status: e.status ?? null,
    ...(retryAfterSeconds ? { retryAfterSeconds } : {}),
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

function isEmailSendFailure(e: ErrorLike, text: string) {
  return (
    e.code === "email_send_failed" ||
    /error sending (confirmation )?email|smtp|confirmation email/i.test(text)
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

/**
 * Separa os dois limites de e-mail do Supabase:
 * - `email_rate_limit`: janela curta por endereço (o próprio erro informa os segundos).
 * - `email_hourly_limit`: cota do serviço embutido (2 e-mails por hora por projeto).
 * Também reconhece o limite por IP (`over_request_rate_limit`).
 */
function rateLimitInfo(e: ErrorLike, text: string): AuthErrorInfo | null {
  const retryAfterSeconds = parseRetryAfterSeconds(text);
  const emailRateLimited =
    e.code === "over_email_send_rate_limit" ||
    /email rate limit|email.*rate limit/i.test(text) ||
    /for security purposes.*request this after/i.test(text);

  if (emailRateLimited) {
    if (retryAfterSeconds) {
      return {
        kind: "email_rate_limit",
        retryAfterSeconds,
        message: `Limite temporário de envio de e-mails atingido. Aguarde ${formatSeconds(
          retryAfterSeconds,
        )} antes de solicitar outro e-mail. Se você já solicitou este e-mail, verifique sua caixa de entrada e a pasta de spam.`,
      };
    }
    return {
      kind: "email_hourly_limit",
      message:
        "O limite de envio de e-mails do Supabase foi atingido. No serviço padrão, o limite é de 2 e-mails por hora por projeto; com SMTP próprio, vale o limite configurado no painel. Aguarde até uma hora ou peça ao administrador para revisar o SMTP e o limite de e-mails. Se você já solicitou este e-mail, verifique sua caixa de entrada antes de tentar novamente.",
    };
  }

  if (
    e.code === "over_request_rate_limit" ||
    e.status === 429 ||
    /too many requests|request rate limit/i.test(text)
  ) {
    return {
      kind: "request_rate_limit",
      ...(retryAfterSeconds ? { retryAfterSeconds } : {}),
      message: retryAfterSeconds
        ? `Limite temporário de tentativas atingido. Aguarde ${formatSeconds(
            retryAfterSeconds,
          )} antes de tentar novamente.`
        : "Limite temporário de tentativas atingido. Aguarde alguns minutos antes de tentar novamente.",
    };
  }

  return null;
}

function databaseFailureInfo(text: string): AuthErrorInfo {
  if (/NS_PROFILE_CREATE_FAILED|\bprofiles\b|perfil/i.test(text)) {
    return {
      kind: "profile_failed",
      message:
        "Sua conta não foi criada porque o perfil não pôde ser gerado no banco. Avise o administrador.",
    };
  }
  if (/NS_ROLE_ASSIGN_FAILED|\buser_roles\b|cargo inicial/i.test(text)) {
    return {
      kind: "role_failed",
      message:
        "Sua conta não foi criada porque o cargo inicial (Visualizador) não pôde ser atribuído. Avise o administrador.",
    };
  }
  if (/row-level security|permission denied|42501/i.test(text)) {
    return {
      kind: "rls_failed",
      message: "Falha de permissão (RLS) ao concluir o cadastro. Avise o administrador.",
    };
  }
  return {
    kind: "database_error",
    message: "Erro no banco ao criar o perfil ou atribuir o cargo inicial. Avise o administrador.",
  };
}

export function signupErrorInfo(error: unknown): AuthErrorInfo {
  const e = asError(error);
  const text = errorText(e);
  const lower = text.toLowerCase();

  if (isAlreadyRegistered(e, text)) {
    return {
      kind: "already_registered",
      message:
        "Este e-mail já possui conta. Entre com sua senha ou, se ainda não confirmou, use “Reenviar confirmação” na tela de login.",
    };
  }

  if (isUnauthorizedEmail(e)) {
    return {
      kind: "email_not_authorized",
      message:
        "O projeto está usando o envio de e-mail padrão do Supabase, que só entrega para membros da organização. Peça ao administrador para configurar um SMTP próprio.",
    };
  }

  if (isInvalidEmail(e)) {
    return {
      kind: "email_invalid",
      message:
        "O serviço de autenticação recusou este endereço de e-mail. Verifique se digitou corretamente. Se estiver correto, avise o administrador para revisar as configurações de e-mail do Supabase (SMTP).",
    };
  }

  if (
    e.code === "weak_password" ||
    /password.*(weak|short)|should be at least|senha.*fraca/i.test(text)
  ) {
    return { kind: "weak_password", message: weakPasswordMessage(e) };
  }

  const rateLimit = rateLimitInfo(e, text);
  if (rateLimit) return rateLimit;

  if (
    e.code === "email_provider_disabled" ||
    /email.*(provider|signups?).*(disabled|not enabled)/i.test(text)
  ) {
    return {
      kind: "provider_disabled",
      message: "O cadastro por e-mail está desativado no momento. Avise o administrador.",
    };
  }

  if (e.code === "signup_disabled" || /signups?.*disabled/i.test(text)) {
    return {
      kind: "signup_disabled",
      message: "O cadastro de novos usuários está desativado no momento.",
    };
  }

  if (e.code === "email_not_confirmed" || /email not confirmed/i.test(text)) {
    return {
      kind: "email_not_confirmed",
      message:
        "Esta conta já existe, mas o e-mail ainda não foi confirmado. Confirme pelo link enviado ou reenvie a confirmação na tela de login.",
    };
  }

  if (isEmailSendFailure(e, text)) {
    return {
      kind: "email_send_failed",
      message:
        "A conta não foi criada porque o e-mail de confirmação não pôde ser enviado. Avise o administrador para configurar o SMTP do Supabase.",
    };
  }

  if (
    e.code === "unexpected_failure" ||
    /database error saving new user|error creating user|NS_PROFILE|NS_ROLE|row-level security|permission denied/i.test(
      text,
    )
  ) {
    return databaseFailureInfo(text);
  }

  if (isNetworkFailure(e, text) || lower === "failed to fetch") {
    return {
      kind: "network",
      message: "Falha de conexão com o servidor. Verifique sua internet e tente novamente.",
    };
  }

  return { kind: "unknown", message: "Não foi possível criar a conta. Tente novamente." };
}

export function signupErrorMessage(error: unknown): string {
  return signupErrorInfo(error).message;
}

export function loginErrorInfo(error: unknown): AuthErrorInfo {
  // Erros lançados pelo próprio app (ex.: "Acesso não autorizado") não são do Supabase.
  if (!isAuthError(error)) {
    return {
      kind: "unknown",
      message:
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível entrar. Tente novamente.",
    };
  }

  const e = asError(error);
  const text = errorText(e);

  if (e.code === "email_not_confirmed" || /email not confirmed/i.test(text)) {
    return {
      kind: "email_not_confirmed",
      message:
        "E-mail ainda não confirmado. Confirme o link enviado ou reenvie a confirmação abaixo.",
    };
  }

  const rateLimit = rateLimitInfo(e, text);
  if (rateLimit) return rateLimit;

  if (e.code === "email_provider_disabled" || /email.*provider.*disabled/i.test(text)) {
    return {
      kind: "provider_disabled",
      message: "O login por e-mail está desativado no Supabase.",
    };
  }

  if (isInvalidEmail(e)) {
    return {
      kind: "email_invalid",
      message:
        "O serviço de autenticação recusou este endereço de e-mail. Verifique se digitou corretamente.",
    };
  }

  if (
    e.code === "invalid_credentials" ||
    /invalid login credentials|invalid grant|user not found/i.test(text)
  ) {
    return { kind: "invalid_credentials", message: "E-mail ou senha inválidos." };
  }

  if (isNetworkFailure(e, text)) {
    return {
      kind: "network",
      message: "Falha de conexão com o servidor. Verifique sua internet e tente novamente.",
    };
  }

  return { kind: "unknown", message: "Não foi possível entrar. Tente novamente." };
}

export function loginErrorMessage(error: unknown): string {
  return loginErrorInfo(error).message;
}

export function resendConfirmationErrorInfo(error: unknown): AuthErrorInfo {
  const e = asError(error);
  const text = errorText(e);

  const rateLimit = rateLimitInfo(e, text);
  if (rateLimit) return rateLimit;

  if (isUnauthorizedEmail(e)) {
    return {
      kind: "email_not_authorized",
      message:
        "O projeto está usando o envio de e-mail padrão do Supabase, que só entrega para membros da organização. Peça ao administrador para configurar um SMTP próprio.",
    };
  }

  if (isInvalidEmail(e)) {
    return {
      kind: "email_invalid",
      message:
        "O serviço de autenticação recusou este endereço de e-mail. Verifique se digitou corretamente.",
    };
  }

  if (/already confirmed|email already confirmed/i.test(text)) {
    return {
      kind: "email_not_confirmed",
      message: "Este e-mail já foi confirmado. Tente entrar com sua senha.",
    };
  }

  if (isEmailSendFailure(e, text)) {
    return {
      kind: "email_send_failed",
      message:
        "Não foi possível enviar o e-mail de confirmação agora. Avise o administrador para conferir o SMTP do Supabase.",
    };
  }

  if (isNetworkFailure(e, text)) {
    return {
      kind: "network",
      message: "Falha de conexão com o servidor. Verifique sua internet e tente novamente.",
    };
  }

  return {
    kind: "unknown",
    message: "Não foi possível reenviar o e-mail agora. Tente novamente em instantes.",
  };
}

export function resendConfirmationErrorMessage(error: unknown): string {
  return resendConfirmationErrorInfo(error).message;
}

export function passwordResetErrorInfo(error: unknown): AuthErrorInfo {
  const e = asError(error);
  const text = errorText(e);

  const rateLimit = rateLimitInfo(e, text);
  if (rateLimit) return rateLimit;

  if (isUnauthorizedEmail(e)) {
    return {
      kind: "email_not_authorized",
      message:
        "O projeto está usando o envio de e-mail padrão do Supabase, que só entrega para membros da organização. Peça ao administrador para configurar um SMTP próprio.",
    };
  }

  if (isInvalidEmail(e)) {
    return {
      kind: "email_invalid",
      message:
        "O serviço de autenticação recusou este endereço de e-mail. Verifique se digitou corretamente.",
    };
  }

  if (isEmailSendFailure(e, text)) {
    return {
      kind: "email_send_failed",
      message:
        "Não foi possível enviar o e-mail de recuperação agora. Avise o administrador para conferir o SMTP do Supabase.",
    };
  }

  if (isNetworkFailure(e, text)) {
    return {
      kind: "network",
      message: "Falha de conexão com o servidor. Verifique sua internet e tente novamente.",
    };
  }

  return {
    kind: "unknown",
    message: "Não foi possível enviar o e-mail de recuperação agora. Tente novamente em instantes.",
  };
}

export function passwordResetErrorMessage(error: unknown): string {
  return passwordResetErrorInfo(error).message;
}
