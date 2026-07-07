const SESSION_KEY = 'ux_validator_session';

export interface StoredSession {
  accessToken: string;
  expiresAt: number;
  user: {
    id: string;
    email: string;
    displayName: string;
    roles: string[];
  };
}

let memorySession: StoredSession | null = null;

export function getSession(): StoredSession | null {
  if (memorySession) {
    if (Date.now() < memorySession.expiresAt) return memorySession;
    clearSession();
    return null;
  }
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSession;
    if (Date.now() >= parsed.expiresAt) {
      clearSession();
      return null;
    }
    memorySession = parsed;
    return parsed;
  } catch {
    clearSession();
    return null;
  }
}

export function setSession(session: StoredSession): void {
  memorySession = session;
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

export function clearSession(): void {
  memorySession = null;
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

export function getAccessToken(): string | null {
  return getSession()?.accessToken ?? null;
}
