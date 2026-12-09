import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Field } from "@/components/netschool/AuthLayout";
import { PasswordInput } from "@/components/netschool/PasswordInput";
import { Button } from "@/components/ui/button";
import { validateNewPassword } from "@/lib/auth-rules";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Nova senha — School Cables Connect" }, { name: "description", content: "Definir nova senha." }] }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const problem = validateNewPassword(String(f.get("password") ?? ""), String(f.get("confirm") ?? ""));
    if (problem) return setError(problem);
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password: String(f.get("password")) });
    setLoading(false);
    if (err) return setError("Link inválido ou expirado. Solicite um novo.");
    await supabase.auth.signOut();
    await navigate({ to: "/login", replace: true });
  }

  return (
    <AuthLayout title="Nova senha" subtitle="Defina a nova senha da sua conta.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field id="password" label="Nova senha"><PasswordInput id="password" name="password" autoComplete="new-password" className="h-11 bg-card" /></Field>
        <Field id="confirm" label="Confirmar senha"><PasswordInput id="confirm" name="confirm" autoComplete="new-password" className="h-11 bg-card" /></Field>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={loading} className="h-11 w-full">{loading ? "Salvando..." : "Salvar nova senha"}</Button>
      </form>
    </AuthLayout>
  );
}
