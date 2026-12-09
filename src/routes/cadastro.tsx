import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";

import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Field } from "@/components/netschool/AuthLayout";
import { PasswordInput } from "@/components/netschool/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  authErrorLog,
  resendConfirmationErrorInfo,
  signupErrorInfo,
  type AuthErrorInfo,
} from "@/lib/auth-errors";
import { validateSignup } from "@/lib/auth-rules";
import {
  EMAIL_CONFIRMATION_COOLDOWN_SECONDS,
  cooldownSecondsForAuthError,
  formatCooldown,
  readEmailCooldown,
} from "@/lib/email-cooldown";
import { useEmailCooldown } from "@/hooks/use-email-cooldown";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [
      { title: "Criar conta — School Cables Connect" },
      { name: "description", content: "Cadastro de usuário." },
    ],
  }),
  component: Cadastro,
});

type ResendState = "idle" | "sending" | "sent";

function redirectToLogin() {
  return `${window.location.origin}/login`;
}

function Cadastro() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formEmail, setFormEmail] = useState("");
  const [error, setError] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [resendState, setResendState] = useState<ResendState>("idle");
  const [resendError, setResendError] = useState("");
  const signupInFlight = useRef(false);
  const resendInFlight = useRef(false);
  const signupCooldown = useEmailCooldown(formEmail);
  const resendCooldown = useEmailCooldown(pendingEmail);

  function applySignupCooldown(info: AuthErrorInfo, email: string) {
    const seconds = cooldownSecondsForAuthError(info);
    if (seconds > 0) signupCooldown.start(seconds, email);
  }

  function applyResendCooldown(info: AuthErrorInfo, email: string) {
    const seconds = cooldownSecondsForAuthError(info);
    if (seconds > 0) resendCooldown.start(seconds, email);
  }

  async function resendConfirmation(email: string) {
    if (resendInFlight.current || resendCooldown.remaining > 0 || readEmailCooldown(email) > 0) {
      return;
    }
    resendInFlight.current = true;
    setResendState("sending");
    setResendError("");
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: redirectToLogin() },
      });
      if (resendError) {
        const info = resendConfirmationErrorInfo(resendError);
        console.warn("[cadastro] reenvio de confirmação recusado:", {
          email,
          ...authErrorLog(resendError),
        });
        setResendState("idle");
        setResendError(info.message);
        applyResendCooldown(info, email);
        return;
      }
      setResendState("sent");
      resendCooldown.start(EMAIL_CONFIRMATION_COOLDOWN_SECONDS, email);
    } catch (error) {
      const info = resendConfirmationErrorInfo(error);
      console.error("[cadastro] falha inesperada ao reenviar confirmação:", {
        email,
        ...authErrorLog(error),
      });
      setResendState("idle");
      setResendError(info.message);
      applyResendCooldown(info, email);
    } finally {
      resendInFlight.current = false;
    }
  }

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Trava síncrona: mesmo que dois eventos de submit cheguem antes do React
    // re-renderizar com `loading`, só a primeira chamada chega ao Supabase.
    if (signupInFlight.current) return;

    setError("");
    setResendError("");
    setResendState("idle");
    setPendingEmail("");

    const f = new FormData(event.currentTarget);
    const v = {
      name: String(f.get("name") ?? "").trim(),
      email: String(f.get("email") ?? "")
        .trim()
        .toLowerCase(),
      password: String(f.get("password") ?? ""),
      confirm: String(f.get("confirm") ?? ""),
    };
    const problem = validateSignup(v);
    if (problem) return setError(problem);

    // Mantém o cooldown ligado ao e-mail realmente enviado (inclusive autofill).
    setFormEmail(v.email);
    const remaining = Math.max(signupCooldown.remaining, readEmailCooldown(v.email));
    if (remaining > 0) {
      setError(`Aguarde ${formatCooldown(remaining)} antes de tentar novamente com este e-mail.`);
      return;
    }

    signupInFlight.current = true;
    setLoading(true);
    try {
      // Uma única solicitação por tentativa. Não há retry automático.
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: v.email,
        password: v.password,
        options: {
          data: { full_name: v.name, name: v.name },
          emailRedirectTo: redirectToLogin(),
        },
      });

      if (signUpError) {
        const info = signupErrorInfo(signUpError);
        console.warn("[cadastro] cadastro recusado:", {
          email: v.email,
          ...authErrorLog(signUpError),
        });
        setError(info.message);
        applySignupCooldown(info, v.email);
        return;
      }

      // Supabase pode retornar usuário "obfuscado" quando o e-mail já existe.
      const identities = (data.user as { identities?: unknown[] } | null)?.identities;
      if (Array.isArray(identities) && identities.length === 0) {
        setPendingEmail(v.email);
        setError(
          "Este e-mail já está cadastrado. Se ainda não confirmou, use o reenvio abaixo ou a tela de login. Não criamos outra conta.",
        );
        // O cadastro acima pode ter reenviado a confirmação. Evita um novo
        // envio imediato enquanto a janela do Supabase não libera.
        resendCooldown.start(EMAIL_CONFIRMATION_COOLDOWN_SECONDS, v.email);
        return;
      }

      if (data.session) {
        // "Confirm email" desligado neste ambiente: a conta já está ativa.
        try {
          await supabase.auth.signOut();
        } catch (signOutError) {
          console.warn(
            "[cadastro] não foi possível encerrar a sessão:",
            authErrorLog(signOutError),
          );
        }
        await navigate({ to: "/login", replace: true, search: { contaCriada: true } });
        return;
      }

      // "Confirm email" ligado: a conta existe, mas ainda NÃO está confirmada.
      // Não navegue para o login como se ela já pudesse entrar.
      console.info("[cadastro] conta criada aguardando confirmação de e-mail", {
        userId: data.user?.id ?? null,
        email: v.email,
        confirmedAt: data.user?.email_confirmed_at ?? null,
      });
      setPendingEmail(v.email);
      setAwaitingConfirmation(true);
      // O Supabase já enviou a confirmação agora; só permite reenviar depois
      // da janela de 60 s por endereço.
      resendCooldown.start(EMAIL_CONFIRMATION_COOLDOWN_SECONDS, v.email);
    } catch (error) {
      const info = signupErrorInfo(error);
      console.error("[cadastro] falha inesperada ao criar a conta:", {
        email: v.email,
        ...authErrorLog(error),
      });
      setError(info.message);
      applySignupCooldown(info, v.email);
    } finally {
      signupInFlight.current = false;
      setLoading(false);
    }
  }

  const signupBlocked = loading || signupCooldown.remaining > 0;
  const signupButtonLabel = loading
    ? "Criando..."
    : signupCooldown.remaining > 0
      ? `Aguarde ${formatCooldown(signupCooldown.remaining)}`
      : "Criar conta";

  const resendBlocked = resendState === "sending" || resendCooldown.remaining > 0;
  const resendButtonLabel =
    resendState === "sending"
      ? "Reenviando..."
      : resendCooldown.remaining > 0
        ? `Reenviar em ${formatCooldown(resendCooldown.remaining)}`
        : "Reenviar e-mail de confirmação";

  if (awaitingConfirmation) {
    return (
      <AuthLayout
        title="Confira seu e-mail"
        subtitle="Sua conta foi criada com acesso de visualização."
      >
        <div className="space-y-5">
          <div
            role="status"
            className="rounded-lg border border-border bg-card p-4 text-sm text-foreground"
          >
            <p className="font-medium">Cadastro realizado com sucesso.</p>
            <p className="mt-2">
              Enviamos um link de confirmação para <strong>{pendingEmail}</strong>.
            </p>
            <p className="mt-2 text-muted-foreground">
              Você só poderá entrar depois de confirmar o e-mail. Verifique também a caixa de spam.
            </p>
          </div>

          {resendError && (
            <p role="alert" className="text-sm text-destructive">
              {resendError}
            </p>
          )}
          {resendState === "sent" && (
            <p role="status" className="text-sm text-success">
              E-mail de confirmação reenviado. Aguarde alguns minutos antes de tentar novamente.
            </p>
          )}

          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            disabled={resendBlocked}
            onClick={() => void resendConfirmation(pendingEmail)}
          >
            {resendButtonLabel}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Já confirmou?{" "}
            <Link to="/login" className="text-primary hover:underline">
              Entrar
            </Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Criar conta" subtitle="Novas contas entram com acesso de visualização.">
      <form onSubmit={handleSignup} noValidate aria-busy={loading} className="space-y-5">
        <Field id="name" label="Nome">
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Seu nome completo"
            className="h-11 bg-card"
            disabled={loading}
          />
        </Field>
        <Field id="email" label="E-mail">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="seuemail@exemplo.com"
            className="h-11 bg-card"
            disabled={loading}
            onChange={(event) => setFormEmail(event.target.value)}
          />
        </Field>
        <Field id="password" label="Senha">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            className="h-11 bg-card"
            disabled={loading}
          />
        </Field>
        <Field id="confirm" label="Confirmar senha">
          <PasswordInput
            id="confirm"
            name="confirm"
            autoComplete="new-password"
            placeholder="Repita a senha"
            className="h-11 bg-card"
            disabled={loading}
          />
        </Field>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {pendingEmail && resendError && (
          <p role="alert" className="text-sm text-destructive">
            {resendError}
          </p>
        )}
        {pendingEmail && resendState === "sent" && (
          <p role="status" className="text-sm text-success">
            E-mail de confirmação reenviado.
          </p>
        )}

        <Button type="submit" disabled={signupBlocked} className="h-11 w-full">
          {signupButtonLabel}
        </Button>

        {pendingEmail && (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            disabled={resendBlocked}
            onClick={() => void resendConfirmation(pendingEmail)}
          >
            {resendButtonLabel}
          </Button>
        )}
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link to="/login" className="text-primary hover:underline">
          Entrar
        </Link>
      </p>
    </AuthLayout>
  );
}
