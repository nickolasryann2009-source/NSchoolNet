import { Link, createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { supabase } from "@/integrations/supabase/client";
import { AuthLayout, Field } from "@/components/netschool/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/esqueci-senha")({
  head: () => ({ meta: [{ title: "Recuperar senha — School Cables Connect" }, { name: "description", content: "Recuperação de senha." }] }),
  component: EsqueciSenha,
});

function EsqueciSenha() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setLoading(false);
    setSent(true);
  }

  return (
    <AuthLayout title="Recuperar senha" subtitle="Enviaremos um link para você criar uma nova senha.">
      {sent ? (
        <p className="rounded-lg border border-border bg-card p-4 text-sm text-foreground">
          Se este e-mail estiver cadastrado, você receberá um link em instantes. Verifique também a caixa de spam.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field id="email" label="E-mail"><Input id="email" name="email" type="email" required autoComplete="email" className="h-11 bg-card" /></Field>
          <Button type="submit" disabled={loading} className="h-11 w-full">{loading ? "Enviando..." : "Enviar link"}</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="text-primary hover:underline">Voltar ao login</Link></p>
    </AuthLayout>
  );
}
