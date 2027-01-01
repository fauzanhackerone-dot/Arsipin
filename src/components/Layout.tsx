import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Files,
  FolderTree,
  GitBranch,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Send,
  Settings,
  Star,
  Sun,
  Trash2,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';
import { useArsipin } from '../context/ArsipinContext';
import { NavRoute } from '../types/arsipin';
import { getInitials } from '../utils/formatters';

interface NavSection {
  title: string;
  items: {
    route: NavRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[];
}

interface LayoutProps {
  children: React.ReactNode;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  showGlobalSearch?: boolean;
  searchPlaceholder?: string;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  headerLeft,
  headerRight,
  showGlobalSearch = false,
  searchPlaceholder = 'Cari nomor surat, judul, perihal, atau pengirim...',
}) => {
  const {
    state,
    currentUser,
    route,
    navigate,
    globalSearch,
    setGlobalSearch,
    incomingPendingCount,
    logout,
    toast,
    theme,
    toggleTheme,
  } = useArsipin();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setProfileMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const sections: NavSection[] = [
    {
      title: 'Utama',
      items: [
        { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { route: 'pusat-arsip', label: 'Pusat Arsip', icon: Files },
        { route: 'pencarian', label: 'Pencarian Dokumen', icon: Search },
      ],
    },
    {
      title: 'Korespondensi & Folder',
      items: [
        {
          route: 'surat-masuk',
          label: 'Surat Masuk',
          icon: Inbox,
          badge: incomingPendingCount,
        },
        { route: 'surat-keluar', label: 'Surat Keluar', icon: Send },
        { route: 'folder-kategori', label: 'Folder & Kategori', icon: FolderTree },
        { route: 'disposisi', label: 'Disposisi', icon: GitBranch },
        { route: 'favorit', label: 'Favorit', icon: Star },
        { route: 'sampah', label: 'Sampah Arsip', icon: Trash2 },
      ],
    },
    {
      title: 'Sistem & Audit',
      items: [
        { route: 'aktivitas', label: 'Aktivitas & Audit', icon: History },
        { route: 'pengguna', label: 'Manajemen Pengguna', icon: Users },
        { route: 'pengaturan', label: 'Pengaturan', icon: Settings },
      ],
    },
  ];

  const activeNavRoute: NavRoute = route === 'detail-dokumen' ? 'pusat-arsip' : route;

  const storageUsedGB = Number(
    (
      state.settings.baseStorageUsedGB +
      Math.max(
        0,
        state.archives.reduce((acc, d) => acc + d.fileSizeMB, 0) - 18.1,
      ) /
        1024
    ).toFixed(1),
  );
  const storagePct = Math.min(
    100,
    Math.max(4, Math.round((storageUsedGB / state.settings.storageLimitGB) * 100)),
  );

  const handleNavClick = (target: NavRoute) => {
    navigate(target, target === 'pusat-arsip' ? { category: 'Semua', folderId: 'Semua' } : undefined);
    setMobileOpen(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && route !== 'pencarian' && route !== 'pusat-arsip' && route !== 'dashboard' && route !== 'surat-masuk' && route !== 'surat-keluar' && route !== 'folder-kategori') {
      navigate('pencarian');
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-on-background">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-on-background/40 z-30 lg:hidden"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* AppSidebar (Left 256px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-primary-navy text-on-primary-navy flex flex-col border-r border-secondary-navy transform transition-transform duration-200 ease-out lg:translate-x-0 lg:static shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-secondary-navy shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 text-left rounded"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-primary text-on-primary shrink-0">
              <Archive className="w-4 h-4" />
            </span>
            <span className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-on-primary-navy tracking-tight truncate">
                {state.settings.appName}
              </span>
              <span className="text-xs text-primary-container truncate">
                {state.settings.organizationName}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu navigasi"
            className="lg:hidden p-1.5 rounded text-primary-container hover:text-on-primary-navy hover:bg-secondary-navy"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav
          aria-label="Navigasi utama"
          className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-6"
        >
          {sections.map((section) => (
            <div key={section.title}>
              <p className="px-2.5 mb-1.5 text-[11px] font-medium text-primary-container/80 uppercase tracking-wider">
                {section.title}
              </p>
              <ul className="flex flex-col gap-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNavRoute === item.route;
                  return (
                    <li key={item.route}>
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.route)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded text-sm transition-colors duration-150 ${
                          isActive
                            ? 'bg-primary text-on-primary font-medium'
                            : 'text-primary-container hover:bg-secondary-navy hover:text-on-primary-navy font-normal'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate whitespace-nowrap">{item.label}</span>
                        </span>
                        {typeof item.badge === 'number' && (
                          <span className="px-2 py-0.5 rounded-full bg-secondary-navy text-on-secondary-navy text-xs font-medium tabular-nums shrink-0">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Sidebar Storage Footer */}
        <div className="p-4 border-t border-secondary-navy shrink-0">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-primary-container">Penyimpanan Privat</span>
            <span className="text-on-primary-navy font-medium tabular-nums">
              {String(storageUsedGB).replace('.', ',')} / {state.settings.storageLimitGB} GB
            </span>
          </div>
          <div className="mt-2 w-full h-1.5 rounded-full bg-secondary-navy overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${storagePct}%` }}
            />
          </div>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* AppHeader */}
        <header className="h-16 bg-surface border-b border-border px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-border bg-surface text-on-surface hover:bg-surface-subtle shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {showGlobalSearch ? (
              <label className="flex-1 max-w-xl relative flex items-center">
                <span className="sr-only">Cari arsip global</span>
                <span
                  aria-hidden="true"
                  className="absolute left-3 text-text-secondary pointer-events-none"
                >
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={searchPlaceholder}
                  className="w-full pl-9 pr-4 py-2 rounded bg-background border border-border text-sm text-on-surface placeholder:text-text-secondary focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition-colors"
                />
              </label>
            ) : (
              headerLeft
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerRight}

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
              aria-label={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
              className="inline-flex items-center justify-center w-9 h-9 rounded border border-border bg-surface text-on-surface hover:bg-surface-subtle transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-warning" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Quick Logout Button */}
            <button
              type="button"
              onClick={logout}
              title="Keluar dari sistem"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border bg-surface text-xs font-medium text-danger hover:bg-danger-container hover:border-danger/30 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>

            {/* User Profile Menu */}
            <div ref={profileRef} className="relative pl-3 border-l border-border">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded py-1 px-1.5 hover:bg-surface-subtle transition-colors"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary-navy text-on-primary-navy text-xs font-semibold shrink-0">
                  {getInitials(currentUser.name)}
                </span>
                <span className="hidden md:flex flex-col text-left leading-tight">
                  <span className="text-sm font-medium text-on-surface whitespace-nowrap">
                    {currentUser.name}
                  </span>
                  <span className="text-xs text-text-secondary whitespace-nowrap">
                    {currentUser.role}
                  </span>
                </span>
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 bg-surface border border-border rounded-md shadow-lg py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-border">
                    <p className="text-sm font-semibold text-on-surface truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-xs text-text-secondary truncate">{currentUser.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('pengaturan');
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-on-surface hover:bg-surface-subtle flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4 text-text-secondary" />
                    Pengaturan Akun
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logout();
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-danger hover:bg-danger-container flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Keluar / Halaman Masuk
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-md shadow-lg flex items-center gap-2 text-sm font-medium ${
            toast.tone === 'danger'
              ? 'bg-danger text-on-danger'
              : 'bg-primary-navy text-on-primary-navy'
          }`}
        >
          {toast.tone === 'danger' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-success-container shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
