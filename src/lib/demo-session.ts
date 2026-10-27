export const DEMO_SESSION_KEY = "school-cables-connect-demo";

type DemoStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function hasDemoSession(storage: DemoStorage): boolean {
  return storage.getItem(DEMO_SESSION_KEY) === "entered";
}

export function enterDemo(storage: DemoStorage): void {
  storage.setItem(DEMO_SESSION_KEY, "entered");
}

export function leaveDemo(storage: DemoStorage): void {
  storage.removeItem(DEMO_SESSION_KEY);
}