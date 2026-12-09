import { describe, expect, it } from "bun:test";
import { validateMaintenance } from "./maintenance-rules";

describe("maintenance rules", () => {
  it("resolvido exige solução e data de conclusão", () => {
    const e = validateMaintenance({ status: "RESOLVIDO", opened_at: "2026-01-01" });
    expect(Object.keys(e).sort()).toEqual(["closed_at", "solution"]);
  });
  it("conclusão não pode ser anterior à abertura", () => {
    expect(validateMaintenance({ status: "EM_MANUTENCAO", opened_at: "2026-02-01", closed_at: "2026-01-01" })["closed_at"]).toBeTruthy();
  });
  it("aceita manutenção resolvida completa", () => {
    expect(validateMaintenance({ status: "RESOLVIDO", opened_at: "2026-01-01", closed_at: "2026-01-02", solution: "Troca do cabo" })).toEqual({});
  });
});
