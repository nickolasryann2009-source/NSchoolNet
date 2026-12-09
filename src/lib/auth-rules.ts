const TEST_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.net",
  "example.org",
  "test.com",
  "test.local",
  "localhost",
  "invalid",
]);

function isTestEmailDomain(email: string) {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return (
    TEST_EMAIL_DOMAINS.has(domain) ||
    domain.endsWith(".test") ||
    domain.endsWith(".invalid") ||
    domain.endsWith(".example")
  );
}

export function validateSignup(v: { name: string; email: string; password: string; confirm: string }) {
  if (v.name.trim().length < 2) return "Informe seu nome.";
  const email = v.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Informe um e-mail válido.";
  if (email.length > 254) return "O e-mail informado é muito longo.";
  if (isTestEmailDomain(email)) {
    return "Use um e-mail real. Domínios de teste (example.com, test.com etc.) não são aceitos pelo Supabase.";
  }
  return validateNewPassword(v.password, v.confirm);
}

export function validateNewPassword(password: string, confirm: string) {
  if (password.length < 8) return "A senha deve ter pelo menos 8 caracteres.";
  if (password !== confirm) return "As senhas não coincidem.";
  return null;
}
