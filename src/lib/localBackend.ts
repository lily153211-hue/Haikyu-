import {
  REPAIR_CATEGORIES,
  STATUS_LABELS,
  type Announcement,
  type AppSettings,
  type AppStats,
  type AuthUser,
  type ManagedUser,
  type RepairTicket,
  type TicketStatus,
  type TicketUrgency,
} from '../types';

const LOCAL_STORE_KEY = 'fixcare_local_backend_v1';
const DEFAULT_ADMIN_USERNAME = 'Lily';

interface StoredLocalUser extends AuthUser {
  passwordHash: string | null; // "saltHex:hashHex" via PBKDF2-SHA256
  createdAt: string;
}

interface LocalStoreData {
  admin: {
    username: string;
    passwordHash: string | null;
  };
  users: StoredLocalUser[];
  tickets: RepairTicket[];
  announcements: Announcement[];
  settings: AppSettings;
  ticketCounter: number;
}

interface LocalSession {
  token: string;
  user: AuthUser;
  expiresAt: number;
}

// Keep active session tokens strictly in memory (never localStorage / sessionStorage)
const activeSessions = new Map<string, LocalSession>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

const VALID_STATUSES = new Set<TicketStatus>(['pending', 'in_progress', 'completed', 'cancelled']);
const VALID_URGENCIES = new Set<TicketUrgency>(['low', 'normal', 'high', 'urgent']);
const ALLOWED_CATEGORIES: readonly string[] = REPAIR_CATEGORIES;

function createError(message: string, status: number, extra?: { needsAdminSetup?: boolean }) {
  const err = new Error(message) as Error & { status?: number; needsAdminSetup?: boolean };
  err.status = status;
  if (extra?.needsAdminSetup) {
    err.needsAdminSetup = true;
  }
  return err;
}

function sanitize(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const arr = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < arr.length; i += 1) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPassword(password: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
    key,
    256
  );
  return `${bytesToHex(salt)}:${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored || !stored.includes(':')) return false;
  const [saltHex, expectedHex] = stored.split(':');
  if (!saltHex || !expectedHex) return false;
  const enc = new TextEncoder();
  const salt = hexToBytes(saltHex);
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100_000, hash: 'SHA-256' },
    key,
    256
  );
  return constantTimeEqual(bytesToHex(new Uint8Array(bits)), expectedHex);
}

function defaultStore(): LocalStoreData {
  return {
    admin: {
      username: DEFAULT_ADMIN_USERNAME,
      passwordHash: null,
    },
    users: [],
    tickets: [],
    announcements: [],
    settings: {
      organizationName: 'แจ้งซ่อมออนไลน์',
      maintenanceNotice: '',
      defaultSpreadsheetId: '',
      defaultSheetName: '',
    },
    ticketCounter: 1000,
  };
}

function loadStore(): LocalStoreData {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) return defaultStore();
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    const base = defaultStore();
    return {
      admin: {
        username: sanitize(parsed.admin?.username, 60) || DEFAULT_ADMIN_USERNAME,
        passwordHash: typeof parsed.admin?.passwordHash === 'string' ? parsed.admin.passwordHash : null,
      },
      users: Array.isArray(parsed.users) ? parsed.users : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
      },
      ticketCounter: typeof parsed.ticketCounter === 'number' ? parsed.ticketCounter : 1000,
    };
  } catch {
    return defaultStore();
  }
}

function saveStore(data: LocalStoreData): void {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function createSession(user: AuthUser): LocalSession {
  const token = bytesToHex(crypto.getRandomValues(new Uint8Array(24)));
  const session: LocalSession = {
    token,
    user: { ...user },
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  activeSessions.set(token, session);
  return session;
}

function requireSession(token: string | null): LocalSession {
  if (!token) throw createError('กรุณาเข้าสู่ระบบก่อนใช้งาน', 401);
  const session = activeSessions.get(token);
  if (!session || Date.now() > session.expiresAt) {
    if (session) activeSessions.delete(token);
    throw createError('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่', 401);
  }
  return session;
}

function requireAdmin(token: string | null): LocalSession {
  const session = requireSession(token);
  if (session.user.role !== 'admin') {
    throw createError('สิทธิ์ไม่เพียงพอ เฉพาะผู้ดูแลระบบเท่านั้น', 403);
  }
  return session;
}

function safeUser(u: StoredLocalUser): AuthUser {
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    department: u.department,
    role: u.role,
    authProvider: u.authProvider,
  };
}

function nextTicketCode(store: LocalStoreData): string {
  store.ticketCounter += 1;
  const year = new Date().getFullYear() + 543;
  return `FX-${String(year).slice(-2)}-${store.ticketCounter}`;
}

export const localBackend = {
  getAdminStatus: async () => {
    const store = loadStore();
    return {
      configured: Boolean(store.admin.passwordHash),
      username: store.admin.username || DEFAULT_ADMIN_USERNAME,
    };
  },

  setupAdmin: async (username: string, password: string) => {
    const store = loadStore();
    if (store.admin.passwordHash) {
      throw createError('บัญชีผู้ดูแลระบบถูกตั้งค่าไว้แล้ว', 409);
    }
    const cleanName = sanitize(username, 60) || store.admin.username || DEFAULT_ADMIN_USERNAME;
    if (password.length < 6 || password.length > 128) {
      throw createError('รหัสผ่านผู้ดูแลต้องมีความยาว 6-128 ตัวอักษร', 400);
    }
    store.admin.username = cleanName;
    store.admin.passwordHash = await hashPassword(password);
    saveStore(store);

    const adminUser: AuthUser = {
      id: 'admin-root',
      username: cleanName,
      fullName: `${cleanName} (ผู้ดูแลระบบ)`,
      email: '',
      phone: '',
      department: 'ฝ่ายบริหารจัดการ',
      role: 'admin',
      authProvider: 'local',
    };
    const session = createSession(adminUser);
    return { token: session.token, user: session.user };
  },

  register: async (payload: {
    username: string;
    fullName: string;
    email: string;
    phone: string;
    department: string;
    password: string;
  }) => {
    const store = loadStore();
    const username = sanitize(payload.username, 40);
    const fullName = sanitize(payload.fullName, 100);
    const email = sanitize(payload.email, 120).toLowerCase();
    const phone = sanitize(payload.phone, 30);
    const department = sanitize(payload.department, 100);
    const password = payload.password || '';

    if (username.length < 3) {
      throw createError('ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร', 400);
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(username)) {
      throw createError('ชื่อผู้ใช้ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข . _ -', 400);
    }
    if (username.toLowerCase() === (store.admin.username || DEFAULT_ADMIN_USERNAME).toLowerCase()) {
      throw createError('ชื่อผู้ใช้นี้สงวนไว้สำหรับผู้ดูแลระบบ', 409);
    }
    if (fullName.length < 2) {
      throw createError('กรุณากรอกชื่อ-นามสกุล', 400);
    }
    if (password.length < 6 || password.length > 128) {
      throw createError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 400);
    }
    const exists = store.users.some(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() ||
        (email && u.email && u.email.toLowerCase() === email)
    );
    if (exists) {
      throw createError('ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้งานแล้ว', 409);
    }

    const newUser: StoredLocalUser = {
      id: makeId(),
      username,
      fullName,
      email,
      phone,
      department: department || 'สมาชิกทั่วไป',
      passwordHash: await hashPassword(password),
      authProvider: 'local',
      role: 'user',
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveStore(store);

    const session = createSession(safeUser(newUser));
    return { token: session.token, user: session.user };
  },

  login: async (usernameInput: string, passwordInput: string, asAdmin = false) => {
    const store = loadStore();
    const identifier = sanitize(usernameInput, 120);
    const password = passwordInput || '';
    if (!identifier || !password) {
      throw createError('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน', 400);
    }

    const adminName = store.admin.username || DEFAULT_ADMIN_USERNAME;
    if (asAdmin || identifier.toLowerCase() === adminName.toLowerCase()) {
      if (!store.admin.passwordHash) {
        throw createError('ยังไม่ได้ตั้งรหัสผ่านผู้ดูแลระบบ กรุณาตั้งค่าครั้งแรกด้านล่าง', 403, {
          needsAdminSetup: true,
        });
      }
      if (identifier.toLowerCase() !== adminName.toLowerCase()) {
        throw createError('ชื่อผู้ดูแลระบบหรือรหัสผ่านไม่ถูกต้อง', 401);
      }
      const ok = await verifyPassword(password, store.admin.passwordHash);
      if (!ok) {
        throw createError('ชื่อผู้ดูแลระบบหรือรหัสผ่านไม่ถูกต้อง', 401);
      }
      const adminUser: AuthUser = {
        id: 'admin-root',
        username: adminName,
        fullName: `${adminName} (ผู้ดูแลระบบ)`,
        email: '',
        phone: '',
        department: 'ฝ่ายบริหารจัดการ',
        role: 'admin',
        authProvider: 'local',
      };
      const session = createSession(adminUser);
      return { token: session.token, user: session.user };
    }

    const user = store.users.find(
      (u) =>
        u.username.toLowerCase() === identifier.toLowerCase() ||
        (u.email && u.email.toLowerCase() === identifier.toLowerCase())
    );
    if (!user || user.authProvider !== 'local' || !user.passwordHash) {
      throw createError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 401);
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      throw createError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 401);
    }
    const session = createSession(safeUser(user));
    return { token: session.token, user: session.user };
  },

  googleSession: async (profile?: { uid: string; email: string; displayName: string }) => {
    if (!profile?.uid || !profile?.email) {
      throw createError('การยืนยันตัวตนกับ Google ไม่ผ่าน กรุณาเข้าสู่ระบบใหม่อีกครั้ง', 401);
    }
    const store = loadStore();
    let user = store.users.find((u) => u.email.toLowerCase() === profile.email.toLowerCase());
    if (!user) {
      const adminName = store.admin.username || DEFAULT_ADMIN_USERNAME;
      const baseUsername =
        profile.email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 28) || 'member';
      const candidate =
        store.users.some((u) => u.username.toLowerCase() === baseUsername.toLowerCase()) ||
        baseUsername.toLowerCase() === adminName.toLowerCase()
          ? `${baseUsername}_${profile.uid.slice(-4)}`
          : baseUsername;
      user = {
        id: `google-${profile.uid}`,
        username: candidate,
        fullName: sanitize(profile.displayName, 100) || profile.email,
        email: profile.email.toLowerCase(),
        phone: '',
        department: 'บัญชี Google',
        passwordHash: null,
        authProvider: 'google',
        role: 'user',
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
      saveStore(store);
    }
    const session = createSession(safeUser(user));
    return { token: session.token, user: session.user };
  },

  me: async (token: string | null) => {
    const session = requireSession(token);
    return { user: session.user };
  },

  logout: async (token: string | null) => {
    if (token) activeSessions.delete(token);
    return { ok: true };
  },

  getTickets: async (
    token: string | null,
    params?: { scope?: 'all' | 'mine'; status?: string; q?: string }
  ) => {
    const session = requireSession(token);
    const store = loadStore();
    const isAdmin = session.user.role === 'admin';
    let list = [...store.tickets];

    if (!isAdmin || params?.scope === 'mine') {
      list = list.filter((t) => t.reporterId === session.user.id);
    }
    if (params?.status && params.status !== 'all') {
      list = list.filter((t) => t.status === params.status);
    }
    if (params?.q) {
      const q = params.q.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.ticketCode.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return { tickets: list };
  },

  createTicket: async (
    token: string | null,
    payload: {
      title: string;
      category: string;
      location: string;
      urgency: TicketUrgency;
      description: string;
      contactPhone: string;
    }
  ) => {
    const session = requireSession(token);
    const store = loadStore();
    const title = sanitize(payload.title, 140);
    const category = sanitize(payload.category, 80);
    const location = sanitize(payload.location, 140);
    const urgency: TicketUrgency = VALID_URGENCIES.has(payload.urgency) ? payload.urgency : 'normal';
    const description = sanitize(payload.description, 2000);
    const contactPhone = sanitize(payload.contactPhone, 30);

    if (title.length < 3) throw createError('กรุณากรอกหัวข้อปัญหาที่ต้องการแจ้งซ่อม', 400);
    if (!ALLOWED_CATEGORIES.includes(category)) throw createError('หมวดหมู่งานซ่อมไม่ถูกต้อง', 400);
    if (!location) throw createError('กรุณาระบุสถานที่หรือห้องที่พบปัญหา', 400);

    const now = new Date().toISOString();
    const ticket: RepairTicket = {
      id: makeId(),
      ticketCode: nextTicketCode(store),
      title,
      category,
      location,
      urgency,
      status: 'pending',
      description: description || '-',
      reporterId: session.user.id,
      reporterName: session.user.fullName,
      contactPhone: contactPhone || session.user.phone || '',
      assignee: '',
      technicianNote: '',
      createdAt: now,
      updatedAt: now,
      rating: null,
      ratingComment: '',
      history: [
        {
          id: makeId(),
          action: 'สร้างใบแจ้งซ่อม',
          by: session.user.fullName,
          note: `ความเร่งด่วน: ${urgency}`,
          at: now,
        },
      ],
    };
    store.tickets.push(ticket);
    saveStore(store);
    return { ticket };
  },

  updateTicket: async (token: string | null, id: string, payload: Record<string, unknown>) => {
    const session = requireSession(token);
    const store = loadStore();
    const ticket = store.tickets.find((t) => t.id === id);
    if (!ticket) throw createError('ไม่พบรายการแจ้งซ่อมนี้', 404);

    const isAdmin = session.user.role === 'admin';
    const isOwner = ticket.reporterId === session.user.id;
    if (!isAdmin && !isOwner) throw createError('คุณไม่มีสิทธิ์แก้ไขรายการนี้', 403);

    const now = new Date().toISOString();
    if (isAdmin) {
      const newStatus = sanitize(payload.status, 20) as TicketStatus;
      const newAssignee =
        typeof payload.assignee === 'string' ? sanitize(payload.assignee, 100) : ticket.assignee;
      const newNote =
        typeof payload.technicianNote === 'string'
          ? sanitize(payload.technicianNote, 1000)
          : ticket.technicianNote;
      const newUrgency = sanitize(payload.urgency, 20) as TicketUrgency;

      const changes: string[] = [];
      if (newStatus && VALID_STATUSES.has(newStatus) && newStatus !== ticket.status) {
        ticket.status = newStatus;
        changes.push(`เปลี่ยนสถานะเป็น "${STATUS_LABELS[newStatus]}"`);
      }
      if (newUrgency && VALID_URGENCIES.has(newUrgency) && newUrgency !== ticket.urgency) {
        ticket.urgency = newUrgency;
        changes.push('ปรับความเร่งด่วน');
      }
      if (newAssignee !== ticket.assignee) {
        ticket.assignee = newAssignee;
        changes.push(newAssignee ? `มอบหมายช่าง: ${newAssignee}` : 'ยกเลิกการมอบหมายช่าง');
      }
      if (newNote !== ticket.technicianNote) {
        ticket.technicianNote = newNote;
        changes.push('อัปเดตหมายเหตุช่าง');
      }
      if (changes.length > 0) {
        ticket.updatedAt = now;
        ticket.history.push({
          id: makeId(),
          action: changes.join(' · '),
          by: session.user.fullName,
          note: newNote || '',
          at: now,
        });
      }
    } else if (payload.action === 'cancel' && ticket.status === 'pending') {
      ticket.status = 'cancelled';
      ticket.updatedAt = now;
      ticket.history.push({
        id: makeId(),
        action: 'ผู้แจ้งยกเลิกรายการ',
        by: session.user.fullName,
        note: sanitize(payload.note, 300),
        at: now,
      });
    } else if (payload.action === 'rate' && ticket.status === 'completed') {
      const ratingNum = Number(payload.rating);
      if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        throw createError('คะแนนความพึงพอใจต้องอยู่ระหว่าง 1 ถึง 5', 400);
      }
      ticket.rating = ratingNum;
      ticket.ratingComment = sanitize(payload.ratingComment, 400);
      ticket.updatedAt = now;
      ticket.history.push({
        id: makeId(),
        action: `ให้คะแนนความพึงพอใจ ${ratingNum}/5`,
        by: session.user.fullName,
        note: ticket.ratingComment,
        at: now,
      });
    } else {
      throw createError('ไม่สามารถดำเนินการนี้กับสถานะปัจจุบันของใบแจ้งซ่อมได้', 400);
    }

    saveStore(store);
    return { ticket };
  },

  deleteTicket: async (token: string | null, id: string) => {
    const session = requireSession(token);
    const store = loadStore();
    const idx = store.tickets.findIndex((t) => t.id === id);
    if (idx === -1) throw createError('ไม่พบรายการแจ้งซ่อมนี้', 404);
    const ticket = store.tickets[idx];
    if (session.user.role !== 'admin' && ticket.reporterId !== session.user.id) {
      throw createError('คุณไม่มีสิทธิ์ลบรายการนี้', 403);
    }
    store.tickets.splice(idx, 1);
    saveStore(store);
    return { ok: true };
  },

  importTickets: async (token: string | null, rawRows: Record<string, unknown>[]) => {
    const session = requireSession(token);
    if (!Array.isArray(rawRows) || rawRows.length === 0) {
      throw createError('ไม่พบรายการสำหรับนำเข้า', 400);
    }
    if (rawRows.length > 200) {
      throw createError('นำเข้าได้สูงสุด 200 รายการต่อครั้ง', 400);
    }
    const store = loadStore();
    const now = new Date().toISOString();
    let importedCount = 0;

    for (const row of rawRows) {
      const title = sanitize(row?.title, 140);
      if (!title) continue;
      const rawCode = sanitize(row?.ticketCode, 40);
      if (rawCode && store.tickets.some((t) => t.ticketCode === rawCode)) continue;
      const category = sanitize(row?.category, 80);
      const statusRaw = sanitize(row?.status, 20) as TicketStatus;
      const urgencyRaw = sanitize(row?.urgency, 20) as TicketUrgency;
      const ticket: RepairTicket = {
        id: makeId(),
        ticketCode: rawCode || nextTicketCode(store),
        title,
        category: ALLOWED_CATEGORIES.includes(category) ? category : 'อื่นๆ',
        location: sanitize(row?.location, 140) || 'ไม่ระบุสถานที่',
        urgency: VALID_URGENCIES.has(urgencyRaw) ? urgencyRaw : 'normal',
        status: VALID_STATUSES.has(statusRaw) ? statusRaw : 'pending',
        description: sanitize(row?.description, 2000) || '-',
        reporterId: session.user.id,
        reporterName: sanitize(row?.reporterName, 100) || session.user.fullName,
        contactPhone: sanitize(row?.contactPhone, 30),
        assignee: sanitize(row?.assignee, 100),
        technicianNote: sanitize(row?.technicianNote, 1000),
        createdAt: sanitize(row?.createdAt, 40) || now,
        updatedAt: now,
        rating: null,
        ratingComment: '',
        history: [
          {
            id: makeId(),
            action: 'นำเข้าจาก Google Sheets',
            by: session.user.fullName,
            note: rawCode ? `รหัสเดิม ${rawCode}` : '',
            at: now,
          },
        ],
      };
      store.tickets.push(ticket);
      importedCount += 1;
    }

    saveStore(store);
    return { importedCount };
  },

  getStats: async (token: string | null): Promise<AppStats> => {
    const session = requireSession(token);
    const store = loadStore();
    const isAdmin = session.user.role === 'admin';
    const relevant = isAdmin
      ? store.tickets
      : store.tickets.filter((t) => t.reporterId === session.user.id);

    const byStatus = { pending: 0, in_progress: 0, completed: 0, cancelled: 0 };
    const byUrgency = { low: 0, normal: 0, high: 0, urgent: 0 };
    const byCategory: Record<string, number> = {};
    let ratingSum = 0;
    let ratingCount = 0;

    for (const t of relevant) {
      byStatus[t.status] += 1;
      byUrgency[t.urgency] += 1;
      byCategory[t.category] = (byCategory[t.category] || 0) + 1;
      if (typeof t.rating === 'number') {
        ratingSum += t.rating;
        ratingCount += 1;
      }
    }

    return {
      totalTickets: relevant.length,
      byStatus,
      byUrgency,
      byCategory: Object.entries(byCategory).map(([name, count]) => ({ name, count })),
      avgRating: ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : null,
      ratingCount,
      totalUsers: isAdmin ? store.users.length : undefined,
      totalAnnouncements: store.announcements.length,
    };
  },

  getAnnouncements: async (token: string | null) => {
    requireSession(token);
    const store = loadStore();
    return { announcements: store.announcements };
  },

  createAnnouncement: async (
    token: string | null,
    payload: { title: string; message: string; level: 'info' | 'warning' | 'success' }
  ) => {
    const session = requireAdmin(token);
    const store = loadStore();
    const title = sanitize(payload.title, 140);
    const message = sanitize(payload.message, 1000);
    if (!title || !message) throw createError('กรุณากรอกหัวข้อและข้อความประกาศ', 400);
    const level = payload.level === 'warning' || payload.level === 'success' ? payload.level : 'info';
    const ann: Announcement = {
      id: makeId(),
      title,
      message,
      level,
      createdAt: new Date().toISOString(),
      createdBy: session.user.fullName,
    };
    store.announcements.unshift(ann);
    saveStore(store);
    return { announcement: ann };
  },

  deleteAnnouncement: async (token: string | null, id: string) => {
    requireAdmin(token);
    const store = loadStore();
    const idx = store.announcements.findIndex((a) => a.id === id);
    if (idx === -1) throw createError('ไม่พบประกาศนี้', 404);
    store.announcements.splice(idx, 1);
    saveStore(store);
    return { ok: true };
  },

  getAdminUsers: async (token: string | null): Promise<{ users: ManagedUser[] }> => {
    requireAdmin(token);
    const store = loadStore();
    const users: ManagedUser[] = store.users.map((u) => ({
      ...safeUser(u),
      createdAt: u.createdAt,
      ticketCount: store.tickets.filter((t) => t.reporterId === u.id).length,
    }));
    return { users };
  },

  deleteAdminUser: async (token: string | null, id: string) => {
    requireAdmin(token);
    const store = loadStore();
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) throw createError('ไม่พบผู้ใช้งานนี้', 404);
    const target = store.users[idx];
    store.users.splice(idx, 1);
    for (const [tok, s] of activeSessions.entries()) {
      if (s.user.id === target.id) activeSessions.delete(tok);
    }
    saveStore(store);
    return { ok: true };
  },

  getSettings: async (token: string | null) => {
    requireSession(token);
    const store = loadStore();
    return { settings: store.settings };
  },

  updateSettings: async (token: string | null, payload: Partial<AppSettings>) => {
    requireAdmin(token);
    const store = loadStore();
    if (typeof payload.organizationName === 'string') {
      store.settings.organizationName = sanitize(payload.organizationName, 120) || 'แจ้งซ่อมออนไลน์';
    }
    if (typeof payload.maintenanceNotice === 'string') {
      store.settings.maintenanceNotice = sanitize(payload.maintenanceNotice, 400);
    }
    if (typeof payload.defaultSpreadsheetId === 'string') {
      store.settings.defaultSpreadsheetId = sanitize(payload.defaultSpreadsheetId, 120);
    }
    if (typeof payload.defaultSheetName === 'string') {
      store.settings.defaultSheetName = sanitize(payload.defaultSheetName, 120);
    }
    saveStore(store);
    return { settings: store.settings };
  },
};
