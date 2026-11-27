export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "netschool-theme";

/** Interpreta o valor salvo no navegador; qualquer valor inválido vira "light". */
export function parseTheme(value: string | null | undefined): Theme {
  return value === "dark" ? "dark" : "light";
}

export function nextTheme(current: Theme): Theme {
  return current === "dark" ? "light" : "dark";
}

/** Script executado antes da pintura para evitar flash do tema errado. */
export const THEME_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="dark")document.documentElement.classList.add("dark");}catch(e){}})();`;

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // armazenamento indisponível: o tema vale só para esta visita
  }
}
