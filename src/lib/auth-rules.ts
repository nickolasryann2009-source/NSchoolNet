export function validateSignup(v: { name: string; email: string; password: string; confirm: string }) {
  if (v.name.trim().length < 2) return "Informe seu nome.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) return "Informe um e-mail válido.";
  return validateNewPassword(v.password, v.confirm);
}

export function validateNewPassword(password: string, confirm: string) {
  if (password.length < 8) return "A senha deve ter pelo menos 8 caracteres.";
  if (password !== confirm) return "As senhas não coincidem.";
  return null;
}
