import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi, type AccountInput, type AuthUser } from "../api/authApi";
import { rememberWorkspaceVisit } from "../workspaceHistory";

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string, remember: boolean) => Promise<void>;
  setupOwner: (input: AccountInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (details: Pick<AuthUser, "fullName" | "mobileNumber">) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    authApi.me()
      .then(({ user: currentUser }) => {
        rememberWorkspaceVisit("account");
        setUser(currentUser);
      })
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isLoading,
    login: async (email, password, remember) => {
      const result = await authApi.login({ email, password, remember });
      rememberWorkspaceVisit("account");
      setUser(result.user);
    },
    setupOwner: async input => {
      const result = await authApi.setupOwner(input);
      rememberWorkspaceVisit("account");
      setUser(result.user);
    },
    updateProfile: async details => {
      const result = await authApi.updateProfile(details);
      setUser(current => current?.id === result.user.id ? result.user : current);
    },
    logout: async () => {
      await authApi.logout();
      setUser(null);
    },
  }), [isLoading, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
