import { describe, expect, it } from "bun:test";
import { validateNewPassword, validateSignup } from "./auth-rules";

describe("auth rules", () => {
  it("senha e confirmação precisam coincidir", () => {
    expect(validateNewPassword("12345678", "12345679")).toBe("As senhas não coincidem.");
    expect(validateNewPassword("12345678", "12345678")).toBeNull();
  });
  it("cadastro exige nome e e-mail válidos", () => {
    expect(validateSignup({ name: "", email: "a@b.co", password: "12345678", confirm: "12345678" })).toBeTruthy();
    expect(validateSignup({ name: "Ana", email: "ab.co", password: "12345678", confirm: "12345678" })).toBeTruthy();
    expect(validateSignup({ name: "Ana", email: "a@b.co", password: "12345678", confirm: "12345678" })).toBeNull();
  });
  it("recusa domínios de teste antes de chamar o Supabase", () => {
    expect(
      validateSignup({ name: "Ana", email: "ana@example.com", password: "12345678", confirm: "12345678" }),
    ).toContain("Domínios de teste");
  });
});
