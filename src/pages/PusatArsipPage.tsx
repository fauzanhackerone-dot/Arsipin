import React, { useMemo, useState } from 'react';
import { Download, Eye, Plus, Star } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ArchiveFormModal, MoveCategoryModal } from '../components/Modals';
import { StatusBadge } from '../components/StatusText';
import { useArsipin } from '../context/ArsipinContext';
import { formatDateID, formatNumberID } from '../utils/formatters';

const PAGE_SIZE = 6;

export const PusatArsipPage: React.FC = () => {
  const {
    state,
    activeArchives,
    globalSearch,
    categoryFilterPreset,
    setCategoryFilterPreset,
    folderFilterPreset,
    setFolderFilterPreset,
    navigate,
    downloadArchive,
    toggleFavorite,
    trashArchives,
    moveArchivesCategory,
  } = useArsipin();

  const [statusFilter, setStatusFilter] = useState('Semua');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return activeArchives.filter((d) => {
      const matchCat =
        categoryFilterPreset === 'Semua' || d.kategori === categoryFilterPreset;
      const matchFolder =
        folderFilterPreset === 'Semua' || d.folderId === folderFilterPreset;
      const matchStatus = statusFilter === 'Semua' || d.status === statusFilter;
      const matchQ =
        !q ||
        d.nomor.toLowerCase().includes(q) ||
        d.judul.toLowerCase().includes(q) ||
        d.pengirim.toLowerCase().includes(q) ||
        d.penerima.toLowerCase().includes(q) ||
        d.kategori.toLowerCase().includes(q);
      return matchCat && matchFolder && matchStatus && matchQ;
    });
  }, [activeArchives, categoryFilterPreset, folderFilterPreset, statusFilter, globalSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const allSelectedOnPage =
    paginated.length > 0 && paginated.every((d) => selectedIds.includes(d.id));

  const toggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(Array.from(new Set([...selectedIds, ...paginated.map((d) => d.id)])));
    } else {
      const pageIds = new Set(paginated.map((d) => d.id));
      setSelectedIds(selectedIds.filter((id) => !pageIds.has(id)));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const selectedFolderName =
    folderFilterPreset !== 'Semua'
      ? state.folders.find((f) => f.id === folderFilterPreset)?.name
      : null;

  return (
    <Layout
      showGlobalSearch
      headerRight={
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Arsip</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* PageHeader */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Pusat Arsip</h1>
            <p className="text-sm text-text-secondary">
              {selectedFolderName
                ? `Menampilkan dokumen pada folder kerja "${selectedFolderName}".`
                : 'Daftar terpusat seluruh surat dan dokumen digital beserta metadata dan lampiran.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {folderFilterPreset !== 'Semua' && (
              <button
                type="button"
                onClick={() => {
                  setFolderFilterPreset('Semua');
                  setPage(1);
                }}
                className="px-3 py-2 rounded bg-primary-container text-on-primary-container text-xs font-medium hover:opacity-90"
              >
                Folder: {selectedFolderName} ×
              </button>
            )}
            <select
              aria-label="Filter kategori"
              value={categoryFilterPreset}
              onChange={(e) => {
                setCategoryFilterPreset(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container"
            >
              <option value="Semua">Semua Kategori</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container"
            >
              <option value="Semua">Semua Status</option>
              <option value="Baru">Baru</option>
              <option value="Diproses">Diproses</option>
              <option value="Draft">Draft</option>
              <option value="Final">Final</option>
              <option value="Terkirim">Terkirim</option>
              <option value="Selesai">Selesai</option>
              <option value="Diarsipkan">Diarsipkan</option>
            </select>
          </div>
        </section>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="bg-primary-container border border-primary rounded-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-on-primary-container tabular-nums">
              {selectedIds.length} arsip dipilih
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMoveModal(true)}
                className="px-3 py-1.5 rounded bg-surface border border-border text-xs font-medium text-on-surface hover:bg-surface-subtle"
              >
                Pindahkan Kategori
              </button>
              <button
                type="button"
                onClick={() => {
                  trashArchives(selectedIds);
                  setSelectedIds([]);
                }}
                className="px-3 py-1.5 rounded bg-danger text-on-danger text-xs font-medium hover:bg-on-danger-container"
              >
                Hapus ke Sampah
              </button>
            </div>
          </div>
        )}

        {/* Selectable DataTable */}
        <section className="bg-surface border border-border rounded-md overflow-hidden flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-subtle border-b border-border">
                <tr>
                  <th scope="col" className="px-4 py-2.5 w-10">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua arsip"
                      checked={allSelectedOnPage}
                      onChange={(e) => toggleAll(e.target.checked)}
                      className="rounded-sm border-border text-primary focus:ring-primary"
                    />
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Nomor Surat
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Judul &amp; Perihal
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Pengirim / Penerima
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Kategori
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Tanggal
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-sm text-text-secondary">
                      Tidak ada arsip yang sesuai dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  paginated.map((doc) => {
                    const checked = selectedIds.includes(doc.id);
                    return (
                      <tr
                        key={doc.id}
                        className={`hover:bg-background transition-colors ${checked ? 'bg-primary-container/20' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Pilih ${doc.nomor}`}
                            checked={checked}
                            onChange={() => toggleRow(doc.id)}
                            className="rounded-sm border-border text-primary focus:ring-primary"
                          />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => navigate('detail-dokumen', { docId: doc.id })}
                            className="text-sm font-medium text-on-surface hover:text-primary font-mono tabular-nums text-left"
                          >
                            {doc.nomor}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => navigate('detail-dokumen', { docId: doc.id })}
                            className="text-sm text-on-surface hover:text-primary text-left"
                          >
                            {doc.judul}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs text-text-secondary">
                            {doc.kategori === 'Surat Keluar' ? doc.penerima : doc.pengirim}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-xs text-text-secondary">{doc.kategori}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-xs text-text-secondary tabular-nums">
                            {formatDateID(doc.tanggalSurat)}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={doc.status} />
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={doc.isFavorite ? 'Hapus dari favorit' : 'Tandai favorit'}
                              onClick={() => toggleFavorite(doc.id)}
                              className={`inline-flex items-center justify-center w-8 h-8 rounded border border-border hover:bg-surface-subtle ${
                                doc.isFavorite ? 'text-warning bg-warning-container/40' : 'text-text-secondary bg-surface'
                              }`}
                            >
                              <Star className={`w-4 h-4 ${doc.isFavorite ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Lihat detail ${doc.nomor}`}
                              onClick={() => navigate('detail-dokumen', { docId: doc.id })}
                              className="inline-flex items-center justify-center w-8 h-8 rounded bg-surface border border-border text-on-surface-subtle hover:bg-surface-subtle"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Unduh ${doc.nomor}`}
                              onClick={() => downloadArchive(doc)}
                              className="inline-flex items-center justify-center w-8 h-8 rounded bg-surface border border-border text-on-surface-subtle hover:bg-surface-subtle"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-border bg-surface flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs text-text-secondary tabular-nums">
              Menampilkan{' '}
              {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} dari{' '}
              {formatNumberID(filtered.length)} arsip aktif
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-border bg-surface text-on-surface text-xs font-medium hover:bg-surface-subtle disabled:bg-surface-subtle disabled:text-text-secondary disabled:cursor-not-allowed"
              >
                Sebelumnya
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  className={`px-2.5 py-1 rounded text-xs font-medium tabular-nums ${
                    num === safePage
                      ? 'bg-primary text-on-primary'
                      : 'border border-border bg-surface text-on-surface hover:bg-surface-subtle'
                  }`}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-border bg-surface text-on-surface text-xs font-medium hover:bg-surface-subtle disabled:bg-surface-subtle disabled:text-text-secondary disabled:cursor-not-allowed"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </section>
      </div>

      {showAddModal && (
        <ArchiveFormModal
          mode="create"
          defaultCategory={categoryFilterPreset === 'Semua' ? 'Surat Masuk' : categoryFilterPreset}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {showMoveModal && (
        <MoveCategoryModal
          count={selectedIds.length}
          onConfirm={(cat) => {
            moveArchivesCategory(selectedIds, cat);
            setSelectedIds([]);
          }}
          onClose={() => setShowMoveModal(false)}
        />
      )}
    </Layout>
  );
};
