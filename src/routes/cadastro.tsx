import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Field } from "@/components/netschool/AuthLayout";
import { PasswordInput } from "@/components/netschool/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validateSignup } from "@/lib/auth-rules";

export const Route = createFileRoute("/cadastro")({
  head: () => ({ meta: [{ title: "Criar conta — School Cables Connect" }, { name: "description", content: "Cadastro de usuário." }] }),
  component: Cadastro,
});

function Cadastro() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"form" | "code">("form");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const f = new FormData(event.currentTarget);
    const v = {
      name: String(f.get("name") ?? ""),
      email: String(f.get("email") ?? "").trim(),
      password: String(f.get("password") ?? ""),
      confirm: String(f.get("confirm") ?? ""),
    };
    const problem = validateSignup(v);
    if (problem) return setError(problem);
    setLoading(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: v.email,
      password: v.password,
      options: { data: { full_name: v.name.trim() }, emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (err) return setError("Não foi possível criar a conta. Tente novamente.");
    if (data.user && data.user.identities?.length === 0) return setError("Este e-mail já possui conta.");
    setEmail(v.email);
    setStep("code");
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const { error: err } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "signup" });
    setLoading(false);
    if (err) return setError("Código inválido ou expirado.");
    await navigate({ to: "/", replace: true });
  }

  async function resend() {
    setError("");
    const { error: err } = await supabase.auth.resend({ type: "signup", email });
    setInfo(err ? "" : "Enviamos um novo código.");
    if (err) setError("Não foi possível reenviar agora. Aguarde um minuto.");
  }

  if (step === "code") {
    return (
      <AuthLayout title="Confirme seu e-mail" subtitle={`Digite o código enviado para ${email}.`}>
        <form onSubmit={handleVerify} className="space-y-5">
          <Field id="code" label="Código">
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required className="h-11 bg-card text-center font-mono text-lg tracking-widest" />
          </Field>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {info && <p className="text-sm text-success">{info}</p>}
          <Button type="submit" disabled={loading || code.length < 6} className="h-11 w-full">{loading ? "Verificando..." : "Confirmar"}</Button>
          <Button type="button" variant="ghost" onClick={resend} className="w-full">Reenviar código</Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Criar conta" subtitle="Novas contas entram com acesso de visualização.">
      <form onSubmit={handleSignup} noValidate className="space-y-5">
        <Field id="name" label="Nome"><Input id="name" name="name" autoComplete="name" className="h-11 bg-card" /></Field>
        <Field id="email" label="E-mail"><Input id="email" name="email" type="email" autoComplete="email" className="h-11 bg-card" /></Field>
        <Field id="password" label="Senha"><PasswordInput id="password" name="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" className="h-11 bg-card" /></Field>
        <Field id="confirm" label="Confirmar senha"><PasswordInput id="confirm" name="confirm" autoComplete="new-password" className="h-11 bg-card" /></Field>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={loading} className="h-11 w-full">{loading ? "Criando..." : "Criar conta"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">Já tem conta? <Link to="/login" className="text-primary hover:underline">Entrar</Link></p>
    </AuthLayout>
  );
}
