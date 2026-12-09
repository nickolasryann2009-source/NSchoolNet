import { describe, expect, it } from "bun:test";

import {
  loginErrorMessage,
  resendConfirmationErrorMessage,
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
      signupErrorMessage({ code: "unexpected_failure", message: "NS_PROFILE_CREATE_FAILED" }),
    ).toContain("perfil");
    expect(
      signupErrorMessage({ code: "unexpected_failure", message: "NS_ROLE_ASSIGN_FAILED" }),
    ).toContain("cargo inicial");
  });

  it("diferencia violação de RLS", () => {
    expect(
      signupErrorMessage({ code: "unexpected_failure", message: "row-level security policy" }),
    ).toContain("permissão");
  });

  it("diferencia erro de comunicação", () => {
    expect(signupErrorMessage({ name: "AuthRetryableFetchError", message: "Failed to fetch" }))
      .toContain("conexão");
  });

  it("diferencia limite de envio de e-mail", () => {
    expect(
      signupErrorMessage({ code: "over_email_send_rate_limit", message: "For security purposes" }),
    ).toContain("Muitas tentativas");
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

  it("pede espera em caso de limite", () => {
    expect(
      resendConfirmationErrorMessage({ code: "over_email_send_rate_limit" }),
    ).toContain("Aguarde");
  });
});
