export enum SessionStatus {
  Expired,
  Active,
  NeedsRefresh,
}

type SessionClaims = { exp?: number; sessionExpiresAt?: number };

export const getSessionStatus = (token?: string, now = Date.now()): SessionStatus => {
  if (!token) return SessionStatus.Expired;
  try {
    const payload = token.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/");
    if (!payload) return SessionStatus.Expired;
    const claims: SessionClaims = JSON.parse(
      atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "=")),
    );
    // The API verifies the signature. These claims only determine the startup path.
    if (
      typeof claims.sessionExpiresAt !== "number" ||
      !Number.isFinite(claims.sessionExpiresAt) ||
      claims.sessionExpiresAt <= now ||
      typeof claims.exp !== "number" ||
      !Number.isFinite(claims.exp)
    ) {
      return SessionStatus.Expired;
    }
    return claims.exp * 1000 > now ? SessionStatus.Active : SessionStatus.NeedsRefresh;
  } catch {
    return SessionStatus.Expired;
  }
};

export const withSessionRefreshLock = async (
  refresh: () => Promise<string | null>,
): Promise<string | null> => {
  if (!navigator.locks) return refresh();
  return await navigator.locks.request("clienty-auth-refresh", refresh);
};
