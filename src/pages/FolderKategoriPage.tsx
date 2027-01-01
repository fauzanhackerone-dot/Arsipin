import React, { useMemo, useState } from 'react';
import {
  Calendar,
  FileBadge,
  Folder,
  FolderPlus,
  Inbox,
  Lock,
  MoreVertical,
  Plus,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { CategoryModal, ConfirmModal, FolderModal } from '../components/Modals';
import { useArsipin } from '../context/ArsipinContext';
import { CategoryItem, FolderItem } from '../types/arsipin';
import { formatNumberID } from '../utils/formatters';

function getCategoryIcon(icon: CategoryItem['icon']) {
  switch (icon) {
    case 'inbox':
      return Inbox;
    case 'send':
      return Send;
    case 'file-badge':
      return FileBadge;
    case 'calendar':
      return Calendar;
    case 'lock':
      return Lock;
    case 'shield-alert':
      return ShieldAlert;
    default:
      return Folder;
  }
}

function getCategoryToneClass(tone: CategoryItem['tone']) {
  switch (tone) {
    case 'primary':
      return 'bg-primary-container text-on-primary-container';
    case 'success':
      return 'bg-success-container text-on-success-container';
    case 'warning':
      return 'bg-warning-container text-on-warning-container';
    case 'danger':
      return 'bg-danger-container text-on-danger-container';
    default:
      return 'bg-surface-subtle text-on-surface-subtle';
  }
}

export const FolderKategoriPage: React.FC = () => {
  const { state, activeArchives, globalSearch, navigate, deleteFolder } = useArsipin();
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingFolder, setEditingFolder] = useState<FolderItem | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<FolderItem | null>(null);

  const q = globalSearch.trim().toLowerCase();

  const filteredCategories = useMemo(
    () => state.categories.filter((c) => !q || c.name.toLowerCase().includes(q)),
    [state.categories, q],
  );

  const filteredFolders = useMemo(
    () => state.folders.filter((f) => !q || f.name.toLowerCase().includes(q)),
    [state.folders, q],
  );

  return (
    <Layout
      showGlobalSearch
      searchPlaceholder="Cari nama folder atau kategori..."
      headerRight={
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowFolderModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4" />
            <span className="hidden sm:inline">Folder Baru</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCategoryModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Kategori Baru</span>
          </button>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">
            Folder &amp; Kategori
          </h1>
          <p className="text-sm text-text-secondary">
            Struktur pengelompokan arsip tanpa duplikasi file saat dokumen dipindahkan.
          </p>
        </section>

        {/* Kategori Arsip */}
        <section className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-on-surface">
            Kategori Arsip ({filteredCategories.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCategories.map((cat) => {
              const Icon = getCategoryIcon(cat.icon);
              const liveCount = activeArchives.filter((d) => d.kategori === cat.name).length;
              const totalCount = cat.baseCount + liveCount;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    navigate('pusat-arsip', { category: cat.name, folderId: 'Semua' })
                  }
                  className="bg-surface border border-border rounded-md p-4 flex items-center gap-4 text-left hover:border-primary hover:bg-surface-subtle transition-colors"
                >
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded shrink-0 ${getCategoryToneClass(
                      cat.tone,
                    )}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-on-surface truncate">{cat.name}</h3>
                    <p className="text-xs text-text-secondary tabular-nums mt-0.5">
                      {formatNumberID(totalCount)} dokumen
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Folder Kerja Aktif */}
        <section className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-on-surface">
            Folder Kerja Aktif ({filteredFolders.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {filteredFolders.map((fld) => {
              const liveFiles = activeArchives.filter((d) => d.folderId === fld.id).length;
              const totalFiles = fld.baseFileCount + liveFiles;
              return (
                <div
                  key={fld.id}
                  className="relative bg-surface border border-border rounded-md p-4 flex items-center justify-between gap-3 hover:border-primary transition-colors"
                >
                  <button
                    type="button"
                    onClick={() =>
                      navigate('pusat-arsip', { category: 'Semua', folderId: fld.id })
                    }
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    <Folder className="w-5 h-5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">{fld.name}</p>
                      <p className="text-xs text-text-secondary tabular-nums mt-0.5">
                        {fld.subfoldersCount} folder · {formatNumberID(totalFiles)} file
                      </p>
                    </div>
                  </button>

                  <div className="relative shrink-0">
                    <button
                      type="button"
                      aria-label={`Opsi folder ${fld.name}`}
                      onClick={() => setOpenMenuId(openMenuId === fld.id ? null : fld.id)}
                      className="p-1.5 rounded text-text-secondary hover:bg-surface-subtle hover:text-on-surface"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {openMenuId === fld.id && (
                      <div className="absolute right-0 mt-1 w-40 bg-surface border border-border rounded-md shadow-lg py-1 z-20">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            navigate('pusat-arsip', { category: 'Semua', folderId: fld.id });
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs text-on-surface hover:bg-surface-subtle"
                        >
                          Buka Folder
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setEditingFolder(fld);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs text-on-surface hover:bg-surface-subtle"
                        >
                          Ubah Nama
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setDeletingFolder(fld);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs text-danger hover:bg-danger-container"
                        >
                          Hapus Folder
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {showFolderModal && <FolderModal onClose={() => setShowFolderModal(false)} />}
      {editingFolder && (
        <FolderModal
          initial={{
            id: editingFolder.id,
            name: editingFolder.name,
            description: editingFolder.description,
          }}
          onClose={() => setEditingFolder(null)}
        />
      )}
      {showCategoryModal && <CategoryModal onClose={() => setShowCategoryModal(false)} />}
      {deletingFolder && (
        <ConfirmModal
          title="Hapus Folder Kerja?"
          message={`Folder "${deletingFolder.name}" akan dihapus. Dokumen di dalamnya tetap aman di Pusat Arsip tanpa folder.`}
          confirmLabel="Hapus Folder"
          onConfirm={() => deleteFolder(deletingFolder.id)}
          onClose={() => setDeletingFolder(null)}
        />
      )}
    </Layout>
  );
};
