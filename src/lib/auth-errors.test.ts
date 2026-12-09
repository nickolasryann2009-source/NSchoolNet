import { describe, expect, it } from "bun:test";

import {
  loginErrorInfo,
  loginErrorMessage,
  passwordResetErrorInfo,
  resendConfirmationErrorInfo,
  resendConfirmationErrorMessage,
  signupErrorInfo,
  signupErrorMessage,
} from "./auth-errors";

describe("mensagens de erro do cadastro", () => {
  it("diferencia e-mail inválido recusado pelo Supabase", () => {
    const message = signupErrorMessage({
      code: "email_address_invalid",
      message: 'Email address "nada@gmail.com" is invalid',
    });
    expect(message).toContain("recusou este endereço");
  });

  it("diferencia e-mail já cadastrado", () => {
    expect(signupErrorMessage({ code: "email_exists" })).toContain("já possui conta");
    expect(signupErrorMessage({ message: "User already registered" })).toContain("já possui conta");
  });

  it("diferencia senha fraca e informa o motivo", () => {
    expect(signupErrorMessage({ code: "weak_password", reasons: ["pwned"] })).toContain(
      "vazamentos",
    );
    expect(signupErrorMessage({ code: "weak_password", reasons: ["characters"] })).toContain(
      "letras e números",
    );
  });

  it("diferencia falha ao criar perfil e ao atribuir cargo", () => {
    expect(
      signupErrorInfo({ code: "unexpected_failure", message: "NS_PROFILE_CREATE_FAILED" }),
    ).toMatchObject({ kind: "profile_failed" });
    expect(
      signupErrorInfo({ code: "unexpected_failure", message: "NS_ROLE_ASSIGN_FAILED" }),
    ).toMatchObject({ kind: "role_failed" });
  });

  it("diferencia violação de RLS", () => {
    expect(
      signupErrorInfo({ code: "unexpected_failure", message: "row-level security policy" }),
    ).toMatchObject({ kind: "rls_failed" });
  });

  it("diferencia erro de comunicação", () => {
    expect(
      signupErrorMessage({ name: "AuthRetryableFetchError", message: "Failed to fetch" }),
    ).toContain("conexão");
  });

  it("identifica a janela curta de reenvio usando os segundos do Supabase", () => {
    const info = signupErrorInfo({
      code: "over_email_send_rate_limit",
      message: "For security purposes, you can only request this after 30 seconds.",
    });
    expect(info.kind).toBe("email_rate_limit");
    expect(info.retryAfterSeconds).toBe(30);
    expect(info.message).toContain("30 segundos");
  });

  it("identifica a cota do serviço de e-mail embutido sem inventar segundos", () => {
    const info = signupErrorInfo({
      code: "over_email_send_rate_limit",
      message: "email rate limit exceeded",
    });
    expect(info.kind).toBe("email_hourly_limit");
    expect(info.retryAfterSeconds).toBeUndefined();
    expect(info.message).toContain("2 e-mails por hora");
    expect(info.message).toContain("SMTP próprio");
  });

  it("identifica o limite por IP separadamente", () => {
    const info = signupErrorInfo({ code: "over_request_rate_limit" });
    expect(info.kind).toBe("request_rate_limit");
    expect(info.message).toContain("Limite temporário");
  });

  it("explica a limitação do SMTP padrão do Supabase", () => {
    expect(
      signupErrorMessage({
        code: "email_address_not_authorized",
        message: "Email sending is not allowed for this address",
      }),
    ).toContain("SMTP próprio");
  });
});

describe("mensagens de erro do login", () => {
  it("pede confirmação quando o e-mail ainda não foi confirmado", () => {
    expect(loginErrorMessage({ code: "email_not_confirmed" })).toContain("não confirmado");
  });

  it("não revela se o e-mail existe", () => {
    expect(loginErrorMessage({ code: "invalid_credentials" })).toBe("E-mail ou senha inválidos.");
  });

  it("diferencia bloqueio temporário por IP", () => {
    expect(loginErrorInfo({ code: "over_request_rate_limit" }).kind).toBe("request_rate_limit");
  });
});

describe("mensagens de erro do reenvio de confirmação", () => {
  it("explica a limitação do SMTP padrão", () => {
    expect(
      resendConfirmationErrorMessage({
        code: "email_address_not_authorized",
        message: "Email sending is not allowed for this address",
      }),
    ).toContain("SMTP próprio");
  });

  it("pede espera em caso de limite e devolve os segundos", () => {
    const info = resendConfirmationErrorInfo({
      code: "over_email_send_rate_limit",
      message: "For security purposes, you can only request this after 23 seconds.",
    });
    expect(info.kind).toBe("email_rate_limit");
    expect(info.retryAfterSeconds).toBe(23);
    expect(info.message).toContain("23 segundos");
  });

  it("diferencia a cota horária do serviço embutido", () => {
    const info = resendConfirmationErrorInfo({
      code: "over_email_send_rate_limit",
      message: "email rate limit exceeded",
    });
    expect(info.kind).toBe("email_hourly_limit");
    expect(info.message).toContain("2 e-mails por hora");
  });
});

describe("mensagens de erro da recuperação de senha", () => {
  it("não trata falha de SMTP como sucesso", () => {
    const info = passwordResetErrorInfo({
      code: "email_send_failed",
      message: "Error sending recovery email",
    });
    expect(info.kind).toBe("email_send_failed");
    expect(info.message).toContain("SMTP");
  });

  it("respeita o limite de e-mail", () => {
    expect(
      passwordResetErrorInfo({
        code: "over_email_send_rate_limit",
        message: "For security purposes, you can only request this after 45 seconds.",
      }),
    ).toMatchObject({ kind: "email_rate_limit", retryAfterSeconds: 45 });
  });
});
