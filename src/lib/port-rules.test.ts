import { describe, expect, it } from "bun:test";
import { validatePointValues } from "./port-rules";

const panels = [{ id: "pp1", code: "PP01", rack_id: "r1", port_count: 24 }, { id: "pp2", code: "PP02", rack_id: "r2", port_count: 24 }];
const switches = [{ id: "sw1", code: "SW01", rack_id: "r1", port_count: 24 }];
const points = [{ id: "a", code: "R01-PP01-P01", rack_id: "r1", patch_panel_id: "pp1", patch_panel_port: 1, switch_id: "sw1", switch_port: 1 }];
const base = { code: "X", rack_id: null, patch_panel_id: null, patch_panel_port: null, switch_id: null, switch_port: null };
const ctx = { points, panels, switches };

describe("regras de portas", () => {
  it("aceita ponto sem conexões", () => expect(validatePointValues(base, ctx)).toEqual({}));
  it("bloqueia código duplicado", () => expect(validatePointValues({ ...base, code: "r01-pp01-p01" }, ctx)["code"]).toBeDefined());
  it("bloqueia porta de patch panel ocupada", () =>
    expect(validatePointValues({ ...base, patch_panel_id: "pp1", patch_panel_port: 1 }, ctx)["patch_panel_port"]).toContain("ocupada"));
  it("bloqueia porta de switch ocupada", () =>
    expect(validatePointValues({ ...base, switch_id: "sw1", switch_port: 1 }, ctx)["switch_port"]).toContain("ocupada"));
  it("mesma porta em outro patch panel é livre", () =>
    expect(validatePointValues({ ...base, patch_panel_id: "pp2", patch_panel_port: 1 }, ctx)).toEqual({}));
  it("edição mantém as próprias portas", () =>
    expect(validatePointValues({ ...points[0]! }, { ...ctx, editingId: "a" })).toEqual({}));
  it("bloqueia porta acima da capacidade", () =>
    expect(validatePointValues({ ...base, switch_id: "sw1", switch_port: 25 }, ctx)["switch_port"]).toContain("24"));
  it("bloqueia equipamento de outro rack", () =>
    expect(validatePointValues({ ...base, rack_id: "r1", patch_panel_id: "pp2" }, ctx)["patch_panel_id"]).toBeDefined());
});
