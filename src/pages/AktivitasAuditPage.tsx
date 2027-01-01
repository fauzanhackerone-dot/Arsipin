import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Layout } from '../components/Layout';
import { AuditActionBadge } from '../components/StatusText';
import { useArsipin } from '../context/ArsipinContext';
import { downloadAuditCsv, formatDateTimeID } from '../utils/formatters';

export const AktivitasAuditPage: React.FC = () => {
  const { state } = useArsipin();
  const [actionFilter, setActionFilter] = useState('Semua');
  const [query, setQuery] = useState('');

  const actionTypes = useMemo(
    () => Array.from(new Set(state.auditLogs.map((l) => l.action))),
    [state.auditLogs],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.auditLogs.filter((l) => {
      const matchAction = actionFilter === 'Semua' || l.action === actionFilter;
      const matchQ =
        !q ||
        l.userName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q);
      return matchAction && matchQ;
    });
  }, [state.auditLogs, actionFilter, query]);

  return (
    <Layout
      headerLeft={
        <span className="text-sm font-semibold text-on-surface whitespace-nowrap">
          Aktivitas &amp; Audit Log
        </span>
      }
      headerRight={
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded bg-surface-subtle text-on-surface-subtle text-xs font-medium">
            Append-Only Audit Trail
          </span>
          <button
            type="button"
            onClick={() => downloadAuditCsv(filtered)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Ekspor CSV</span>
          </button>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">
              Riwayat Aktivitas &amp; Audit
            </h1>
            <p className="text-sm text-text-secondary">
              Catatan permanen seluruh aktivitas autentikasi, pengelolaan arsip, pengunduhan file, dan disposisi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pengguna atau deskripsi..."
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            />
            <select
              aria-label="Filter jenis aksi"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            >
              <option value="Semua">Semua Aksi</option>
              {actionTypes.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="bg-surface border border-border rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-subtle border-b border-border">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Waktu
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Pengguna
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Aksi
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Deskripsi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-background transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-text-secondary tabular-nums">
                      {formatDateTimeID(log.timestamp)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-on-surface">
                      {log.userName}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <AuditActionBadge action={log.action} />
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface">{log.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Layout>
  );
};
