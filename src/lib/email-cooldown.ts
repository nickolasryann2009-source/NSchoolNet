// Evita reenvios repetidos de e-mails de autenticação no mesmo navegador.
// O Supabase já limita esses envios no servidor; este cooldown é apenas uma
// proteção de UX para não chegar ao 429 por cliques repetidos.
import type { AuthErrorInfo } from "./auth-errors";

export const EMAIL_CONFIRMATION_COOLDOWN_SECONDS = 60;
export const EMAIL_HOURLY_LIMIT_COOLDOWN_SECONDS = 60 * 60;
export const REQUEST_RATE_LIMIT_COOLDOWN_SECONDS = 5 * 60;

const STORAGE_PREFIX = "ns:email-cooldown:";

export type CooldownStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function keyFor(email: string) {
  return STORAGE_PREFIX + email.trim().toLowerCase();
}

function browserStorage(): CooldownStorage | null {
  if (typeof window === "undefined") return null;
  try {
    const storage = window.localStorage;
    // Storage bloqueado/cheio não pode quebrar o cadastro.
    storage.getItem("__ns_cooldown_probe__");
    return storage;
  } catch {
    return null;
  }
}

/** Segundos restantes de cooldown para o e-mail (0 quando liberado). */
export function readEmailCooldown(
  email: string,
  now = Date.now(),
  storage = browserStorage(),
): number {
  if (!email || !storage) return 0;
  const key = keyFor(email);
  try {
    const until = Number(storage.getItem(key) ?? 0);
    if (!Number.isFinite(until) || until <= now) {
      if (until) storage.removeItem(key);
      return 0;
    }
    return Math.max(1, Math.ceil((until - now) / 1000));
  } catch {
    return 0;
  }
}

/** Grava o cooldown e devolve os segundos efetivamente aplicados. */
export function startEmailCooldown(
  email: string,
  seconds: number,
  now = Date.now(),
  storage = browserStorage(),
): number {
  if (!email || !Number.isFinite(seconds) || seconds <= 0) return 0;
  const until = now + Math.ceil(seconds) * 1000;
  try {
    storage?.setItem(keyFor(email), String(until));
  } catch {
    // Sem storage, o bloqueio em memória do componente continua valendo.
  }
  return Math.ceil(seconds);
}

export function clearEmailCooldown(email: string, storage = browserStorage()) {
  if (!email || !storage) return;
  try {
    storage.removeItem(keyFor(email));
  } catch {
    // Ignora storage bloqueado.
  }
}

/**
 * Cooldown recomendado a partir da resposta do Supabase.
 * Só usa valores documentados: janela de 60 s por e-mail, cota de 2/h do
 * serviço embutido e 30 cadastros/5 min por IP.
 */
export function cooldownSecondsForAuthError(info: AuthErrorInfo): number {
  if (info.retryAfterSeconds && info.retryAfterSeconds > 0) return info.retryAfterSeconds;
  if (info.kind === "email_hourly_limit") return EMAIL_HOURLY_LIMIT_COOLDOWN_SECONDS;
  if (info.kind === "request_rate_limit") return REQUEST_RATE_LIMIT_COOLDOWN_SECONDS;
  return 0;
}

/** Texto curto para botões: "45s" ou "12 min". */
export function formatCooldown(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.ceil(seconds / 60)} min`;
}
