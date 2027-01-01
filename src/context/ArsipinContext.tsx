import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppSettings,
  ArchiveDoc,
  ArsipinState,
  CategoryItem,
  DispositionItem,
  DispositionStatus,
  NavRoute,
  UserAccount,
} from '../types/arsipin';
import { downloadDocumentFile, downloadJsonBackup } from '../utils/formatters';
import { initialSeedState } from '../data/seedData';

interface ToastState {
  message: string;
  tone: 'default' | 'success' | 'danger';
}

const emptyState: ArsipinState = {
  isAuthenticated: false,
  currentUserId: '',
  archives: [],
  categories: [],
  folders: [],
  dispositions: [],
  auditLogs: [],
  users: [],
  settings: {
    appName: 'ARSIPIN',
    organizationName: 'BREN Digital Solutions',
    enableDisposition: true,
    enableUserManagement: true,
    retentionDays: 30,
    maxUploadMB: 25,
  } as any,
  backups: [],
};

interface ArsipinContextValue {
  state: ArsipinState;
  currentUser: UserAccount;
  route: NavRoute;
  previousRoute: NavRoute;
  selectedDocId: string | null;
  globalSearch: string;
  categoryFilterPreset: string;
  folderFilterPreset: string;
  toast: ToastState | null;
  isLoading: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  navigate: (next: NavRoute, options?: { docId?: string; category?: string; folderId?: string }) => void;
  setGlobalSearch: (q: string) => void;
  setCategoryFilterPreset: (cat: string) => void;
  setFolderFilterPreset: (fld: string) => void;
  showToast: (message: string, tone?: 'default' | 'success' | 'danger') => void;

  // Auth
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;

  // Archives
  activeArchives: ArchiveDoc[];
  trashedArchives: ArchiveDoc[];
  favoriteArchives: ArchiveDoc[];
  incomingPendingCount: number;
  addArchive: (payload: Omit<ArchiveDoc, 'id' | 'createdAt' | 'updatedAt' | 'isFavorite' | 'isPrivate'>) => Promise<ArchiveDoc | null>;
  updateArchive: (id: string, patch: Partial<ArchiveDoc>) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  trashArchives: (ids: string[]) => Promise<void>;
  restoreArchives: (ids: string[]) => Promise<void>;
  deletePermanently: (ids: string[]) => Promise<void>;
  moveArchivesCategory: (ids: string[], category: string) => Promise<void>;
  replaceAttachment: (id: string, fileName: string, fileSizeMB: number, fileType: ArchiveDoc['fileType'], fileDataUrl?: string) => Promise<void>;
  downloadArchive: (doc: ArchiveDoc) => Promise<void>;

  // Dispositions
  addDisposition: (payload: Omit<DispositionItem, 'id' | 'createdAt' | 'createdBy'>) => Promise<void>;
  updateDispositionStatus: (id: string, status: DispositionStatus) => Promise<void>;

  // Folders & Categories
  addFolder: (name: string, description: string) => Promise<void>;
  renameFolder: (id: string, name: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  addCategory: (name: string, description: string, tone: CategoryItem['tone']) => Promise<void>;

  // Users
  addUser: (payload: Omit<UserAccount, 'id' | 'createdAt'>) => Promise<void>;
  updateUser: (id: string, patch: Partial<UserAccount>) => Promise<void>;

  // Settings & Backup
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  runBackup: () => Promise<void>;
  importBackupJson: (raw: string) => boolean;
  resetDemoData: () => void;
}

const ArsipinContext = createContext<ArsipinContextValue | null>(null);

async function apiJson<T = any>(url: string, options?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export const ArsipinProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ArsipinState>(emptyState);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [route, setRoute] = useState<NavRoute>('login');
  const [previousRoute, setPreviousRoute] = useState<NavRoute>('dashboard');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [categoryFilterPreset, setCategoryFilterPreset] = useState('Semua');
  const [folderFilterPreset, setFolderFilterPreset] = useState('Semua');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('arsipin_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('arsipin_theme', theme);
    } catch {}
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const showToast = useCallback((message: string, tone: 'default' | 'success' | 'danger' = 'default') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshBootstrap = useCallback(async () => {
    const res = await apiJson<any>('/api/bootstrap');
    if (res.ok && res.data?.user) {
      setState({
        isAuthenticated: true,
        currentUserId: res.data.user.id,
        archives: res.data.archives || [],
        categories: res.data.categories || [],
        folders: res.data.folders || [],
        dispositions: res.data.dispositions || [],
        auditLogs: res.data.auditLogs || [],
        users: res.data.users || [],
        settings: res.data.settings || emptyState.settings,
        backups: res.data.backupRecords || [],
      });
      setRoute((prev) => (prev === 'login' ? 'dashboard' : prev));
    } else if (res.status === 500) {
      // Fallback to local demo mode if DATABASE_URL is not configured yet
      const saved = localStorage.getItem('arsipin_demo_auth');
      if (saved === 'true') {
        setState({ ...initialSeedState, isAuthenticated: true });
        setRoute((prev) => (prev === 'login' ? 'dashboard' : prev));
      } else {
        setState(emptyState);
        setRoute('login');
      }
    } else {
      setState(emptyState);
      setRoute('login');
    }
  }, []);

  useEffect(() => {
    refreshBootstrap().finally(() => setIsLoading(false));
  }, [refreshBootstrap]);

  const currentUser = useMemo<UserAccount>(() => {
    return (
      state.users.find((u) => u.id === state.currentUserId) || {
        id: state.currentUserId || 'unknown',
        name: 'Pengguna',
        email: '',
        role: 'Staff',
        division: 'Umum',
        status: 'Aktif',
        lastActive: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }
    );
  }, [state.users, state.currentUserId]);

  const navigate = useCallback(
    (next: NavRoute, options?: { docId?: string; category?: string; folderId?: string }) => {
      if (options?.docId) {
        setSelectedDocId(options.docId);
      }
      if (options?.category !== undefined) {
        setCategoryFilterPreset(options.category);
      }
      if (options?.folderId !== undefined) {
        setFolderFilterPreset(options.folderId);
      }
      if (next !== 'detail-dokumen' && route !== next) {
        setPreviousRoute(route === 'login' ? 'dashboard' : route);
      }
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [route]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const res = await apiJson<any>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.status === 500) {
        // Demo fallback when DATABASE_URL is not configured
        const demoUser =
          initialSeedState.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ||
          initialSeedState.users[0];
        localStorage.setItem('arsipin_demo_auth', 'true');
        setState({ ...initialSeedState, isAuthenticated: true, currentUserId: demoUser.id });
        setRoute('dashboard');
        showToast(`Selamat datang, ${demoUser.name} (Mode Demo)`, 'success');
        return null;
      }
      if (!res.ok) {
        return res.data?.error || 'Gagal masuk. Periksa email dan password Anda.';
      }
      await refreshBootstrap();
      setRoute('dashboard');
      showToast(`Selamat datang, ${res.data.user.name}`, 'success');
      return null;
    },
    [refreshBootstrap, showToast]
  );

  const logout = useCallback(async () => {
    localStorage.removeItem('arsipin_demo_auth');
    await apiJson('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setState(emptyState);
    setRoute('login');
    showToast('Sesi diakhiri');
  }, [showToast]);

  const activeArchives = useMemo(() => state.archives.filter((a) => !a.deletedAt), [state.archives]);
  const trashedArchives = useMemo(() => state.archives.filter((a) => Boolean(a.deletedAt)), [state.archives]);
  const favoriteArchives = useMemo(() => activeArchives.filter((a) => a.isFavorite), [activeArchives]);
  const incomingPendingCount = useMemo(
    () => activeArchives.filter((a) => a.kategori === 'Surat Masuk' && (a.status === 'Baru' || a.status === 'Diproses')).length,
    [activeArchives]
  );

  const addArchive = useCallback(
    async (payload: Omit<ArchiveDoc, 'id' | 'createdAt' | 'updatedAt' | 'isFavorite' | 'isPrivate'>) => {
      const res = await apiJson<any>('/api/archives', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal menyimpan arsip', 'danger');
        return null;
      }
      if (res.data.duplicateWarning) {
        showToast(`Peringatan: Nomor surat ${payload.nomor} sudah pernah terdaftar`, 'default');
      } else {
        showToast(`Arsip ${payload.nomor} berhasil disimpan`, 'success');
      }
      await refreshBootstrap();
      return res.data.archive as ArchiveDoc;
    },
    [refreshBootstrap, showToast]
  );

  const updateArchive = useCallback(
    async (id: string, patch: Partial<ArchiveDoc>) => {
      const res = await apiJson(`/api/archives/${id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal memperbarui arsip', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast('Metadata arsip diperbarui', 'success');
    },
    [refreshBootstrap, showToast]
  );

  const toggleFavorite = useCallback(
    async (id: string) => {
      const res = await apiJson<{ isFavorite: boolean }>('/api/favorites/toggle', {
        method: 'POST',
        body: JSON.stringify({ archiveId: id }),
      });
      if (!res.ok) return;
      setState((prev) => ({
        ...prev,
        archives: prev.archives.map((a) => (a.id === id ? { ...a, isFavorite: res.data.isFavorite } : a)),
      }));
      showToast(res.data.isFavorite ? 'Ditambahkan ke Favorit' : 'Dihapus dari Favorit');
    },
    [showToast]
  );

  const trashArchives = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const res = await apiJson('/api/trash/move', {
        method: 'POST',
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal memindahkan ke sampah', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast(`${ids.length} arsip dipindahkan ke Sampah Arsip`);
    },
    [refreshBootstrap, showToast]
  );

  const restoreArchives = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const res = await apiJson('/api/trash/restore', {
        method: 'POST',
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal memulihkan arsip', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast(`${ids.length} arsip dipulihkan ke Pusat Arsip`, 'success');
    },
    [refreshBootstrap, showToast]
  );

  const deletePermanently = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const res = await apiJson('/api/trash/permanent', {
        method: 'POST',
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal menghapus permanen', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast(`${ids.length} arsip dihapus permanen`, 'danger');
    },
    [refreshBootstrap, showToast]
  );

  const moveArchivesCategory = useCallback(
    async (ids: string[], category: string) => {
      await Promise.all(
        ids.map((id) =>
          apiJson(`/api/archives/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ kategori: category }),
          })
        )
      );
      await refreshBootstrap();
      showToast(`${ids.length} arsip dipindahkan ke ${category}`, 'success');
    },
    [refreshBootstrap, showToast]
  );

  const replaceAttachment = useCallback(
    async (id: string, fileName: string, fileSizeMB: number, fileType: ArchiveDoc['fileType'], fileDataUrl?: string) => {
      const res = await apiJson(`/api/archives/${id}/files`, {
        method: 'POST',
        body: JSON.stringify({ fileName, fileSizeMB, fileType, fileDataUrl }),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal mengganti lampiran', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast(`Lampiran diganti dengan ${fileName}`, 'success');
    },
    [refreshBootstrap, showToast]
  );

  const downloadArchive = useCallback(
    async (doc: ArchiveDoc) => {
      const anyDoc = doc as any;
      if (anyDoc.fileId) {
        const res = await apiJson<{ url: string }>(`/api/files/${anyDoc.fileId}/signed-url`);
        if (res.ok && res.data?.url) {
          window.open(res.data.url, '_blank');
          showToast(`Mengunduh ${doc.fileName}...`);
          return;
        }
      }
      downloadDocumentFile(doc, state.currentUserId);
      showToast(`Mengunduh ${doc.fileName}...`);
    },
    [showToast]
  );

  const addDisposition = useCallback(
    async (payload: Omit<DispositionItem, 'id' | 'createdAt' | 'createdBy'>) => {
      const res = await apiJson('/api/dispositions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal membuat disposisi', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast(`Disposisi dikirim ke ${payload.recipientName}`, 'success');
    },
    [refreshBootstrap, showToast]
  );

  const updateDispositionStatus = useCallback(
    async (id: string, status: DispositionStatus) => {
      await apiJson(`/api/dispositions/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      await refreshBootstrap();
      showToast(`Status disposisi diperbarui menjadi ${status}`, 'success');
    },
    [refreshBootstrap, showToast]
  );

  const addFolder = useCallback(
    async (name: string, description: string) => {
      const res = await apiJson('/api/folders', {
        method: 'POST',
        body: JSON.stringify({ name, description }),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal membuat folder', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast(`Folder "${name}" berhasil dibuat`, 'success');
    },
    [refreshBootstrap, showToast]
  );

  const renameFolder = useCallback(
    async (id: string, name: string) => {
      await apiJson(`/api/folders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
      });
      await refreshBootstrap();
      showToast('Nama folder diperbarui', 'success');
    },
    [refreshBootstrap, showToast]
  );

  const deleteFolder = useCallback(
    async (id: string) => {
      await apiJson(`/api/folders/${id}`, { method: 'DELETE' });
      await refreshBootstrap();
      showToast('Folder dihapus');
    },
    [refreshBootstrap, showToast]
  );

  const addCategory = useCallback(
    async (name: string, description: string, tone: CategoryItem['tone']) => {
      const res = await apiJson('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ name, description, tone }),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal menambah kategori', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast(`Kategori "${name}" ditambahkan`, 'success');
    },
    [refreshBootstrap, showToast]
  );

  const addUser = useCallback(
    async (payload: Omit<UserAccount, 'id' | 'createdAt'>) => {
      const res = await apiJson('/api/users', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal menambah pengguna', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast(`Pengguna ${payload.name} ditambahkan`, 'success');
    },
    [refreshBootstrap, showToast]
  );

  const updateUser = useCallback(
    async (id: string, patch: Partial<UserAccount>) => {
      const res = await apiJson(`/api/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal memperbarui pengguna', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast('Data pengguna diperbarui', 'success');
    },
    [refreshBootstrap, showToast]
  );

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const res = await apiJson('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Gagal menyimpan pengaturan', 'danger');
        return;
      }
      await refreshBootstrap();
      showToast('Pengaturan sistem disimpan', 'success');
    },
    [refreshBootstrap, showToast]
  );

  const runBackup = useCallback(async () => {
    const res = await apiJson('/api/backup', { method: 'POST' });
    if (!res.ok) {
      showToast(res.data?.error || 'Backup gagal dijalankan', 'danger');
      return;
    }
    downloadJsonBackup(state);
    await refreshBootstrap();
    showToast('Backup database & file berhasil diselesaikan', 'success');
  }, [refreshBootstrap, showToast, state]);

  const importBackupJson = useCallback(
    (_raw: string) => {
      showToast('Gunakan panel database untuk restore snapshot produksi', 'default');
      return false;
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    refreshBootstrap();
    showToast('Data disinkronkan ulang dari database', 'success');
  }, [refreshBootstrap, showToast]);

  return (
    <ArsipinContext.Provider
      value={{
        state,
        currentUser,
        route,
        previousRoute,
        selectedDocId,
        globalSearch,
        categoryFilterPreset,
        folderFilterPreset,
        toast,
        isLoading,
        theme,
        toggleTheme,
        navigate,
        setGlobalSearch,
        setCategoryFilterPreset,
        setFolderFilterPreset,
        showToast,
        login,
        logout,
        activeArchives,
        trashedArchives,
        favoriteArchives,
        incomingPendingCount,
        addArchive,
        updateArchive,
        toggleFavorite,
        trashArchives,
        restoreArchives,
        deletePermanently,
        moveArchivesCategory,
        replaceAttachment,
        downloadArchive,
        addDisposition,
        updateDispositionStatus,
        addFolder,
        renameFolder,
        deleteFolder,
        addCategory,
        addUser,
        updateUser,
        updateSettings,
        runBackup,
        importBackupJson,
        resetDemoData,
      }}
    >
      {children}
    </ArsipinContext.Provider>
  );
};

export function useArsipin(): ArsipinContextValue {
  const ctx = useContext(ArsipinContext);
  if (!ctx) {
    throw new Error('useArsipin must be used within ArsipinProvider');
  }
  return ctx;
}
