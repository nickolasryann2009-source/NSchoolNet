
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

type SessionContextType = {
  ready: boolean;
  entered: boolean;
  user: User | null;
  role: "manager" | "teacher" | null;
  isManager: boolean;
  enter: () => void;
  leave: () => Promise<void>;
};

const SessionContext = createContext<SessionContextType | null>(null);

export function DemoSessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<"manager" | "teacher" | null>(null);

  useEffect(() => {
    let active = true;
    let requestId = 0;

    const db = supabase as unknown as {
      from: (table: string) => any;
    };

    async function syncUser(nextUser: User | null) {
      const currentRequest = ++requestId;

      if (!nextUser) {
        if (active) {
          setUser(null);
          setRole(null);
        }
        return;
      }

      try {
        const { data: roleData, error } = await db
          .from("user_roles")
          .select("role")
          .eq("user_id", nextUser.id)
          .maybeSingle();

        if (!active || currentRequest !== requestId) return;

        if (
          error ||
          !roleData ||
          !["manager", "teacher"].includes(roleData.role)
        ) {
          setUser(null);
          setRole(null);
          await supabase.auth.signOut();
          return;
        }

        const { data: profile } = await db
          .from("profiles")
          .select("status")
          .eq("id", nextUser.id)
          .maybeSingle();
        if (!active || currentRequest !== requestId) return;
        if (profile?.status === "blocked") {
          setUser(null);
          setRole(null);
          await supabase.auth.signOut();
          return;
        }

        setUser(nextUser);
        setRole(roleData.role as "manager" | "teacher");
      } catch {
        if (active && currentRequest === requestId) {
          setUser(null);
          setRole(null);
        }
      }
    }

    async function initialize() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;

        await syncUser(data.user);
      } catch {
        if (active) {
          setUser(null);
          setRole(null);
        }
      } finally {
        if (active) setReady(true);
      }
    }

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setTimeout(() => {
          void syncUser(session?.user ?? null);
        }, 0);
      }
    );

    void initialize();

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function leave() {
    await supabase.auth.signOut();
    setUser(null);
    setRole(null);
  }

  return (
    <SessionContext.Provider
      value={{
        ready,
        entered: !!user && !!role,
        user,
        role,
        isManager: role === "manager",
        enter: () => {},
        leave,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useDemoSession() {
  const session = useContext(SessionContext);

  if (!session) {
    throw new Error("SessionProvider is required");
  }

  return session;
}

const PUBLIC_PATHS = ["/login", "/cadastro", "/esqueci-senha", "/reset-password"];

export function DemoEntryBoundary({ children }: { children: ReactNode }) {
  const { ready, entered } = useDemoSession();

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const navigate = useNavigate();
  const isPublic = PUBLIC_PATHS.includes(pathname);
  const isLogin = pathname === "/login" || pathname === "/cadastro" || pathname === "/esqueci-senha";

  useEffect(() => {
    if (ready && !entered && !isPublic) {
      void navigate({ to: "/login", replace: true });
    }

    if (ready && entered && isLogin) {
      void navigate({ to: "/", replace: true });
    }
  }, [ready, entered, isLogin, navigate]);

  if (!ready) return null;
  if (!isPublic && !entered) return null;

  return children;
}
