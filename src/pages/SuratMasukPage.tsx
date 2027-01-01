import React, { useMemo, useState } from 'react';
import { Download, Eye, GitBranch, Plus } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ArchiveFormModal, DispositionModal } from '../components/Modals';
import { StatusBadge } from '../components/StatusText';
import { useArsipin } from '../context/ArsipinContext';
import { formatDateID } from '../utils/formatters';

export const SuratMasukPage: React.FC = () => {
  const { activeArchives, globalSearch, navigate, downloadArchive } = useArsipin();
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [showAddModal, setShowAddModal] = useState(false);
  const [dispositionDocId, setDispositionDocId] = useState<string | null>(null);

  const items = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return activeArchives
      .filter((d) => d.kategori === 'Surat Masuk')
      .filter((d) => {
        const matchDate =
          !dateFilter || d.tanggalDiterima === dateFilter || d.tanggalSurat === dateFilter;
        const matchStatus = statusFilter === 'Semua' || d.status === statusFilter;
        const matchQ =
          !q ||
          d.nomor.toLowerCase().includes(q) ||
          d.pengirim.toLowerCase().includes(q) ||
          d.perihal.toLowerCase().includes(q) ||
          d.judul.toLowerCase().includes(q);
        return matchDate && matchStatus && matchQ;
      });
  }, [activeArchives, globalSearch, dateFilter, statusFilter]);

  return (
    <Layout
      showGlobalSearch
      searchPlaceholder="Cari nomor surat, pengirim, atau perihal..."
      headerRight={
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Registrasi Surat Masuk</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Surat Masuk</h1>
            <p className="text-sm text-text-secondary">
              Registrasi dan pantau status penanganan surat yang diterima instansi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="Filter tanggal terima"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            />
            <select
              aria-label="Filter status penanganan"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            >
              <option value="Semua">Semua Status</option>
              <option value="Baru">Baru</option>
              <option value="Diproses">Diproses</option>
              <option value="Selesai">Selesai</option>
              <option value="Diarsipkan">Diarsipkan</option>
            </select>
          </div>
        </section>

        <section className="bg-surface border border-border rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-subtle border-b border-border">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Nomor Surat
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Pengirim &amp; Perihal
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Tgl Surat
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Tgl Diterima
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
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-text-secondary">
                      Tidak ada surat masuk yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  items.map((doc) => (
                    <tr key={doc.id} className="hover:bg-background transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate('detail-dokumen', { docId: doc.id })}
                          className="text-sm font-medium text-on-surface hover:text-primary font-mono tabular-nums"
                        >
                          {doc.nomor}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-on-surface">{doc.pengirim}</p>
                        <p className="text-xs text-text-secondary">{doc.perihal}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-text-secondary tabular-nums">
                        {formatDateID(doc.tanggalSurat)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-text-secondary tabular-nums">
                        {formatDateID(doc.tanggalDiterima || doc.tanggalSurat)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={doc.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Disposisi ${doc.nomor}`}
                            onClick={() => setDispositionDocId(doc.id)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded bg-surface border border-border text-on-surface-subtle hover:bg-surface-subtle"
                          >
                            <GitBranch className="w-4 h-4" />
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showAddModal && (
        <ArchiveFormModal
          mode="create"
          defaultCategory="Surat Masuk"
          onClose={() => setShowAddModal(false)}
        />
      )}

      {dispositionDocId && (
        <DispositionModal
          defaultDocId={dispositionDocId}
          onClose={() => setDispositionDocId(null)}
        />
      )}
    </Layout>
  );
};
