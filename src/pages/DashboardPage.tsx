import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  FileSearch,
  FolderTree,
  GitBranch,
  Inbox,
  Plus,
  Send,
  Upload,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ArchiveFormModal } from '../components/Modals';
import { StatusBadge } from '../components/StatusText';
import { useArsipin } from '../context/ArsipinContext';
import { AuditAction } from '../types/arsipin';
import { formatDateID, formatNumberID, formatRelativeTimeID } from '../utils/formatters';

type PeriodKey = 'all' | 'month' | 'week';
type DocFilter = 'Semua' | 'Surat Masuk' | 'Surat Keluar';

function getActivityIcon(action: AuditAction) {
  if (action === 'UPLOAD_FILE' || action === 'CREATE_ARCHIVE') {
    return {
      icon: Upload,
      bg: 'bg-primary-container text-on-primary-container',
    };
  }
  if (action === 'UPDATE_ARCHIVE' || action === 'RESTORE_ARCHIVE' || action === 'RUN_BACKUP') {
    return {
      icon: CheckCircle2,
      bg: 'bg-success-container text-on-success-container',
    };
  }
  if (action === 'CREATE_DISPOSITION' || action === 'UPDATE_DISPOSITION') {
    return {
      icon: GitBranch,
      bg: 'bg-warning-container text-on-warning-container',
    };
  }
  return {
    icon: Download,
    bg: 'bg-surface-subtle text-on-surface-subtle',
  };
}

export const DashboardPage: React.FC = () => {
  const {
    state,
    activeArchives,
    globalSearch,
    setGlobalSearch,
    navigate,
    downloadArchive,
    incomingPendingCount,
  } = useArsipin();

  const [period, setPeriod] = useState<PeriodKey>('all');
  const [docFilter, setDocFilter] = useState<DocFilter>('Semua');
  const [showAddModal, setShowAddModal] = useState(false);

  const deltaTotal = activeArchives.length - 9;
  const deltaMasuk = activeArchives.filter((d) => d.kategori === 'Surat Masuk').length - 4;
  const deltaKeluar = activeArchives.filter((d) => d.kategori === 'Surat Keluar').length - 3;
  const draftCount = activeArchives.filter((d) => d.status === 'Draft').length + 5;

  const stats = useMemo(() => {
    if (period === 'month') {
      return {
        total: formatNumberID(Math.max(0, 42 + deltaTotal)),
        totalSub: 'Des 2026 – Jan 2027',
        masuk: formatNumberID(Math.max(0, 24 + deltaMasuk)),
        masukSub: `${Math.max(0, 6 + deltaMasuk)} perlu diproses`,
        keluar: formatNumberID(Math.max(0, 18 + deltaKeluar)),
        keluarSub: `${Math.max(0, 2 + (draftCount - 6))} draft aktif`,
      };
    }
    if (period === 'week') {
      return {
        total: formatNumberID(Math.max(0, 11 + deltaTotal)),
        totalSub: '7 hari terakhir',
        masuk: formatNumberID(Math.max(0, 7 + deltaMasuk)),
        masukSub: `${Math.max(0, 3 + deltaMasuk)} perlu diproses`,
        keluar: formatNumberID(Math.max(0, 4 + deltaKeluar)),
        keluarSub: `${Math.max(0, 1 + (draftCount - 6))} draft aktif`,
      };
    }
    return {
      total: formatNumberID(1284 + deltaTotal),
      totalSub: `+${Math.max(0, 42 + deltaTotal)} bulan ini`,
      masuk: formatNumberID(542 + deltaMasuk),
      masukSub: `${incomingPendingCount} perlu diproses`,
      keluar: formatNumberID(419 + deltaKeluar),
      keluarSub: `${draftCount} draft aktif`,
    };
  }, [period, deltaTotal, deltaMasuk, deltaKeluar, draftCount, incomingPendingCount]);

  const filteredDocs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return activeArchives
      .filter((d) => {
        const matchType = docFilter === 'Semua' || d.kategori === docFilter;
        const matchQuery =
          !q ||
          d.nomor.toLowerCase().includes(q) ||
          d.judul.toLowerCase().includes(q) ||
          d.kategori.toLowerCase().includes(q) ||
          d.pengirim.toLowerCase().includes(q);
        return matchType && matchQuery;
      })
      .slice(0, 6);
  }, [activeArchives, docFilter, globalSearch]);

  const recentLogs = state.auditLogs.slice(0, 4);

  return (
    <Layout
      showGlobalSearch
      headerRight={
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy transition-colors text-sm font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Tambah Arsip</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* PageHeader & Period Filter */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">Dashboard</h1>
            <p className="text-sm text-text-secondary">
              Ringkasan inventaris arsip digital, korespondensi surat, dan aktivitas sistem terkini.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter periode statistik"
            className="inline-flex items-center p-1 rounded bg-surface border border-border self-start sm:self-auto"
          >
            {(
              [
                ['all', 'Semua'],
                ['month', 'Bulan Ini'],
                ['week', '7 Hari'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap ${
                  period === key
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-text-secondary hover:text-on-surface'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* StatCards Grid */}
        <section
          aria-label="Statistik arsip"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
        >
          <article className="h-full bg-surface border border-border rounded-md p-6 flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm text-text-secondary">Total Arsip</h2>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-primary-container text-on-primary-container">
                <Archive className="w-4 h-4" />
              </span>
            </header>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[28px] leading-tight font-bold text-on-surface tabular-nums tracking-tight">
                {stats.total}
              </p>
              <span className="text-xs font-medium text-success whitespace-nowrap">
                {stats.totalSub}
              </span>
            </div>
          </article>

          <article className="h-full bg-surface border border-border rounded-md p-6 flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm text-text-secondary">Total Surat Masuk</h2>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-warning-container text-on-warning-container">
                <Inbox className="w-4 h-4" />
              </span>
            </header>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[28px] leading-tight font-bold text-on-surface tabular-nums tracking-tight">
                {stats.masuk}
              </p>
              <span className="text-xs font-medium text-warning whitespace-nowrap">
                {stats.masukSub}
              </span>
            </div>
          </article>

          <article className="h-full bg-surface border border-border rounded-md p-6 flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm text-text-secondary">Total Surat Keluar</h2>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-success-container text-on-success-container">
                <Send className="w-4 h-4" />
              </span>
            </header>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[28px] leading-tight font-bold text-on-surface tabular-nums tracking-tight">
                {stats.keluar}
              </p>
              <span className="text-xs font-medium text-text-secondary whitespace-nowrap">
                {stats.keluarSub}
              </span>
            </div>
          </article>

          <article className="h-full bg-surface border border-border rounded-md p-6 flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm text-text-secondary">Total Kategori</h2>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-surface-subtle text-on-surface-subtle">
                <FolderTree className="w-4 h-4" />
              </span>
            </header>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[28px] leading-tight font-bold text-on-surface tabular-nums tracking-tight">
                {state.categories.length}
              </p>
              <span className="text-xs font-medium text-text-secondary whitespace-nowrap">
                {state.folders.reduce((acc, f) => acc + Math.max(1, f.subfoldersCount), 0)} folder aktif
              </span>
            </div>
          </article>
        </section>

        {/* Main Content Split: Dokumen Terbaru (2/3) + Aktivitas Terbaru (1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Dokumen Terbaru */}
          <section className="lg:col-span-2 bg-surface border border-border rounded-md flex flex-col overflow-hidden">
            <div className="p-4 lg:px-6 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-semibold text-on-surface">Dokumen Terbaru</h2>
                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-xs font-medium tabular-nums">
                  {filteredDocs.length}
                </span>
              </div>

              <div className="flex items-center gap-1" role="tablist" aria-label="Filter jenis dokumen">
                {(['Semua', 'Surat Masuk', 'Surat Keluar'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={docFilter === tab}
                    onClick={() => setDocFilter(tab)}
                    className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap ${
                      docFilter === tab
                        ? 'bg-surface-subtle text-on-surface'
                        : 'text-text-secondary hover:text-on-surface'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {filteredDocs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-subtle border-b border-border">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                        Nomor Surat
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                        Judul &amp; Perihal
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
                    {filteredDocs.map((doc) => (
                      <tr
                        key={doc.id}
                        className="hover:bg-background transition-colors cursor-pointer"
                        onClick={() => navigate('detail-dokumen', { docId: doc.id })}
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-sm font-medium text-on-surface font-mono tabular-nums">
                            {doc.nomor}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-on-surface line-clamp-1">{doc.judul}</span>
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
                        <td
                          className="px-4 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            aria-label={`Unduh ${doc.nomor}`}
                            onClick={() => downloadArchive(doc)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded bg-surface text-on-surface-subtle border border-border hover:bg-surface-subtle hover:text-on-surface transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center flex flex-col items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-subtle text-text-secondary">
                  <FileSearch className="w-5 h-5" />
                </span>
                <p className="text-sm font-semibold text-on-surface">Dokumen tidak ditemukan</p>
                <p className="text-xs text-text-secondary">
                  Coba ubah kata kunci pencarian atau reset filter jenis dokumen.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setGlobalSearch('');
                    setDocFilter('Semua');
                  }}
                  className="mt-1 px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle"
                >
                  Reset Filter
                </button>
              </div>
            )}
          </section>

          {/* Aktivitas Terbaru */}
          <section className="bg-surface border border-border rounded-md flex flex-col overflow-hidden">
            <div className="p-4 lg:px-6 border-b border-border flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-on-surface">Aktivitas Terbaru</h2>
              <button
                type="button"
                onClick={() => navigate('aktivitas')}
                className="text-xs font-medium text-primary hover:underline"
              >
                Lihat Audit
              </button>
            </div>

            <ul className="divide-y divide-border">
              {recentLogs.map((log) => {
                const { icon: Icon, bg } = getActivityIcon(log.action);
                return (
                  <li key={log.id} className="p-4 flex items-start gap-3">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full shrink-0 mt-0.5 ${bg}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-on-surface leading-snug">
                        <span className="font-medium">{log.userName}</span> — {log.description}
                      </p>
                      <p className="text-xs text-text-secondary mt-1 tabular-nums">
                        {formatRelativeTimeID(log.timestamp)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      {showAddModal && (
        <ArchiveFormModal mode="create" onClose={() => setShowAddModal(false)} />
      )}
    </Layout>
  );
};
