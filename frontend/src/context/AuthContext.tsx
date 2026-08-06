import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, type TokenResponse } from "@/lib/api";

export type AuthMode = "signup" | "login";

export interface UserProfile {
  email: string;
  name?: string;
  picture?: string;
}

interface AuthContextValue {
  isAuthenticated: boolean;
  accessToken: string | null;
  user: UserProfile | null;
  avatarUrl: string;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, name: string) => Promise<string>;
  logout: () => void;
  setOAuthTokens: (access: string, refresh: string) => void;
}

export function getUserAvatarUrl(user: UserProfile | null): string {
  if (user?.picture) return user.picture;
  const name = user?.name || user?.email || "User";
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0D9488&color=fff&rounded=true&bold=true`;
}

function parseJwtUser(token: string | null): UserProfile | null {
  if (!token) return null;
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const payload = JSON.parse(jsonPayload);
    return {
      email: payload.email || payload.sub || "User",
      name: payload.name || payload.email?.split("@")[0] || "User",
      picture: payload.picture || payload.avatar_url,
    };
  } catch {
    return null;
  }
}

const ACCESS_KEY = "meetsaathi_access_token";
const REFRESH_KEY = "meetsaathi_refresh_token";

const AuthContext = createContext<AuthContextValue | null>(null);

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storeTokens(tokens: TokenResponse) {
  try {
    window.localStorage.setItem(ACCESS_KEY, tokens.access_token);
    window.localStorage.setItem(REFRESH_KEY, tokens.refresh_token);
    const winChrome = (window as any).chrome;
    if (winChrome && winChrome.storage && winChrome.storage.local) {
      winChrome.storage.local.set({ meetsaathi_access_token: tokens.access_token });
    }
  } catch {
    /* storage unavailable */
  }
}

function clearTokens() {
  try {
    window.localStorage.removeItem(ACCESS_KEY);
    window.localStorage.removeItem(REFRESH_KEY);
    const winChrome = (window as any).chrome;
    if (winChrome && winChrome.storage && winChrome.storage.local) {
      winChrome.storage.local.remove(["meetsaathi_access_token"]);
    }
  } catch {
    /* storage unavailable */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    readStored(ACCESS_KEY)
  );
  const [refreshToken, setRefreshToken] = useState<string | null>(() =>
    readStored(REFRESH_KEY)
  );

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await api.login(email, password);
    storeTokens(tokens);
    setAccessToken(tokens.access_token);
    setRefreshToken(tokens.refresh_token);
  }, []);

  const signup = useCallback(async (email: string, name: string) => {
    const response = await api.signup(email, name);
    return response.message;
  }, []);

  const logout = useCallback(() => {
    if (refreshToken) api.logout(refreshToken).catch(() => undefined);
    clearTokens();
    setAccessToken(null);
    setRefreshToken(null);
  }, [refreshToken]);

  const setOAuthTokens = useCallback((access: string, refresh: string) => {
    storeTokens({ access_token: access, refresh_token: refresh, token_type: "bearer" });
    setAccessToken(access);
    setRefreshToken(refresh);
  }, []);

  // Pick up Google OAuth tokens from the /auth/callback redirect.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const access = params.get("access_token");
    const refresh = params.get("refresh_token");
    if (access && refresh) {
      setOAuthTokens(access, refresh);
    }
  }, [setOAuthTokens]);

  const user = useMemo(() => parseJwtUser(accessToken), [accessToken]);
  const avatarUrl = useMemo(() => getUserAvatarUrl(user), [user]);

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(accessToken),
      accessToken,
      user,
      avatarUrl,
      login,
      signup,
      logout,
      setOAuthTokens,
    }),
    [accessToken, user, avatarUrl, login, signup, logout, setOAuthTokens]
  );


  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
