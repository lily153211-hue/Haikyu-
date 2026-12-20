import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

type UserRole = 'user' | 'admin';
type TicketStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
type TicketUrgency = 'low' | 'normal' | 'high' | 'urgent';

interface StoredUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  passwordHash: string | null;
  authProvider: 'local' | 'google';
  role: UserRole;
  createdAt: string;
}

interface TicketHistoryItem {
  id: string;
  action: string;
  by: string;
  note: string;
  at: string;
}

interface StoredTicket {
  id: string;
  ticketCode: string;
  title: string;
  category: string;
  location: string;
  urgency: TicketUrgency;
  status: TicketStatus;
  description: string;
  reporterId: string;
  reporterName: string;
  contactPhone: string;
  assignee: string;
  technicianNote: string;
  createdAt: string;
  updatedAt: string;
  rating: number | null;
  ratingComment: string;
  history: TicketHistoryItem[];
}

interface StoredAnnouncement {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'warning' | 'success';
  createdAt: string;
  createdBy: string;
}

interface AppSettings {
  organizationName: string;
  maintenanceNotice: string;
  defaultSpreadsheetId: string;
  defaultSheetName: string;
}

interface StoreData {
  admin: {
    username: string;
    passwordHash: string | null;
  };
  users: StoredUser[];
  tickets: StoredTicket[];
  announcements: StoredAnnouncement[];
  settings: AppSettings;
  ticketCounter: number;
}

interface SessionInfo {
  token: string;
  userId: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  role: UserRole;
  authProvider: 'local' | 'google';
  expiresAt: number;
}

const VALID_STATUSES = new Set<TicketStatus>(['pending', 'in_progress', 'completed', 'cancelled']);
const VALID_URGENCIES = new Set<TicketUrgency>(['low', 'normal', 'high', 'urgent']);
const VALID_LEVELS = new Set<'info' | 'warning' | 'success'>(['info', 'warning', 'success']);

const ALLOWED_CATEGORIES = [
  'คอมพิวเตอร์ / ไอที',
  'เครื่องปรับอากาศ',
  'ระบบไฟฟ้า / แสงสว่าง',
  'ประปา / สุขาภิบาล',
  'เฟอร์นิเจอร์ / อาคาร',
  'อินเทอร์เน็ต / เครือข่าย',
  'โสตทัศนูปกรณ์ / โปรเจกเตอร์',
  'อื่นๆ',
];

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const sessions = new Map<string, SessionInfo>();

function defaultStore(): StoreData {
  return {
    admin: {
      username: (process.env.ADMIN_USERNAME || 'Lily').trim() || 'Lily',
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

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = defaultStore();
      saveStore(initial);
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const base = defaultStore();
    return {
      admin: {
        username: (process.env.ADMIN_USERNAME || parsed.admin?.username || 'Lily').trim(),
        passwordHash: typeof parsed.admin?.passwordHash === 'string' ? parsed.admin.passwordHash : null,
      },
      users: Array.isArray(parsed.users) ? parsed.users : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
      settings: {
        organizationName: String(parsed.settings?.organizationName || base.settings.organizationName).slice(0, 120),
        maintenanceNotice: String(parsed.settings?.maintenanceNotice || '').slice(0, 400),
        defaultSpreadsheetId: String(parsed.settings?.defaultSpreadsheetId || '').slice(0, 120),
        defaultSheetName: String(parsed.settings?.defaultSheetName || '').slice(0, 120),
      },
      ticketCounter: typeof parsed.ticketCounter === 'number' && parsed.ticketCounter >= 1000 ? parsed.ticketCounter : 1000,
    };
  } catch (err) {
    console.error('Failed to read store.json, starting fresh:', err);
    return defaultStore();
  }
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

const store: StoreData = loadStore();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getConfiguredAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || store.admin.username || 'Lily').trim();
}

function isAdminConfigured(): boolean {
  const envPw = process.env.ADMIN_PASSWORD;
  if (typeof envPw === 'string' && envPw.length > 0) return true;
  return typeof store.admin.passwordHash === 'string' && store.admin.passwordHash.length > 0;
}

function verifyAdminPassword(candidate: string): boolean {
  const envPw = process.env.ADMIN_PASSWORD;
  if (typeof envPw === 'string' && envPw.length > 0) {
    return timingSafeStringEqual(candidate, envPw);
  }
  if (store.admin.passwordHash) {
    return verifyPassword(candidate, store.admin.passwordHash);
  }
  return false;
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeUserResponse(user: StoredUser | SessionInfo) {
  return {
    id: 'userId' in user ? user.userId : user.id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    department: user.department,
    role: user.role,
    authProvider: user.authProvider,
  };
}

function createSession(payload: Omit<SessionInfo, 'token' | 'expiresAt'>): SessionInfo {
  const token = crypto.randomBytes(32).toString('hex');
  const session: SessionInfo = {
    ...payload,
    token,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessions.set(token, session);
  return session;
}

function getSessionFromReq(req: Request): SessionInfo | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return session;
}

interface AuthedRequest extends Request {
  session?: SessionInfo;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = getSessionFromReq(req);
  if (!session) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
    return;
  }
  req.session = session;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = getSessionFromReq(req);
  if (!session) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบผู้ดูแลก่อนใช้งาน' });
    return;
  }
  if (session.role !== 'admin') {
    res.status(403).json({ error: 'สิทธิ์ไม่เพียงพอ เฉพาะผู้ดูแลระบบเท่านั้น' });
    return;
  }
  req.session = session;
  next();
}

function nextTicketCode(): string {
  store.ticketCounter += 1;
  const year = new Date().getFullYear() + 543;
  return `FX-${String(year).slice(-2)}-${store.ticketCounter}`;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers (iframe-safe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ---------------- Admin Status & First-Run Bootstrap ----------------
app.get('/api/admin/status', (_req, res) => {
  res.json({
    configured: isAdminConfigured(),
    username: getConfiguredAdminUsername(),
  });
});

app.post('/api/admin/setup', (req, res) => {
  if (isAdminConfigured()) {
    res.status(409).json({ error: 'บัญชีผู้ดูแลระบบถูกตั้งค่าไว้แล้ว' });
    return;
  }
  const username = sanitizeString(req.body?.username, 60) || getConfiguredAdminUsername();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'รหัสผ่านผู้ดูแลต้องมีความยาว 6-128 ตัวอักษร' });
    return;
  }

  store.admin.username = username;
  store.admin.passwordHash = hashPassword(password);
  saveStore(store);

  const session = createSession({
    userId: 'admin-root',
    username,
    fullName: `${username} (ผู้ดูแลระบบ)`,
    email: '',
    phone: '',
    department: 'ฝ่ายบริหารจัดการ',
    role: 'admin',
    authProvider: 'local',
  });

  res.status(201).json({
    token: session.token,
    user: safeUserResponse(session),
  });
});

// ---------------- Auth Routes ----------------
app.post('/api/auth/register', (req, res) => {
  const username = sanitizeString(req.body?.username, 40);
  const fullName = sanitizeString(req.body?.fullName, 100);
  const email = sanitizeString(req.body?.email, 120).toLowerCase();
  const phone = sanitizeString(req.body?.phone, 30);
  const department = sanitizeString(req.body?.department, 100);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (username.length < 3) {
    res.status(400).json({ error: 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร' });
    return;
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(username)) {
    res.status(400).json({ error: 'ชื่อผู้ใช้ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข . _ -' });
    return;
  }
  if (username.toLowerCase() === getConfiguredAdminUsername().toLowerCase()) {
    res.status(409).json({ error: 'ชื่อผู้ใช้นี้สงวนไว้สำหรับผู้ดูแลระบบ' });
    return;
  }
  if (fullName.length < 2) {
    res.status(400).json({ error: 'กรุณากรอกชื่อ-นามสกุล' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
    return;
  }

  const exists = store.users.some(
    (u) =>
      u.username.toLowerCase() === username.toLowerCase() ||
      (email && u.email && u.email.toLowerCase() === email)
  );
  if (exists) {
    res.status(409).json({ error: 'ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้งานแล้ว' });
    return;
  }

  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    username,
    fullName,
    email,
    phone,
    department: department || 'สมาชิกทั่วไป',
    passwordHash: hashPassword(password),
    authProvider: 'local',
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  store.users.push(newUser);
  saveStore(store);

  const session = createSession({
    userId: newUser.id,
    username: newUser.username,
    fullName: newUser.fullName,
    email: newUser.email,
    phone: newUser.phone,
    department: newUser.department,
    role: 'user',
    authProvider: 'local',
  });

  res.status(201).json({
    token: session.token,
    user: safeUserResponse(session),
  });
});

app.post('/api/auth/login', (req, res) => {
  const identifier = sanitizeString(req.body?.username, 120);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const loginAsAdmin = req.body?.asAdmin === true;

  if (!identifier || !password) {
    res.status(400).json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' });
    return;
  }

  const adminName = getConfiguredAdminUsername();
  if (identifier.toLowerCase() === adminName.toLowerCase()) {
    if (!isAdminConfigured()) {
      res.status(403).json({
        error: 'ยังไม่ได้ตั้งรหัสผ่านผู้ดูแลระบบ กรุณาตั้งค่าครั้งแรกด้านล่าง',
        needsAdminSetup: true,
      });
      return;
    }
    if (!verifyAdminPassword(password)) {
      res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านผู้ดูแลไม่ถูกต้อง' });
      return;
    }
    const session = createSession({
      userId: 'admin-root',
      username: adminName,
      fullName: `${adminName} (ผู้ดูแลระบบ)`,
      email: '',
      phone: '',
      department: 'ฝ่ายบริหารจัดการ',
      role: 'admin',
      authProvider: 'local',
    });
    res.json({ token: session.token, user: safeUserResponse(session) });
    return;
  }

  if (loginAsAdmin) {
    res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านผู้ดูแลไม่ถูกต้อง' });
    return;
  }

  const user = store.users.find(
    (u) =>
      u.username.toLowerCase() === identifier.toLowerCase() ||
      (u.email && u.email.toLowerCase() === identifier.toLowerCase())
  );

  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
    return;
  }

  const session = createSession({
    userId: user.id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    department: user.department,
    role: user.role,
    authProvider: user.authProvider,
  });

  res.json({ token: session.token, user: safeUserResponse(session) });
});

function loadFirebaseWebApiKey(): string {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
      return typeof cfg.apiKey === 'string' ? cfg.apiKey : '';
    }
  } catch {
    // ignore
  }
  return '';
}

// Verify Google/Firebase identity server-side (supports Firebase ID token even when OAuth scope is spreadsheets-only)
app.post('/api/auth/google-session', async (req, res) => {
  const accessToken = sanitizeString(req.body?.accessToken, 4096);
  const idToken = sanitizeString(req.body?.idToken, 4096);
  if (!accessToken && !idToken) {
    res.status(400).json({ error: 'ไม่พบโทเคน Google สำหรับยืนยันตัวตน' });
    return;
  }
  try {
    let profile: { sub: string; email: string; name: string } | null = null;

    const fbApiKey = loadFirebaseWebApiKey();
    if (idToken && fbApiKey) {
      const fbRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (fbRes.ok) {
        const fbData = (await fbRes.json()) as {
          users?: { localId?: string; email?: string; displayName?: string }[];
        };
        const u = fbData.users?.[0];
        if (u?.localId && u?.email) {
          profile = {
            sub: u.localId,
            email: u.email,
            name: u.displayName || u.email.split('@')[0],
          };
        }
      }
    }

    if (!profile && accessToken) {
      const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (infoRes.ok) {
        const info = (await infoRes.json()) as {
          sub?: string;
          email?: string;
          name?: string;
        };
        if (info.sub && info.email) {
          profile = {
            sub: info.sub,
            email: info.email,
            name: info.name || info.email.split('@')[0],
          };
        }
      }
    }

    if (!profile) {
      res.status(401).json({ error: 'การยืนยันตัวตนกับ Google ไม่ผ่าน กรุณาเข้าสู่ระบบใหม่อีกครั้ง' });
      return;
    }

    let user = store.users.find((u) => u.email.toLowerCase() === profile.email!.toLowerCase());
    if (!user) {
      const baseUsername = profile.email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 28) || 'member';
      const candidate =
        store.users.some((u) => u.username.toLowerCase() === baseUsername.toLowerCase()) ||
        baseUsername.toLowerCase() === getConfiguredAdminUsername().toLowerCase()
          ? `${baseUsername}_${profile.sub.slice(-4)}`
          : baseUsername;
      user = {
        id: `google-${profile.sub}`,
        username: candidate,
        fullName: sanitizeString(profile.name, 100) || profile.email,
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

    const session = createSession({
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      department: user.department,
      role: user.role,
      authProvider: 'google',
    });

    res.json({ token: session.token, user: safeUserResponse(session) });
  } catch (err) {
    console.error('Google token verification failed:', err);
    res.status(502).json({ error: 'ไม่สามารถติดต่อบริการยืนยันตัวตนของ Google ได้ในขณะนี้' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: safeUserResponse(req.session!) });
});

app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    sessions.delete(token);
  }
  res.json({ ok: true });
});

// ---------------- Tickets ----------------
app.get('/api/tickets', requireAuth, (req: AuthedRequest, res) => {
  const session = req.session!;
  const isAdmin = session.role === 'admin';
  const scope = req.query.scope === 'all' && isAdmin ? 'all' : isAdmin && req.query.scope !== 'mine' ? 'all' : 'mine';

  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  let list = scope === 'all' ? [...store.tickets] : store.tickets.filter((t) => t.reporterId === session.userId);

  if (statusFilter && VALID_STATUSES.has(statusFilter as TicketStatus)) {
    list = list.filter((t) => t.status === statusFilter);
  }
  if (search) {
    list = list.filter(
      (t) =>
        t.ticketCode.toLowerCase().includes(search) ||
        t.title.toLowerCase().includes(search) ||
        t.category.toLowerCase().includes(search) ||
        t.location.toLowerCase().includes(search) ||
        t.reporterName.toLowerCase().includes(search)
    );
  }

  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ tickets: list });
});

app.post('/api/tickets', requireAuth, (req: AuthedRequest, res) => {
  const session = req.session!;
  const title = sanitizeString(req.body?.title, 140);
  const category = sanitizeString(req.body?.category, 80);
  const location = sanitizeString(req.body?.location, 140);
  const urgencyRaw = sanitizeString(req.body?.urgency, 20) as TicketUrgency;
  const description = sanitizeString(req.body?.description, 2000);
  const contactPhone = sanitizeString(req.body?.contactPhone, 30) || session.phone;

  if (title.length < 3) {
    res.status(400).json({ error: 'กรุณากรอกหัวข้อการแจ้งซ่อมอย่างน้อย 3 ตัวอักษร' });
    return;
  }
  if (!location) {
    res.status(400).json({ error: 'กรุณาระบุสถานที่หรือห้องที่พบปัญหา' });
    return;
  }
  if (!description) {
    res.status(400).json({ error: 'กรุณากรอกรายละเอียดปัญหา' });
    return;
  }

  const urgency: TicketUrgency = VALID_URGENCIES.has(urgencyRaw) ? urgencyRaw : 'normal';
  const safeCategory = ALLOWED_CATEGORIES.includes(category) ? category : ALLOWED_CATEGORIES[0];
  const now = new Date().toISOString();

  const ticket: StoredTicket = {
    id: crypto.randomUUID(),
    ticketCode: nextTicketCode(),
    title,
    category: safeCategory,
    location,
    urgency,
    status: 'pending',
    description,
    reporterId: session.userId,
    reporterName: session.fullName,
    contactPhone,
    assignee: '',
    technicianNote: '',
    createdAt: now,
    updatedAt: now,
    rating: null,
    ratingComment: '',
    history: [
      {
        id: crypto.randomUUID(),
        action: 'สร้างใบแจ้งซ่อม',
        by: session.fullName,
        note: `แจ้งซ่อมในหมวด ${safeCategory} (${location})`,
        at: now,
      },
    ],
  };

  store.tickets.push(ticket);
  saveStore(store);
  res.status(201).json({ ticket });
});

app.patch('/api/tickets/:id', requireAuth, (req: AuthedRequest, res) => {
  const session = req.session!;
  const ticket = store.tickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'ไม่พบรายการแจ้งซ่อมนี้' });
    return;
  }

  const isAdmin = session.role === 'admin';
  const isOwner = ticket.reporterId === session.userId;
  if (!isAdmin && !isOwner) {
    res.status(403).json({ error: 'คุณไม่มีสิทธิ์แก้ไขรายการนี้' });
    return;
  }

  const now = new Date().toISOString();

  if (isAdmin) {
    const newStatus = sanitizeString(req.body?.status, 20) as TicketStatus;
    const newAssignee = typeof req.body?.assignee === 'string' ? sanitizeString(req.body.assignee, 100) : ticket.assignee;
    const newNote = typeof req.body?.technicianNote === 'string' ? sanitizeString(req.body.technicianNote, 1000) : ticket.technicianNote;
    const newUrgency = sanitizeString(req.body?.urgency, 20) as TicketUrgency;

    const changes: string[] = [];
    if (newStatus && VALID_STATUSES.has(newStatus) && newStatus !== ticket.status) {
      ticket.status = newStatus;
      const statusLabelMap: Record<TicketStatus, string> = {
        pending: 'รอดำเนินการ',
        in_progress: 'กำลังดำเนินการ',
        completed: 'ซ่อมเสร็จสิ้น',
        cancelled: 'ยกเลิก',
      };
      changes.push(`เปลี่ยนสถานะเป็น "${statusLabelMap[newStatus]}"`);
    }
    if (newUrgency && VALID_URGENCIES.has(newUrgency) && newUrgency !== ticket.urgency) {
      ticket.urgency = newUrgency;
      changes.push(`ปรับความเร่งด่วน`);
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
        id: crypto.randomUUID(),
        action: changes.join(' · '),
        by: session.fullName,
        note: newNote || '',
        at: now,
      });
    }
  } else {
    // Owner actions: cancel pending ticket, or rate completed ticket
    if (req.body?.action === 'cancel' && ticket.status === 'pending') {
      ticket.status = 'cancelled';
      ticket.updatedAt = now;
      ticket.history.push({
        id: crypto.randomUUID(),
        action: 'ผู้แจ้งยกเลิกรายการ',
        by: session.fullName,
        note: sanitizeString(req.body?.note, 300),
        at: now,
      });
    } else if (req.body?.action === 'rate' && ticket.status === 'completed') {
      const ratingNum = Number(req.body?.rating);
      if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        res.status(400).json({ error: 'คะแนนความพึงพอใจต้องอยู่ระหว่าง 1 ถึง 5' });
        return;
      }
      ticket.rating = ratingNum;
      ticket.ratingComment = sanitizeString(req.body?.ratingComment, 400);
      ticket.updatedAt = now;
      ticket.history.push({
        id: crypto.randomUUID(),
        action: `ให้คะแนนความพึงพอใจ ${ratingNum}/5`,
        by: session.fullName,
        note: ticket.ratingComment,
        at: now,
      });
    } else {
      res.status(400).json({ error: 'ไม่สามารถดำเนินการนี้กับสถานะปัจจุบันของใบแจ้งซ่อมได้' });
      return;
    }
  }

  saveStore(store);
  res.json({ ticket });
});

app.delete('/api/tickets/:id', requireAuth, (req: AuthedRequest, res) => {
  const session = req.session!;
  const idx = store.tickets.findIndex((t) => t.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'ไม่พบรายการแจ้งซ่อมนี้' });
    return;
  }
  const ticket = store.tickets[idx];
  if (session.role !== 'admin' && ticket.reporterId !== session.userId) {
    res.status(403).json({ error: 'คุณไม่มีสิทธิ์ลบรายการนี้' });
    return;
  }
  store.tickets.splice(idx, 1);
  saveStore(store);
  res.json({ ok: true });
});

// Bulk import tickets fetched from Google Sheets
app.post('/api/tickets/import', requireAuth, (req: AuthedRequest, res) => {
  const session = req.session!;
  const rawRows = req.body?.tickets;
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    res.status(400).json({ error: 'ไม่พบรายการสำหรับนำเข้า' });
    return;
  }
  if (rawRows.length > 200) {
    res.status(400).json({ error: 'นำเข้าได้สูงสุด 200 รายการต่อครั้ง' });
    return;
  }

  const now = new Date().toISOString();
  let importedCount = 0;

  for (const row of rawRows) {
    const title = sanitizeString(row?.title, 140);
    if (!title) continue;
    const rawCode = sanitizeString(row?.ticketCode, 40);
    if (rawCode && store.tickets.some((t) => t.ticketCode === rawCode)) {
      continue;
    }
    const category = sanitizeString(row?.category, 80);
    const statusRaw = sanitizeString(row?.status, 20) as TicketStatus;
    const urgencyRaw = sanitizeString(row?.urgency, 20) as TicketUrgency;
    const ticket: StoredTicket = {
      id: crypto.randomUUID(),
      ticketCode: rawCode || nextTicketCode(),
      title,
      category: ALLOWED_CATEGORIES.includes(category) ? category : 'อื่นๆ',
      location: sanitizeString(row?.location, 140) || 'ไม่ระบุสถานที่',
      urgency: VALID_URGENCIES.has(urgencyRaw) ? urgencyRaw : 'normal',
      status: VALID_STATUSES.has(statusRaw) ? statusRaw : 'pending',
      description: sanitizeString(row?.description, 2000) || '-',
      reporterId: session.userId,
      reporterName: sanitizeString(row?.reporterName, 100) || session.fullName,
      contactPhone: sanitizeString(row?.contactPhone, 30),
      assignee: sanitizeString(row?.assignee, 100),
      technicianNote: sanitizeString(row?.technicianNote, 1000),
      createdAt: sanitizeString(row?.createdAt, 40) || now,
      updatedAt: now,
      rating: null,
      ratingComment: '',
      history: [
        {
          id: crypto.randomUUID(),
          action: 'นำเข้าจาก Google Sheets',
          by: session.fullName,
          note: rawCode ? `รหัสเดิม ${rawCode}` : '',
          at: now,
        },
      ],
    };
    store.tickets.push(ticket);
    importedCount += 1;
  }

  saveStore(store);
  res.json({ importedCount });
});

// ---------------- Stats ----------------
app.get('/api/stats', requireAuth, (req: AuthedRequest, res) => {
  const session = req.session!;
  const isAdmin = session.role === 'admin';
  const relevantTickets = isAdmin ? store.tickets : store.tickets.filter((t) => t.reporterId === session.userId);

  const byStatus = {
    pending: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
  };
  const byCategory: Record<string, number> = {};
  const byUrgency = {
    low: 0,
    normal: 0,
    high: 0,
    urgent: 0,
  };

  let ratingSum = 0;
  let ratingCount = 0;

  for (const t of relevantTickets) {
    byStatus[t.status] += 1;
    byUrgency[t.urgency] += 1;
    byCategory[t.category] = (byCategory[t.category] || 0) + 1;
    if (typeof t.rating === 'number') {
      ratingSum += t.rating;
      ratingCount += 1;
    }
  }

  res.json({
    totalTickets: relevantTickets.length,
    byStatus,
    byUrgency,
    byCategory: Object.entries(byCategory).map(([name, count]) => ({ name, count })),
    avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : null,
    ratingCount,
    totalUsers: isAdmin ? store.users.length : undefined,
    totalAnnouncements: store.announcements.length,
  });
});

// ---------------- Announcements ----------------
app.get('/api/announcements', requireAuth, (_req, res) => {
  const sorted = [...store.announcements].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json({ announcements: sorted });
});

app.post('/api/announcements', requireAdmin, (req: AuthedRequest, res) => {
  const title = sanitizeString(req.body?.title, 120);
  const message = sanitizeString(req.body?.message, 1000);
  const levelRaw = sanitizeString(req.body?.level, 20) as 'info' | 'warning' | 'success';
  if (!title || !message) {
    res.status(400).json({ error: 'กรุณากรอกหัวข้อและเนื้อหาประกาศ' });
    return;
  }
  const announcement: StoredAnnouncement = {
    id: crypto.randomUUID(),
    title,
    message,
    level: VALID_LEVELS.has(levelRaw) ? levelRaw : 'info',
    createdAt: new Date().toISOString(),
    createdBy: req.session!.fullName,
  };
  store.announcements.push(announcement);
  saveStore(store);
  res.status(201).json({ announcement });
});

app.delete('/api/announcements/:id', requireAdmin, (req, res) => {
  const idx = store.announcements.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'ไม่พบประกาศนี้' });
    return;
  }
  store.announcements.splice(idx, 1);
  saveStore(store);
  res.json({ ok: true });
});

// ---------------- Admin Users & Settings ----------------
app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const users = store.users.map((u) => ({
    ...safeUserResponse(u),
    createdAt: u.createdAt,
    ticketCount: store.tickets.filter((t) => t.reporterId === u.id).length,
  }));
  res.json({ users });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const idx = store.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'ไม่พบผู้ใช้งานนี้' });
    return;
  }
  const target = store.users[idx];
  store.users.splice(idx, 1);
  // Invalidate any active session for removed user
  for (const [token, s] of sessions.entries()) {
    if (s.userId === target.id) {
      sessions.delete(token);
    }
  }
  saveStore(store);
  res.json({ ok: true });
});

app.get('/api/settings', requireAuth, (_req, res) => {
  res.json({ settings: store.settings });
});

app.patch('/api/settings', requireAdmin, (req, res) => {
  if (typeof req.body?.organizationName === 'string') {
    store.settings.organizationName = sanitizeString(req.body.organizationName, 120) || 'แจ้งซ่อมออนไลน์';
  }
  if (typeof req.body?.maintenanceNotice === 'string') {
    store.settings.maintenanceNotice = sanitizeString(req.body.maintenanceNotice, 400);
  }
  if (typeof req.body?.defaultSpreadsheetId === 'string') {
    store.settings.defaultSpreadsheetId = sanitizeString(req.body.defaultSpreadsheetId, 120);
  }
  if (typeof req.body?.defaultSheetName === 'string') {
    store.settings.defaultSheetName = sanitizeString(req.body.defaultSheetName, 120);
  }
  saveStore(store);
  res.json({ settings: store.settings });
});

// ---------------- Frontend Hosting (Vite in dev, static dist in prod) ----------------
async function startServer() {
  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`แจ้งซ่อมออนไลน์ server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
