import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Field } from "@/components/netschool/AuthLayout";
import { PasswordInput } from "@/components/netschool/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorLog, signupErrorMessage } from "@/lib/auth-errors";
import { validateSignup } from "@/lib/auth-rules";

export const Route = createFileRoute("/cadastro")({
  head: () => ({ meta: [{ title: "Criar conta — School Cables Connect" }, { name: "description", content: "Cadastro de usuário." }] }),
  component: Cadastro,
});

function Cadastro() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const f = new FormData(event.currentTarget);
    const v = {
      name: String(f.get("name") ?? "").trim(),
      email: String(f.get("email") ?? "").trim().toLowerCase(),
      password: String(f.get("password") ?? ""),
      confirm: String(f.get("confirm") ?? ""),
    };
    const problem = validateSignup(v);
    if (problem) return setError(problem);
    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: v.email,
        password: v.password,
        options: {
          data: { full_name: v.name, name: v.name },
        },
      });

      if (signUpError) {
        console.warn("[cadastro] cadastro recusado:", authErrorLog(signUpError));
        return setError(signupErrorMessage(signUpError));
      }

      // Supabase pode retornar usuário "obfuscado" quando o e-mail já existe.
      if (data.user && Array.isArray((data.user as any).identities) && (data.user as any).identities.length === 0) {
        return setError("Este e-mail já está cadastrado. Tente entrar ou recuperar a senha.");
      }

      // O cargo padrão (visualizador) é atribuído no backend (gatilho no banco).
      // Nenhuma sessão deve permanecer aberta após o cadastro.
      if (data.session) {
        try {
          await supabase.auth.signOut();
        } catch (signOutError) {
          console.warn("[cadastro] não foi possível encerrar a sessão:", authErrorLog(signOutError));
        }
      }

      await navigate({ to: "/login", replace: true, search: { contaCriada: true } });
    } catch (error) {
      console.error("[cadastro] falha inesperada ao criar a conta:", authErrorLog(error), error);
      setError(signupErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Criar conta" subtitle="Novas contas entram com acesso de visualização.">
      <form onSubmit={handleSignup} noValidate className="space-y-5">
        <Field id="name" label="Nome"><Input id="name" name="name" autoComplete="name" placeholder="Seu nome completo" className="h-11 bg-card" /></Field>
        <Field id="email" label="E-mail"><Input id="email" name="email" type="email" autoComplete="email" placeholder="seuemail@exemplo.com" className="h-11 bg-card" /></Field>
        <Field id="password" label="Senha"><PasswordInput id="password" name="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" className="h-11 bg-card" /></Field>
        <Field id="confirm" label="Confirmar senha"><PasswordInput id="confirm" name="confirm" autoComplete="new-password" placeholder="Repita a senha" className="h-11 bg-card" /></Field>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={loading} className="h-11 w-full">{loading ? "Criando..." : "Criar conta"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">Já tem conta? <Link to="/login" className="text-primary hover:underline">Entrar</Link></p>
    </AuthLayout>
  );
}
