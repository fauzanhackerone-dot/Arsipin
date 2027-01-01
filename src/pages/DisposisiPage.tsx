import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Layout } from '../components/Layout';
import { DispositionModal } from '../components/Modals';
import { PriorityBadge } from '../components/StatusText';
import { useArsipin } from '../context/ArsipinContext';
import { DispositionStatus } from '../types/arsipin';
import { formatDateID } from '../utils/formatters';

export const DisposisiPage: React.FC = () => {
  const { state, navigate, updateDispositionStatus } = useArsipin();
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [priorityFilter, setPriorityFilter] = useState('Semua');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const items = useMemo(
    () =>
      state.dispositions.filter((d) => {
        const matchStatus = statusFilter === 'Semua' || d.status === statusFilter;
        const matchPrio = priorityFilter === 'Semua' || d.priority === priorityFilter;
        return matchStatus && matchPrio;
      }),
    [state.dispositions, statusFilter, priorityFilter],
  );

  return (
    <Layout
      headerLeft={
        <span className="text-sm font-semibold text-on-surface whitespace-nowrap">
          Disposisi Surat
        </span>
      }
      headerRight={
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Buat Disposisi</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">
              Pelacakan Disposisi
            </h1>
            <p className="text-sm text-text-secondary">
              Teruskan surat kepada penerima yang berwenang beserta instruksi, prioritas, dan tenggat waktu.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Filter prioritas"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface"
            >
              <option value="Semua">Semua Prioritas</option>
              <option value="Tinggi">Tinggi</option>
              <option value="Normal">Normal</option>
              <option value="Rendah">Rendah</option>
            </select>
            <select
              aria-label="Filter status disposisi"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface"
            >
              <option value="Semua">Semua Status</option>
              <option value="Menunggu">Menunggu</option>
              <option value="Diproses">Diproses</option>
              <option value="Selesai">Selesai</option>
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
                    Penerima &amp; Instruksi
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Prioritas
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Tenggat
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-text-secondary">
                      Tidak ada disposisi yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  items.map((dsp) => (
                    <tr key={dsp.id} className="hover:bg-background transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate('detail-dokumen', { docId: dsp.docId })}
                          className="text-sm font-medium text-on-surface hover:text-primary font-mono tabular-nums"
                        >
                          {dsp.nomorSurat}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-on-surface">
                          {dsp.recipientName} ({dsp.recipientDivision})
                        </p>
                        <p className="text-xs text-text-secondary mt-0.5">{dsp.instruction}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PriorityBadge priority={dsp.priority} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-text-secondary tabular-nums">
                        {formatDateID(dsp.deadline)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          aria-label={`Ubah status disposisi ${dsp.nomorSurat}`}
                          value={dsp.status}
                          onChange={(e) =>
                            updateDispositionStatus(dsp.id, e.target.value as DispositionStatus)
                          }
                          className={`px-2.5 py-1 rounded-full text-xs font-medium border-0 cursor-pointer focus:ring-2 focus:ring-primary ${
                            dsp.status === 'Selesai'
                              ? 'bg-success-container text-on-success-container'
                              : dsp.status === 'Diproses'
                                ? 'bg-warning-container text-on-warning-container'
                                : 'bg-surface-subtle text-on-surface-subtle'
                          }`}
                        >
                          <option value="Menunggu">Menunggu</option>
                          <option value="Diproses">Diproses</option>
                          <option value="Selesai">Selesai</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showCreateModal && <DispositionModal onClose={() => setShowCreateModal(false)} />}
    </Layout>
  );
};
