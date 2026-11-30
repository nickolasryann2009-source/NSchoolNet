import { describe, expect, it } from "bun:test";
import { evaluateCertification, type CertificationCriteria } from "./netschool";

const crit: CertificationCriteria = { id: "c", category: "CAT6", max_length_m: 90, max_insertion_loss_db: 20, min_next_db: 30, require_wiremap_ok: true, notes: null };
const ok = { link_length_m: 50, insertion_loss_db: 10, next_db: 40, wiremap_ok: true };

describe("certificação automática", () => {
  it("PASS quando tudo configurado e aprovado", () => expect(evaluateCertification(ok, crit).result).toBe("PASS"));
  it("FAIL quando um critério reprova", () => expect(evaluateCertification({ ...ok, next_db: 20 }, crit).result).toBe("FAIL"));
  it("PENDENTE quando falta medição", () => expect(evaluateCertification({ ...ok, next_db: null }, crit).result).toBe("PENDENTE"));
  it("limite não configurado não aprova", () => expect(evaluateCertification(ok, { ...crit, min_next_db: null }).result).toBe("PENDENTE"));
  it("sem critério fica PENDENTE", () => expect(evaluateCertification(ok, undefined).result).toBe("PENDENTE"));
  it("FAIL tem prioridade sobre pendência", () => expect(evaluateCertification({ ...ok, link_length_m: 100, next_db: null }, crit).result).toBe("FAIL"));
  it("categoria divergente do ponto reprova", () => expect(evaluateCertification(ok, crit, "CAT6A", "CAT6").result).toBe("FAIL"));
});
