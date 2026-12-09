
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, Mail, Network } from "lucide-react";
import { useState, type FormEvent } from "react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/netschool/PasswordInput";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/netschool/ThemeToggle";
import {
  authErrorLog,
  loginErrorMessage,
  resendConfirmationErrorMessage,
} from "@/lib/auth-errors";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { contaCriada?: boolean } =>
    search["contaCriada"] === true || search["contaCriada"] === "true" || search["contaCriada"] === "1"
      ? { contaCriada: true }
      : {},
  head: () => ({
    meta: [
      { title: "Entrar — School Cables Connect" },
      { name: "description", content: "Acesso ao School Cables Connect." },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { contaCriada } = Route.useSearch();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lastEmail, setLastEmail] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");
  const [resendError, setResendError] = useState("");

  async function handleResendConfirmation() {
    if (!lastEmail) return;
    setResendState("sending");
    setResendError("");
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: lastEmail,
        options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      if (error) {
        console.warn("[login] reenvio de confirmação recusado:", authErrorLog(error));
        setResendState("idle");
        setResendError(resendConfirmationErrorMessage(error));
        return;
      }
      setResendState("sent");
    } catch (error) {
      console.error("[login] falha inesperada ao reenviar confirmação:", authErrorLog(error));
      setResendState("idle");
      setResendError(resendConfirmationErrorMessage(error));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setNeedsConfirmation(false);
    setResendState("idle");
    setResendError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    setLastEmail(email);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        console.error("[login] signInWithPassword falhou:", authErrorLog(error));
        throw error ?? new Error("E-mail ou senha inválidos.");
      }

      const db = supabase as unknown as {
        from: (table: string) => any;
      };

      const { data: roleData, error: roleError } = await db
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (roleError || !roleData || !["manager", "teacher"].includes(roleData.role)) {
        if (roleError) {
          console.error("[login] não foi possível ler o papel do usuário:", authErrorLog(roleError));
        }
        await supabase.auth.signOut();
        throw new Error("Acesso não autorizado. Procure o administrador.");
      }

      const { data: profile, error: profileError } = await db
        .from("profiles")
        .select("status")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profileError) {
        console.warn("[login] não foi possível ler o perfil do usuário:", authErrorLog(profileError));
      }
      if (profile?.status === "blocked") {
        await supabase.auth.signOut();
        throw new Error("Conta bloqueada. Procure o administrador.");
      }

      await navigate({ to: "/", replace: true });
    } catch (error) {
      console.error("[login] falha ao entrar:", authErrorLog(error), error);
      const code = (error as { code?: string } | null)?.code;
      const message = (error as { message?: string } | null)?.message ?? "";
      setNeedsConfirmation(
        code === "email_not_confirmed" || /email not confirmed/i.test(message),
      );
      setErrorMessage(loginErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-svh flex-col bg-background">
      <header className="flex items-center gap-3 px-6 py-6 sm:px-10">
        <div className="gradient-brand flex size-10 shrink-0 items-center justify-center rounded-lg text-primary-foreground">
          <Network className="size-5" aria-hidden="true" />
        </div>
        <span className="font-display text-sm font-semibold text-foreground">
          School Cables Connect
        </span>
        <ThemeToggle className="ml-auto" />
      </header>

      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <section className="w-full max-w-sm" aria-labelledby="login-title">
          <div className="gradient-brand mb-6 flex size-14 items-center justify-center rounded-lg text-primary-foreground">
            <Network className="size-7" aria-hidden="true" />
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary">
            Gestão da Rede Estruturada Escolar
          </p>

          <h1 id="login-title" className="font-display text-3xl font-bold leading-tight text-foreground">
            School Cables Connect
          </h1>

          <p className="mt-3 text-sm text-muted-foreground">
            Entre com sua conta autorizada.
          </p>

          {contaCriada && (
            <p role="status" className="mt-4 rounded-md border border-border bg-card px-3 py-2 text-sm text-success">
              Conta criada! Entre com seu e-mail e senha.
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Seu e-mail"
                  autoComplete="email"
                  required
                  className="h-11 bg-card pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                Senha
              </label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden="true" />
                <PasswordInput
                  id="password"
                  name="password"
                  placeholder="Sua senha"
                  autoComplete="current-password"
                  required
                  className="h-11 bg-card pl-10"
                />
              </div>
            </div>

            {errorMessage && (
              <p role="alert" className="text-sm text-destructive">
                {errorMessage}
              </p>
            )}

            {needsConfirmation && (
              <div className="rounded-md border border-border bg-card px-3 py-3">
                {resendState === "sent" ? (
                  <p role="status" className="text-sm text-success">
                    E-mail de confirmação reenviado. Verifique também a caixa de spam.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Não recebeu o e-mail? Reenvie a confirmação para {lastEmail}.
                    </p>
                    {resendError && (
                      <p role="alert" className="mt-2 text-sm text-destructive">
                        {resendError}
                      </p>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-2 h-9 w-full"
                      disabled={resendState === "sending"}
                      onClick={() => void handleResendConfirmation()}
                    >
                      {resendState === "sending" ? "Reenviando..." : "Reenviar confirmação"}
                    </Button>
                  </>
                )}
              </div>
            )}

            <Button type="submit" disabled={loading} className="h-11 w-full">
              {loading ? "Entrando..." : "Entrar"}
              {!loading && <ArrowRight aria-hidden="true" />}
            </Button>
          </form>

          <div className="mt-4 flex justify-between text-sm">
            <Link to="/esqueci-senha" className="text-primary hover:underline">Esqueceu sua senha?</Link>
            <Link to="/cadastro" className="text-primary hover:underline">Criar conta</Link>
          </div>

          <div className="mt-6 border-t border-border pt-4 text-center text-xs text-muted-foreground">
            Acesso restrito a usuários autorizados
          </div>
        </section>
      </div>

      <footer className="px-6 py-6 text-center text-xs text-muted-foreground">
        NetSchool · Rede Estruturada Escolar
      </footer>
    </main>
  );
}
