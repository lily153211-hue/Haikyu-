import type {
  Announcement,
  AppSettings,
  AppStats,
  AuthUser,
  ManagedUser,
  RepairTicket,
  TicketUrgency,
} from '../types';
import { localBackend } from './localBackend';

// Keep app session token strictly in memory (never localStorage / sessionStorage)
let sessionToken: string | null = null;

// Automatically detect whether the Express /api server is available.
// On static shared preview URLs (where /api/* returns 404 HTML or non-JSON),
// seamlessly use browser-local storage so login, register, admin, and tickets work everywhere.
let backendMode: 'unknown' | 'server' | 'local' = 'unknown';

export function setApiSessionToken(token: string | null) {
  sessionToken = token;
}

export function getApiSessionToken(): string | null {
  return sessionToken;
}

async function callServerOrLocal<T>(
  url: string,
  init: RequestInit | undefined,
  localFn: () => Promise<T>
): Promise<T> {
  if (backendMode === 'local') {
    return localFn();
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  let res: Response;
  try {
    res = await fetch(url, { ...init, headers });
  } catch {
    // Network unreachable (offline or static host blocking /api) -> fallback to local mode
    if (backendMode !== 'server') {
      backendMode = 'local';
      return localFn();
    }
    throw new Error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่');
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const isJson = contentType.includes('application/json');

  // Static hosts typically return HTML/empty 404/405 or 200 index.html for /api/* routes
  if (!isJson) {
    if (backendMode !== 'server' && (res.status === 404 || res.status === 405 || res.ok)) {
      backendMode = 'local';
      return localFn();
    }
    if (!res.ok) {
      backendMode = 'local';
      return localFn();
    }
  }

  backendMode = 'server';
  const data = (await res.json().catch(() => ({}))) as { error?: string; needsAdminSetup?: boolean } & T;
  if (!res.ok) {
    const err = new Error(data.error || 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์') as Error & {
      status?: number;
      needsAdminSetup?: boolean;
    };
    err.status = res.status;
    err.needsAdminSetup = data.needsAdminSetup;
    throw err;
  }
  return data;
}

export const api = {
  getAdminStatus: () =>
    callServerOrLocal<{ configured: boolean; username: string }>(
      '/api/admin/status',
      undefined,
      () => localBackend.getAdminStatus()
    ),

  setupAdmin: (username: string, password: string) =>
    callServerOrLocal<{ token: string; user: AuthUser }>(
      '/api/admin/setup',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      () => localBackend.setupAdmin(username, password)
    ),

  register: (payload: {
    username: string;
    fullName: string;
    email: string;
    phone: string;
    department: string;
    password: string;
  }) =>
    callServerOrLocal<{ token: string; user: AuthUser }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      () => localBackend.register(payload)
    ),

  login: (username: string, password: string, asAdmin = false) =>
    callServerOrLocal<{ token: string; user: AuthUser }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password, asAdmin }),
      },
      () => localBackend.login(username, password, asAdmin)
    ),

  googleSession: (
    accessToken: string,
    idToken?: string,
    fallbackUser?: { uid: string; email: string; displayName: string }
  ) =>
    callServerOrLocal<{ token: string; user: AuthUser }>(
      '/api/auth/google-session',
      {
        method: 'POST',
        body: JSON.stringify({ accessToken, idToken }),
      },
      () => localBackend.googleSession(fallbackUser)
    ),

  me: () =>
    callServerOrLocal<{ user: AuthUser }>('/api/auth/me', undefined, () =>
      localBackend.me(sessionToken)
    ),

  logout: () =>
    callServerOrLocal<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, () =>
      localBackend.logout(sessionToken)
    ),

  getTickets: (params?: { scope?: 'all' | 'mine'; status?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.scope) qs.set('scope', params.scope);
    if (params?.status) qs.set('status', params.status);
    if (params?.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return callServerOrLocal<{ tickets: RepairTicket[] }>(
      `/api/tickets${suffix}`,
      undefined,
      () => localBackend.getTickets(sessionToken, params)
    );
  },

  createTicket: (payload: {
    title: string;
    category: string;
    location: string;
    urgency: TicketUrgency;
    description: string;
    contactPhone: string;
  }) =>
    callServerOrLocal<{ ticket: RepairTicket }>(
      '/api/tickets',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      () => localBackend.createTicket(sessionToken, payload)
    ),

  updateTicket: (id: string, payload: Record<string, unknown>) =>
    callServerOrLocal<{ ticket: RepairTicket }>(
      `/api/tickets/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      () => localBackend.updateTicket(sessionToken, id, payload)
    ),

  deleteTicket: (id: string) =>
    callServerOrLocal<{ ok: boolean }>(
      `/api/tickets/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      },
      () => localBackend.deleteTicket(sessionToken, id)
    ),

  importTickets: (tickets: Record<string, unknown>[]) =>
    callServerOrLocal<{ importedCount: number }>(
      '/api/tickets/import',
      {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      },
      () => localBackend.importTickets(sessionToken, tickets)
    ),

  getStats: () =>
    callServerOrLocal<AppStats>('/api/stats', undefined, () =>
      localBackend.getStats(sessionToken)
    ),

  getAnnouncements: () =>
    callServerOrLocal<{ announcements: Announcement[] }>(
      '/api/announcements',
      undefined,
      () => localBackend.getAnnouncements(sessionToken)
    ),

  createAnnouncement: (payload: {
    title: string;
    message: string;
    level: 'info' | 'warning' | 'success';
  }) =>
    callServerOrLocal<{ announcement: Announcement }>(
      '/api/announcements',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      () => localBackend.createAnnouncement(sessionToken, payload)
    ),

  deleteAnnouncement: (id: string) =>
    callServerOrLocal<{ ok: boolean }>(
      `/api/announcements/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      },
      () => localBackend.deleteAnnouncement(sessionToken, id)
    ),

  getAdminUsers: () =>
    callServerOrLocal<{ users: ManagedUser[] }>(
      '/api/admin/users',
      undefined,
      () => localBackend.getAdminUsers(sessionToken)
    ),

  deleteAdminUser: (id: string) =>
    callServerOrLocal<{ ok: boolean }>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      },
      () => localBackend.deleteAdminUser(sessionToken, id)
    ),

  getSettings: () =>
    callServerOrLocal<{ settings: AppSettings }>('/api/settings', undefined, () =>
      localBackend.getSettings(sessionToken)
    ),

  updateSettings: (payload: Partial<AppSettings>) =>
    callServerOrLocal<{ settings: AppSettings }>(
      '/api/settings',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      () => localBackend.updateSettings(sessionToken, payload)
    ),
};
