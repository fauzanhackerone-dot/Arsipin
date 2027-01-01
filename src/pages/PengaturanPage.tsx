import React, { useRef, useState } from 'react';
import { DatabaseBackup, RotateCcw, Upload } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ConfirmModal } from '../components/Modals';
import { useArsipin } from '../context/ArsipinContext';
import { formatDateTimeID, formatNumberID } from '../utils/formatters';

export const PengaturanPage: React.FC = () => {
  const {
    state,
    activeArchives,
    updateSettings,
    runBackup,
    importBackupJson,
    resetDemoData,
  } = useArsipin();

  const [organizationName, setOrganizationName] = useState(state.settings.organizationName);
  const [appName, setAppName] = useState(state.settings.appName);
  const [maxUploadMB, setMaxUploadMB] = useState(state.settings.maxUploadMB);
  const [retentionDays, setRetentionDays] = useState(state.settings.retentionDays);
  const [allowedFormats, setAllowedFormats] = useState(state.settings.allowedFormats);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const importRef = useRef<HTMLInputElement>(null);

  const totalFiles = 1275 + activeArchives.length;
  const usedGB = Number(
    (
      state.settings.baseStorageUsedGB +
      Math.max(0, state.archives.reduce((acc, d) => acc + d.fileSizeMB, 0) - 18.1) / 1024
    ).toFixed(1),
  );
  const usedPct = Math.min(100, Math.max(4, Math.round((usedGB / state.settings.storageLimitGB) * 100)));

  const handleSave = () => {
    updateSettings({
      appName: appName.trim() || 'ARSIPIN',
      organizationName: organizationName.trim() || 'BREN Digital Solutions',
      maxUploadMB: Math.max(1, Number(maxUploadMB) || 25),
      retentionDays: Math.max(7, Number(retentionDays) || 30),
      allowedFormats: allowedFormats.trim() || 'PDF, DOCX, JPG, PNG',
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importBackupJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <Layout
      headerLeft={
        <span className="text-sm font-semibold text-on-surface whitespace-nowrap">
          Pengaturan Sistem &amp; Backup
        </span>
      }
      headerRight={
        <button
          type="button"
          onClick={handleSave}
          className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap shrink-0"
        >
          Simpan Pengaturan
        </button>
      }
    >
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">
            Pengaturan &amp; Penyimpanan
          </h1>
          <p className="text-sm text-text-secondary">
            Kelola identitas aplikasi, batas unggahan, retensi sampah, serta cadangan data arsip lokal.
          </p>
        </section>

        {/* Identitas & Batas Unggahan */}
        <section className="bg-surface border border-border rounded-md p-6 flex flex-col gap-5">
          <h2 className="text-base font-semibold text-on-surface">
            Identitas Aplikasi &amp; Unggahan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-on-surface">Nama Aplikasi</span>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-on-surface">Nama Instansi</span>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-on-surface">
                Maksimal Ukuran File (MB)
              </span>
              <input
                type="number"
                min={1}
                max={200}
                value={maxUploadMB}
                onChange={(e) => setMaxUploadMB(Number(e.target.value))}
                className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface tabular-nums focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-on-surface">
                Masa Retensi Sampah (Hari)
              </span>
              <input
                type="number"
                min={7}
                max={365}
                value={retentionDays}
                onChange={(e) => setRetentionDays(Number(e.target.value))}
                className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface tabular-nums focus:border-primary"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Format File Diizinkan</span>
            <input
              type="text"
              value={allowedFormats}
              onChange={(e) => setAllowedFormats(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            />
          </label>
        </section>

        {/* Penyimpanan & Backup */}
        <section className="bg-surface border border-border rounded-md p-6 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-on-surface">
                Penyimpanan &amp; Cadangan (Backup)
              </h2>
              <p className="text-sm text-text-secondary tabular-nums mt-0.5">
                Total {formatNumberID(totalFiles)} file · {String(usedGB).replace('.', ',')} GB
                terpakai dari {state.settings.storageLimitGB} GB
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface border border-border text-on-surface hover:bg-surface-subtle text-sm font-medium"
              >
                <Upload className="w-4 h-4" />
                <span>Pulihkan JSON</span>
              </button>
              <input
                ref={importRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="sr-only"
              />
              <button
                type="button"
                onClick={runBackup}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface border border-border text-on-surface hover:bg-surface-subtle text-sm font-medium"
              >
                <DatabaseBackup className="w-4 h-4" />
                <span>Jalankan Backup Sekarang</span>
              </button>
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${usedPct}%` }}
            />
          </div>

          <div className="border-t border-border pt-4 flex flex-col gap-3">
            {state.backups.map((b) => (
              <div
                key={b.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div>
                  <span className="text-on-surface font-medium">{b.label}</span>
                  <span className="text-xs text-text-secondary ml-2 tabular-nums">
                    ({formatNumberID(b.fileCount)} file · {b.sizeLabel})
                  </span>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container text-xs font-medium self-start sm:self-auto tabular-nums">
                  {b.status} · {formatDateTimeID(b.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Reset Data Demo */}
        <section className="bg-surface border border-border rounded-md p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-on-surface">Pulihkan Data Awal</h2>
            <p className="text-sm text-text-secondary mt-0.5">
              Mengembalikan seluruh arsip, folder, disposisi, dan pengaturan lokal ke data bawaan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-danger-container text-on-danger-container hover:bg-danger hover:text-on-danger text-sm font-medium transition-colors shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Data</span>
          </button>
        </section>
      </div>

      {showResetConfirm && (
        <ConfirmModal
          title="Pulihkan Data Awal ARSIPIN?"
          message="Semua perubahan yang disimpan secara lokal akan diganti dengan data awal bawaan."
          confirmLabel="Ya, Reset Data"
          onConfirm={resetDemoData}
          onClose={() => setShowResetConfirm(false)}
        />
      )}
    </Layout>
  );
};
