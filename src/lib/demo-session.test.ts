import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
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
    assert.equal(hasDemoSession(storage), false);
    enterDemo(storage);
    assert.equal(hasDemoSession(storage), true);
    assert.equal(storage.getItem(DEMO_SESSION_KEY), "entered");
  });

  test("Sair clears the demonstration entry", () => {
    const storage = memoryStorage();
    enterDemo(storage);
    leaveDemo(storage);
    assert.equal(hasDemoSession(storage), false);
    assert.equal(storage.getItem(DEMO_SESSION_KEY), null);
  });
});