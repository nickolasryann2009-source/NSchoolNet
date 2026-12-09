import { describe, expect, it } from "bun:test";

import {
  EMAIL_HOURLY_LIMIT_COOLDOWN_SECONDS,
  REQUEST_RATE_LIMIT_COOLDOWN_SECONDS,
  clearEmailCooldown,
  cooldownSecondsForAuthError,
  formatCooldown,
  readEmailCooldown,
  startEmailCooldown,
  type CooldownStorage,
} from "./email-cooldown";

class MemoryStorage implements CooldownStorage {
  private values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

describe("cooldown de e-mail", () => {
  it("grava e conta os segundos restantes", () => {
    const storage = new MemoryStorage();
    expect(startEmailCooldown("Ana@Exemplo.com ", 60, 1_000, storage)).toBe(60);
    expect(readEmailCooldown("ana@exemplo.com", 1_000, storage)).toBe(60);
    expect(readEmailCooldown("ana@exemplo.com", 31_000, storage)).toBe(30);
  });

  it("expira sozinho e não bloqueia outro endereço", () => {
    const storage = new MemoryStorage();
    startEmailCooldown("ana@exemplo.com", 60, 1_000, storage);
    expect(readEmailCooldown("ana@exemplo.com", 61_000, storage)).toBe(0);
    expect(readEmailCooldown("bia@exemplo.com", 1_000, storage)).toBe(0);
  });

  it("pode ser limpo manualmente", () => {
    const storage = new MemoryStorage();
    startEmailCooldown("ana@exemplo.com", 60, 1_000, storage);
    clearEmailCooldown("ana@exemplo.com", storage);
    expect(readEmailCooldown("ana@exemplo.com", 1_000, storage)).toBe(0);
  });
});

describe("cooldown recomendado por tipo de erro", () => {
  it("usa os segundos informados pelo Supabase", () => {
    expect(
      cooldownSecondsForAuthError({ kind: "email_rate_limit", message: "", retryAfterSeconds: 23 }),
    ).toBe(23);
  });

  it("usa a cota horária documentada do serviço embutido", () => {
    expect(cooldownSecondsForAuthError({ kind: "email_hourly_limit", message: "" })).toBe(
      EMAIL_HOURLY_LIMIT_COOLDOWN_SECONDS,
    );
  });

  it("usa a janela de 5 minutos do limite por IP", () => {
    expect(cooldownSecondsForAuthError({ kind: "request_rate_limit", message: "" })).toBe(
      REQUEST_RATE_LIMIT_COOLDOWN_SECONDS,
    );
  });

  it("não bloqueia erros que não são de limite", () => {
    expect(cooldownSecondsForAuthError({ kind: "network", message: "" })).toBe(0);
  });

  it("formata segundos e minutos para o botão", () => {
    expect(formatCooldown(45)).toBe("45s");
    expect(formatCooldown(90)).toBe("2 min");
    expect(formatCooldown(3600)).toBe("60 min");
  });
});
