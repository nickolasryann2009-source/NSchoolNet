import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";

import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Field } from "@/components/netschool/AuthLayout";
import { PasswordInput } from "@/components/netschool/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  authErrorLog,
  signupErrorInfo,
  type AuthErrorInfo,
} from "@/lib/auth-errors";
import { validateSignup } from "@/lib/auth-rules";
import {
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



function Cadastro() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formEmail, setFormEmail] = useState("");
  const [error, setError] = useState("");
  const signupInFlight = useRef(false);
  const signupCooldown = useEmailCooldown(formEmail);

  function applySignupCooldown(info: AuthErrorInfo, email: string) {
    const seconds = cooldownSecondsForAuthError(info);
    if (seconds > 0) signupCooldown.start(seconds, email);
  }

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Trava síncrona: mesmo que dois eventos de submit cheguem antes do React
    // re-renderizar com `loading`, só a primeira chamada chega ao Supabase.
    if (signupInFlight.current) return;

    setError("");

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
        setError(
          "Este e-mail já está cadastrado. Entre pela tela de login.",
        );
        return;
      }

      if (data.session) {
        // Sem confirmação por e-mail: a conta já entra com o papel padrão.
        await navigate({ to: "/", replace: true });
        return;
      }

      // Só acontece se "Confirm email" ainda estiver ligado no Supabase.
      setError(
        "Conta criada, mas o servidor ainda exige confirmação de e-mail. Peça ao administrador para desativar \"Confirm email\" no Supabase.",
      );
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

  return (
    <AuthLayout title="Criar conta" subtitle="Novas contas entram na hora, com acesso de visualização.">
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
        <Button type="submit" disabled={signupBlocked} className="h-11 w-full">
          {signupButtonLabel}
        </Button>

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
