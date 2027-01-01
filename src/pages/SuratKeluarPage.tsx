import React, { useMemo, useState } from 'react';
import { Download, Eye, Plus } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ArchiveFormModal } from '../components/Modals';
import { useArsipin } from '../context/ArsipinContext';
import { ArchiveStatus } from '../types/arsipin';
import { formatDateID } from '../utils/formatters';

export const SuratKeluarPage: React.FC = () => {
  const { activeArchives, globalSearch, navigate, updateArchive, downloadArchive } = useArsipin();
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [showAddModal, setShowAddModal] = useState(false);

  const items = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return activeArchives
      .filter((d) => d.kategori === 'Surat Keluar')
      .filter((d) => {
        const matchStatus = statusFilter === 'Semua' || d.status === statusFilter;
        const matchQ =
          !q ||
          d.nomor.toLowerCase().includes(q) ||
          d.penerima.toLowerCase().includes(q) ||
          d.perihal.toLowerCase().includes(q) ||
          d.judul.toLowerCase().includes(q);
        return matchStatus && matchQ;
      });
  }, [activeArchives, globalSearch, statusFilter]);

  return (
    <Layout
      showGlobalSearch
      searchPlaceholder="Cari nomor surat keluar, penerima, atau perihal..."
      headerRight={
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Buat Surat Keluar</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Surat Keluar</h1>
            <p className="text-sm text-text-secondary">
              Kelola registrasi surat keluar dengan penomoran manual dan pelacakan status pengiriman.
            </p>
          </div>
          <select
            aria-label="Filter status surat keluar"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          >
            <option value="Semua">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Final">Final</option>
            <option value="Terkirim">Terkirim</option>
            <option value="Diarsipkan">Diarsipkan</option>
          </select>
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
                    Penerima &amp; Perihal
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Tanggal Surat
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
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-text-secondary">
                      Tidak ada surat keluar yang sesuai dengan filter.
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
                        <p className="text-sm font-medium text-on-surface">{doc.penerima}</p>
                        <p className="text-xs text-text-secondary">{doc.perihal}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-text-secondary tabular-nums">
                        {formatDateID(doc.tanggalSurat)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          aria-label={`Ubah status ${doc.nomor}`}
                          value={doc.status}
                          onChange={(e) =>
                            updateArchive(doc.id, { status: e.target.value as ArchiveStatus })
                          }
                          className={`px-2.5 py-1 rounded-full text-xs font-medium border-0 cursor-pointer focus:ring-2 focus:ring-primary ${
                            doc.status === 'Terkirim' || doc.status === 'Selesai'
                              ? 'bg-success-container text-on-success-container'
                              : doc.status === 'Final' || doc.status === 'Baru'
                                ? 'bg-primary-container text-on-primary-container'
                                : doc.status === 'Draft' || doc.status === 'Diproses'
                                  ? 'bg-warning-container text-on-warning-container'
                                  : 'bg-surface-subtle text-on-surface-subtle'
                          }`}
                        >
                          <option value="Draft">Draft</option>
                          <option value="Final">Final</option>
                          <option value="Terkirim">Terkirim</option>
                          <option value="Diarsipkan">Diarsipkan</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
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
          defaultCategory="Surat Keluar"
          onClose={() => setShowAddModal(false)}
        />
      )}
    </Layout>
  );
};
