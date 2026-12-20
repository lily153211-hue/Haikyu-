export type ThemeId =
  | 'snow'
  | 'autumn'
  | 'sakura'
  | 'forest'
  | 'midnight'
  | 'ocean'
  | 'lantern';

export type DecorationLevel = 'rich' | 'light' | 'off';

export type TicketStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type TicketUrgency = 'low' | 'normal' | 'high' | 'urgent';

export type AppView =
  | 'dashboard'
  | 'tickets'
  | 'sheets'
  | 'announcements'
  | 'themes'
  | 'admin';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  role: 'user' | 'admin';
  authProvider: 'local' | 'google';
}

export interface ManagedUser extends AuthUser {
  createdAt: string;
  ticketCount: number;
}

export interface TicketHistoryItem {
  id: string;
  action: string;
  by: string;
  note: string;
  at: string;
}

export interface RepairTicket {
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

export interface Announcement {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'warning' | 'success';
  createdAt: string;
  createdBy: string;
}

export interface AppSettings {
  organizationName: string;
  maintenanceNotice: string;
  defaultSpreadsheetId: string;
  defaultSheetName: string;
}

export interface AppStats {
  totalTickets: number;
  byStatus: {
    pending: number;
    in_progress: number;
    completed: number;
    cancelled: number;
  };
  byUrgency: {
    low: number;
    normal: number;
    high: number;
    urgent: number;
  };
  byCategory: { name: string; count: number }[];
  avgRating: number | null;
  ratingCount: number;
  totalUsers?: number;
  totalAnnouncements: number;
}

export interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void | Promise<void>;
}

export const REPAIR_CATEGORIES = [
  'คอมพิวเตอร์ / ไอที',
  'เครื่องปรับอากาศ',
  'ระบบไฟฟ้า / แสงสว่าง',
  'ประปา / สุขาภิบาล',
  'เฟอร์นิเจอร์ / อาคาร',
  'อินเทอร์เน็ต / เครือข่าย',
  'โสตทัศนูปกรณ์ / โปรเจกเตอร์',
  'อื่นๆ',
] as const;

export const STATUS_LABELS: Record<TicketStatus, string> = {
  pending: 'รอดำเนินการ',
  in_progress: 'กำลังดำเนินการ',
  completed: 'ซ่อมเสร็จสิ้น',
  cancelled: 'ยกเลิก',
};

export const STATUS_COLORS: Record<TicketStatus, string> = {
  pending: '#d97706',
  in_progress: '#2563eb',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

export const URGENCY_LABELS: Record<TicketUrgency, string> = {
  low: 'ต่ำ',
  normal: 'ปกติ',
  high: 'เร่งด่วน',
  urgent: 'วิกฤต',
};

export const URGENCY_COLORS: Record<TicketUrgency, string> = {
  low: '#64748b',
  normal: '#0d7a8a',
  high: '#d97706',
  urgent: '#dc2626',
};
