export type NavRoute =
  | 'login'
  | 'dashboard'
  | 'pusat-arsip'
  | 'pencarian'
  | 'surat-masuk'
  | 'surat-keluar'
  | 'folder-kategori'
  | 'disposisi'
  | 'favorit'
  | 'sampah'
  | 'aktivitas'
  | 'pengguna'
  | 'pengaturan'
  | 'detail-dokumen';

export type ArchiveStatus =
  | 'Baru'
  | 'Diproses'
  | 'Selesai'
  | 'Diarsipkan'
  | 'Draft'
  | 'Final'
  | 'Terkirim';

export type DispositionPriority = 'Rendah' | 'Normal' | 'Tinggi';
export type DispositionStatus = 'Menunggu' | 'Diproses' | 'Selesai';

export type UserRole = 'Super Admin' | 'Administrator' | 'Staff' | 'Viewer';
export type UserStatus = 'Aktif' | 'Nonaktif';

export type AuditAction =
  | 'LOGIN'
  | 'LOGOUT'
  | 'CREATE_ARCHIVE'
  | 'UPDATE_ARCHIVE'
  | 'UPLOAD_FILE'
  | 'DOWNLOAD_FILE'
  | 'TRASH_ARCHIVE'
  | 'RESTORE_ARCHIVE'
  | 'DELETE_PERMANENT'
  | 'CREATE_DISPOSITION'
  | 'UPDATE_DISPOSITION'
  | 'CREATE_FOLDER'
  | 'UPDATE_FOLDER'
  | 'DELETE_FOLDER'
  | 'CREATE_CATEGORY'
  | 'UPDATE_USER'
  | 'CREATE_USER'
  | 'RUN_BACKUP'
  | 'UPDATE_SETTINGS';

export type FileExtension = 'pdf' | 'docx' | 'jpg' | 'png';

export interface ArchiveDoc {
  id: string;
  nomor: string;
  judul: string;
  perihal: string;
  kategori: string;
  folderId?: string;
  tanggalSurat: string; // ISO YYYY-MM-DD
  tanggalDiterima?: string; // ISO YYYY-MM-DD
  pengirim: string;
  penerima: string;
  status: ArchiveStatus;
  fileName: string;
  fileSizeMB: number;
  fileType: FileExtension;
  fileDataUrl?: string; // optional uploaded local preview
  isFavorite: boolean;
  isPrivate: boolean;
  isiRingkas: string;
  deletedAt?: string; // ISO timestamp if in trash
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface CategoryItem {
  id: string;
  name: string;
  icon: 'inbox' | 'send' | 'file-badge' | 'calendar' | 'lock' | 'shield-alert' | 'folder';
  tone: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  description: string;
  baseCount: number; // baseline repository count to match enterprise scale
}

export interface FolderItem {
  id: string;
  name: string;
  subfoldersCount: number;
  baseFileCount: number;
  description: string;
  createdAt: string;
}

export interface DispositionItem {
  id: string;
  docId: string;
  nomorSurat: string;
  recipientName: string;
  recipientDivision: string;
  instruction: string;
  priority: DispositionPriority;
  deadline: string; // ISO YYYY-MM-DD
  status: DispositionStatus;
  createdBy: string;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string; // ISO string
  userName: string;
  action: AuditAction;
  description: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  division: string;
  createdAt: string;
}

export interface BackupRecord {
  id: string;
  timestamp: string;
  label: string;
  fileCount: number;
  sizeLabel: string;
  status: 'Berhasil' | 'Gagal';
}

export interface AppSettings {
  organizationName: string;
  appName: string;
  maxUploadMB: number;
  retentionDays: number;
  allowedFormats: string;
  storageLimitGB: number;
  baseStorageUsedGB: number;
}

export interface ArsipinState {
  isAuthenticated: boolean;
  currentUserId: string;
  archives: ArchiveDoc[];
  categories: CategoryItem[];
  folders: FolderItem[];
  dispositions: DispositionItem[];
  auditLogs: AuditLogItem[];
  users: UserAccount[];
  backups: BackupRecord[];
  settings: AppSettings;
}
