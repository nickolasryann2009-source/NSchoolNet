import { describe, expect, it } from "bun:test";

import { nextTheme, parseTheme } from "./theme";

describe("tema", () => {
  it("restaura o modo escuro salvo", () => {
    expect(parseTheme("dark")).toBe("dark");
  });
  it("usa claro quando não há preferência válida", () => {
    expect(parseTheme(null)).toBe("light");
    expect(parseTheme("roxo")).toBe("light");
  });
  it("alterna entre claro e escuro", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });
});
