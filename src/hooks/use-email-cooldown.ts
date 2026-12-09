import { useCallback, useEffect, useState } from "react";

import { clearEmailCooldown, readEmailCooldown, startEmailCooldown } from "@/lib/email-cooldown";

/**
 * Cooldown persistido por e-mail no localStorage. Impede que recarregar a
 * página libere imediatamente um novo envio de e-mail.
 */
export function useEmailCooldown(email: string) {
  const [remaining, setRemaining] = useState(() => readEmailCooldown(email));
  const active = remaining > 0;

  useEffect(() => {
    setRemaining(readEmailCooldown(email));
  }, [email]);

  useEffect(() => {
    if (!active || !email) return;
    const timer = window.setInterval(() => {
      setRemaining(readEmailCooldown(email));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active, email]);

  const start = useCallback(
    (seconds: number, emailOverride?: string) => {
      // `emailOverride` cobre o envio logo após o submit, antes de o estado do
      // campo refletir o endereço normalizado (ex.: autofill do navegador).
      setRemaining(startEmailCooldown(emailOverride ?? email, seconds));
    },
    [email],
  );

  const clear = useCallback(() => {
    clearEmailCooldown(email);
    setRemaining(0);
  }, [email]);

  return { remaining, start, clear };
}
