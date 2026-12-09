import { describe, expect, it } from "bun:test";
import { isValidIPv4, normalizeMac, validateDevice } from "./device-rules";

describe("device rules", () => {
  it("valida IPv4", () => {
    expect(isValidIPv4("192.168.0.10")).toBe(true);
    expect(isValidIPv4("256.1.1.1")).toBe(false);
    expect(isValidIPv4("10.0.0")).toBe(false);
  });
  it("normaliza MAC", () => {
    expect(normalizeMac("aa-bb-cc-dd-ee-ff")).toBe("AA:BB:CC:DD:EE:FF");
    expect(normalizeMac("aabb.ccdd.eeff")).toBe("AA:BB:CC:DD:EE:FF");
    expect(normalizeMac("zz:bb:cc:dd:ee:ff")).toBeNull();
  });
  it("aponta erros e normaliza no formulário", () => {
    const v: Record<string, unknown> = { ip_address: "1.2.3", mac_address: "aabbccddeeff" };
    expect(Object.keys(validateDevice(v))).toEqual(["ip_address"]);
    expect(v["mac_address"]).toBe("AA:BB:CC:DD:EE:FF");
  });
});
