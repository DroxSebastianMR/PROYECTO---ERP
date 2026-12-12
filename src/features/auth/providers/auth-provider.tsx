import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SessionInactivityPrompt } from "@/features/auth/components/session-inactivity-prompt";
import { authService } from "@/features/auth/services/auth.service";
import {
  AUTH_SESSION_STORAGE_KEY,
  authStorageService,
} from "@/features/auth/services/auth-storage.service";
import {
  getSessionStatus,
  SessionStatus,
  withSessionRefreshLock,
} from "@/features/auth/services/session-lifetime.service";
import { AuthContext, type AuthContextValue } from "@/features/auth/providers/auth-context";
import {
  configureAccessTokenRefresh,
  getAccessToken,
  setAccessToken,
} from "@/infrastructure/api/client/axios.instance";
import { ApiError } from "@/lib/api/http-client";
import {
  AuthStorage,
  type AuthApiResponse,
  type AuthenticatedUser,
  type LoginCredentials,
} from "@/features/auth/types/auth.types";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [initial] = useState(() => {
    const stored = authStorageService.get();
    return { stored, status: getSessionStatus(stored?.session.accessToken) };
  });
  const [user, setUser] = useState<AuthenticatedUser | null>(() =>
    initial.status === SessionStatus.Active ? (initial.stored?.session.user ?? null) : null,
  );
  const [isInitializing, setIsInitializing] = useState(
    initial.status === SessionStatus.NeedsRefresh,
  );
  const [isSessionPromptOpen, setIsSessionPromptOpen] = useState(false);
  const lastActivity = useRef(0);
  const inFlight = useRef<Promise<string | null> | null>(null);
  const userId = user?.id;

  const clearSession = useCallback(() => {
    setIsSessionPromptOpen(false);
    setAccessToken(null);
    setUser(null);
    setIsInitializing(false);
    authStorageService.clear();
    queryClient.clear();
    window.localStorage.removeItem("districorp.query-cache");
  }, [queryClient]);

  const acceptSession = useCallback((response: AuthApiResponse, storage: AuthStorage) => {
    const { accessToken, refreshToken } = response.tokens;
    authStorageService.save({ user: response.user, refreshToken, accessToken }, storage);
    setAccessToken(accessToken);
    setUser(response.user);
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      acceptSession(await authService.login(credentials), AuthStorage.PERSISTENT);
    },
    [acceptSession],
  );

  const logout = useCallback(async () => {
    const stored = authStorageService.get();
    const activeToken = getAccessToken();
    clearSession();
    if (stored && activeToken) {
      try {
        await authService.logout(stored.session.refreshToken, activeToken);
      } catch {
        // The browser session has already been cleared.
      }
    }
  }, [clearSession]);

  const refreshAccessToken = useCallback((): Promise<string | null> => {
    if (inFlight.current) return inFlight.current;
    const requested = authStorageService.get()?.session.refreshToken;

    inFlight.current = withSessionRefreshLock(async () => {
      const stored = authStorageService.get();
      if (!stored) return null;

      const { accessToken, refreshToken } = stored.session;
      if (getSessionStatus(accessToken) === SessionStatus.Expired) {
        clearSession();
        return null;
      }
      // A different tab may have completed rotation while this tab waited.
      if (refreshToken !== requested) {
        if (getSessionStatus(accessToken) !== SessionStatus.Active || !accessToken) return null;
        setAccessToken(accessToken);
        setUser(stored.session.user);
        return accessToken;
      }

      try {
        const response = await authService.refreshToken(refreshToken);
        if (authStorageService.get()?.session.refreshToken !== refreshToken) return null;
        if (getSessionStatus(response.tokens.accessToken) !== SessionStatus.Active) {
          clearSession();
          return null;
        }
        acceptSession(response, stored.storage);
        return response.tokens.accessToken;
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.status === 401 &&
          authStorageService.get()?.session.refreshToken === refreshToken
        ) {
          clearSession();
        }
        return null;
      }
    }).finally(() => {
      inFlight.current = null;
    });
    return inFlight.current;
  }, [acceptSession, clearSession]);

  useLayoutEffect(() => {
    if (initial.status === SessionStatus.Active)
      setAccessToken(initial.stored?.session.accessToken ?? null);
    if (initial.status === SessionStatus.Expired && initial.stored) {
      authStorageService.clear();
      queryClient.clear();
      window.localStorage.removeItem("districorp.query-cache");
    }
    configureAccessTokenRefresh(refreshAccessToken);
    return () => configureAccessTokenRefresh(null);
  }, [initial, queryClient, refreshAccessToken]);

  useEffect(() => {
    if (initial.status !== SessionStatus.NeedsRefresh) return;
    let cancelled = false;
    void refreshAccessToken().finally(() => {
      if (!cancelled) setIsInitializing(false);
    });
    return () => {
      cancelled = true;
    };
  }, [initial.status, refreshAccessToken]);

  const keepSessionAlive = useCallback(() => {
    lastActivity.current = Date.now();
    setIsSessionPromptOpen(false);
    void refreshAccessToken();
  }, [refreshAccessToken]);

  useEffect(() => {
    if (!userId) return;
    lastActivity.current = Date.now();
    const recordActivity = () => {
      lastActivity.current = Date.now();
    };
    const checkSession = () => {
      if (getSessionStatus(authStorageService.get()?.session.accessToken) === SessionStatus.Expired)
        clearSession();
    };
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;
    for (const event of events) window.addEventListener(event, recordActivity, { passive: true });
    window.addEventListener("pageshow", checkSession);
    document.addEventListener("visibilitychange", checkSession);
    const timer = window.setInterval(() => {
      checkSession();
      if (Date.now() - lastActivity.current >= 12 * 60 * 1000 && authStorageService.get())
        setIsSessionPromptOpen(true);
    }, 1_000);
    return () => {
      window.clearInterval(timer);
      for (const event of events) window.removeEventListener(event, recordActivity);
      window.removeEventListener("pageshow", checkSession);
      document.removeEventListener("visibilitychange", checkSession);
    };
  }, [clearSession, userId]);

  useEffect(() => {
    const synchronizeLogout = (event: StorageEvent) => {
      if (
        event.key === AUTH_SESSION_STORAGE_KEY &&
        event.newValue === null &&
        !authStorageService.get()
      )
        clearSession();
    };
    window.addEventListener("storage", synchronizeLogout);
    return () => window.removeEventListener("storage", synchronizeLogout);
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: user !== null, isInitializing, login, logout }),
    [isInitializing, login, logout, user],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {user && isSessionPromptOpen && (
        <SessionInactivityPrompt onContinue={keepSessionAlive} onLogout={() => void logout()} />
      )}
    </AuthContext.Provider>
  );
};
