import { useNavigate, useRouterState } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { enterDemo, hasDemoSession, leaveDemo } from "@/lib/demo-session";

type DemoSession = {
  ready: boolean;
  entered: boolean;
  enter: () => void;
  leave: () => void;
};

const DemoSessionContext = createContext<DemoSession | null>(null);

export function DemoSessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    try {
      setEntered(hasDemoSession(window.sessionStorage));
    } catch {
      // Browser storage is optional: demonstration entry still works in memory.
    }
    setReady(true);
  }, []);

  function enter() {
    try { enterDemo(window.sessionStorage); } catch { /* Storage may be disabled. */ }
    setEntered(true);
  }

  function leave() {
    try { leaveDemo(window.sessionStorage); } catch { /* Storage may be disabled. */ }
    setEntered(false);
  }

  return (
    <DemoSessionContext.Provider value={{ ready, entered, enter, leave }}>
      {children}
    </DemoSessionContext.Provider>
  );
}

export function useDemoSession() {
  const session = useContext(DemoSessionContext);
  if (!session) throw new Error("DemoSessionProvider is required");
  return session;
}

// Presentation-only navigation, not authentication or protection of stored data.
export function DemoEntryBoundary({ children }: { children: ReactNode }) {
  const { ready, entered } = useDemoSession();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const isLogin = pathname === "/login";

  useEffect(() => {
    if (ready && !entered && !isLogin) {
      void navigate({ to: "/login", replace: true });
    }
  }, [ready, entered, isLogin, navigate]);

  if (!isLogin && (!ready || !entered)) return null;
  return children;
}