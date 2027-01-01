import React, { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ConfirmModal } from '../components/Modals';
import { useArsipin } from '../context/ArsipinContext';
import { ArchiveDoc } from '../types/arsipin';
import { formatDateID } from '../utils/formatters';

export const SampahPage: React.FC = () => {
  const { state, trashedArchives, restoreArchives, deletePermanently } = useArsipin();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDoc, setConfirmDoc] = useState<ArchiveDoc | null>(null);

  const allSelected =
    trashedArchives.length > 0 && trashedArchives.every((d) => selectedIds.includes(d.id));

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? trashedArchives.map((d) => d.id) : []);
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <Layout
      headerLeft={
        <span className="text-sm font-semibold text-on-surface whitespace-nowrap">
          Sampah Arsip
        </span>
      }
      headerRight={
        <button
          type="button"
          disabled={selectedIds.length === 0}
          onClick={() => {
            restoreArchives(selectedIds);
            setSelectedIds([]);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="hidden sm:inline">
            Pulihkan Terpilih{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
          </span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Sampah Arsip</h1>
          <p className="text-sm text-text-secondary">
            Arsip yang dihapus sementara disimpan selama {state.settings.retentionDays} hari sebelum
            dapat dihapus permanen sesuai kebijakan retensi.
          </p>
        </section>

        <section className="bg-surface border border-border rounded-md overflow-hidden">
          {trashedArchives.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-subtle text-text-secondary">
                <Trash2 className="w-6 h-6" />
              </span>
              <p className="text-sm font-semibold text-on-surface">Sampah arsip kosong</p>
              <p className="text-xs text-text-secondary">
                Tidak ada dokumen yang sedang menunggu masa retensi.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-subtle border-b border-border">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 w-10">
                      <input
                        type="checkbox"
                        aria-label="Pilih semua"
                        checked={allSelected}
                        onChange={(e) => toggleAll(e.target.checked)}
                        className="rounded-sm border-border text-primary focus:ring-primary"
                      />
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                      Nomor Surat
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                      Judul Dokumen
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                      Dihapus Pada
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {trashedArchives.map((doc) => (
                    <tr key={doc.id} className="hover:bg-background transition-colors">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${doc.nomor}`}
                          checked={selectedIds.includes(doc.id)}
                          onChange={() => toggleRow(doc.id)}
                          className="rounded-sm border-border text-primary focus:ring-primary"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-sm font-medium text-on-surface font-mono tabular-nums">
                          {doc.nomor}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-on-surface">{doc.judul}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-text-secondary tabular-nums">
                        {formatDateID(doc.deletedAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            restoreArchives([doc.id]);
                            setSelectedIds((prev) => prev.filter((x) => x !== doc.id));
                          }}
                          className="px-3 py-1 rounded bg-surface border border-border text-xs font-medium text-on-surface hover:bg-surface-subtle mr-1.5"
                        >
                          Pulihkan
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDoc(doc)}
                          className="px-3 py-1 rounded bg-danger-container text-on-danger-container text-xs font-medium hover:bg-danger hover:text-on-danger transition-colors"
                        >
                          Hapus Permanen
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {confirmDoc && (
        <ConfirmModal
          title="Hapus Arsip Secara Permanen?"
          message={`Tindakan ini tidak dapat dibatalkan. Dokumen ${confirmDoc.nomor} beserta metadata dan disposisi terkait akan dihapus permanen.`}
          confirmLabel="Hapus Permanen"
          onConfirm={() => {
            deletePermanently([confirmDoc.id]);
            setSelectedIds((prev) => prev.filter((x) => x !== confirmDoc.id));
          }}
          onClose={() => setConfirmDoc(null)}
        />
      )}
    </Layout>
  );
};
