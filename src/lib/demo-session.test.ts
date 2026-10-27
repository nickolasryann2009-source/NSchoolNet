import { describe, expect, test } from "bun:test";
import { DEMO_SESSION_KEY, enterDemo, hasDemoSession, leaveDemo } from "./demo-session";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

describe("demonstration entry", () => {
  test("entry requires no credentials and stores only a demonstration flag", () => {
    const storage = memoryStorage();
    expect(hasDemoSession(storage)).toBe(false);
    enterDemo(storage);
    expect(hasDemoSession(storage)).toBe(true);
    expect(storage.getItem(DEMO_SESSION_KEY)).toBe("entered");
  });

  test("Sair clears the demonstration entry", () => {
    const storage = memoryStorage();
    enterDemo(storage);
    leaveDemo(storage);
    expect(hasDemoSession(storage)).toBe(false);
    expect(storage.getItem(DEMO_SESSION_KEY)).toBe(null);
  });
});