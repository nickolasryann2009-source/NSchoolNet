import { Link, createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";

import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Field } from "@/components/netschool/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorLog, passwordResetErrorInfo } from "@/lib/auth-errors";
import {
  EMAIL_CONFIRMATION_COOLDOWN_SECONDS,
  cooldownSecondsForAuthError,
  formatCooldown,
  readEmailCooldown,
} from "@/lib/email-cooldown";
import { useEmailCooldown } from "@/hooks/use-email-cooldown";

export const Route = createFileRoute("/esqueci-senha")({
  head: () => ({
    meta: [
      { title: "Recuperar senha — School Cables Connect" },
      { name: "description", content: "Recuperação de senha." },
    ],
  }),
  component: EsqueciSenha,
});

function EsqueciSenha() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const cooldown = useEmailCooldown(email);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const value = String(new FormData(event.currentTarget).get("email") ?? "")
      .trim()
      .toLowerCase();
    setEmail(value);
    setError("");

    if (!value) {
      setError("Informe seu e-mail.");
      return;
    }

    const remaining = Math.max(cooldown.remaining, readEmailCooldown(value));
    if (remaining > 0) {
      setError(`Aguarde ${formatCooldown(remaining)} antes de solicitar outro link.`);
      return;
    }

    inFlight.current = true;
    setLoading(true);
    try {
      // Uma única solicitação por tentativa, sem retry automático.
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(value, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) {
        const info = passwordResetErrorInfo(resetError);
        console.warn("[esqueci-senha] recuperação recusada:", {
          email: value,
          ...authErrorLog(resetError),
        });
        setError(info.message);
        const seconds = cooldownSecondsForAuthError(info);
        if (seconds > 0) cooldown.start(seconds, value);
        return;
      }
      setSent(true);
      cooldown.start(EMAIL_CONFIRMATION_COOLDOWN_SECONDS, value);
    } catch (error) {
      const info = passwordResetErrorInfo(error);
      console.error("[esqueci-senha] falha inesperada ao solicitar recuperação:", {
        email: value,
        ...authErrorLog(error),
      });
      setError(info.message);
      const seconds = cooldownSecondsForAuthError(info);
      if (seconds > 0) cooldown.start(seconds, value);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Recuperar senha"
      subtitle="Enviaremos um link para você criar uma nova senha."
    >
      {sent ? (
        <div className="space-y-4">
          <p
            role="status"
            className="rounded-lg border border-border bg-card p-4 text-sm text-foreground"
          >
            Se este e-mail estiver cadastrado, você receberá um link em instantes. Verifique também
            a caixa de spam.
          </p>
          <p className="text-center text-sm text-muted-foreground">
            Para evitar bloqueios, aguarde alguns minutos antes de solicitar outro link.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field id="email" label="E-mail">
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="h-11 bg-card"
              disabled={loading}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button
            type="submit"
            disabled={loading || cooldown.remaining > 0}
            className="h-11 w-full"
          >
            {loading
              ? "Enviando..."
              : cooldown.remaining > 0
                ? `Aguarde ${formatCooldown(cooldown.remaining)}`
                : "Enviar link"}
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="text-primary hover:underline">
          Voltar ao login
        </Link>
      </p>
    </AuthLayout>
  );
}
