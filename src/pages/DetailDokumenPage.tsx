import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileText,
  GitBranch,
  Pencil,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ArchiveFormModal, ConfirmModal, DispositionModal } from '../components/Modals';
import { DispositionStatusBadge, StatusBadge } from '../components/StatusText';
import { useArsipin } from '../context/ArsipinContext';
import { FileExtension } from '../types/arsipin';
import { formatDateID, formatFileSize } from '../utils/formatters';

export const DetailDokumenPage: React.FC = () => {
  const {
    state,
    selectedDocId,
    previousRoute,
    navigate,
    toggleFavorite,
    downloadArchive,
    replaceAttachment,
    trashArchives,
    showToast,
  } = useArsipin();

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDispositionModal, setShowDispositionModal] = useState(false);
  const [showTrashConfirm, setShowTrashConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const doc =
    state.archives.find((d) => d.id === selectedDocId) ||
    state.archives.find((d) => !d.deletedAt);

  if (!doc) {
    return (
      <Layout
        headerLeft={
          <button
            type="button"
            onClick={() => navigate('pusat-arsip')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-border bg-surface text-xs font-medium text-on-surface hover:bg-surface-subtle"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
        }
      >
        <div className="max-w-3xl mx-auto bg-surface border border-border rounded-md p-10 text-center">
          <p className="text-base font-semibold text-on-surface">Dokumen tidak ditemukan</p>
          <p className="text-sm text-text-secondary mt-1">
            Dokumen mungkin telah dihapus dari repositori.
          </p>
        </div>
      </Layout>
    );
  }

  const folderName = state.folders.find((f) => f.id === doc.folderId)?.name || 'Tanpa Folder';
  const linkedDispositions = state.dispositions.filter((dsp) => dsp.docId === doc.id);

  const handleFileReplace = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeMB = Math.max(0.1, Number((file.size / (1024 * 1024)).toFixed(2)));
    if (sizeMB > state.settings.maxUploadMB) {
      showToast(
        `Ukuran file melebihi batas maksimal ${state.settings.maxUploadMB} MB.`,
        'danger',
      );
      return;
    }
    const ext = (file.name.split('.').pop()?.toLowerCase() || 'pdf') as FileExtension;
    const validExt: FileExtension =
      ext === 'docx' || ext === 'jpg' || ext === 'png' ? ext : 'pdf';

    if (file.size <= 2 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        replaceAttachment(
          doc.id,
          file.name,
          sizeMB,
          validExt,
          typeof reader.result === 'string' ? reader.result : undefined,
        );
      };
      reader.readAsDataURL(file);
    } else {
      replaceAttachment(doc.id, file.name, sizeMB, validExt);
    }
    e.target.value = '';
  };

  return (
    <Layout
      headerLeft={
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate(previousRoute === 'detail-dokumen' ? 'pusat-arsip' : previousRoute)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-border bg-surface text-xs font-medium text-on-surface hover:bg-surface-subtle shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
          <span className="hidden sm:inline text-sm font-medium text-on-surface font-mono tabular-nums truncate">
            {doc.nomor}
          </span>
        </div>
      }
      headerRight={
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle whitespace-nowrap"
          >
            <Pencil className="w-4 h-4" />
            <span className="hidden sm:inline">Edit Metadata</span>
          </button>
          <button
            type="button"
            onClick={() => downloadArchive(doc)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Unduh PDF</span>
          </button>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Document Preview Viewer (2/3) */}
        <section className="lg:col-span-2 bg-surface border border-border rounded-md flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-surface-subtle">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <FileText className="w-4 h-4 text-primary shrink-0" />
              <span className="text-sm font-medium text-on-surface truncate">
                {doc.fileName}
              </span>
              <span className="text-xs text-on-surface-subtle tabular-nums">
                ({formatFileSize(doc.fileSizeMB)} · Signed URL aktif)
              </span>
            </div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container text-xs font-medium">
              {doc.isPrivate ? 'Privat' : 'Internal'}
            </span>
          </div>

          <div className="p-6 sm:p-10 bg-surface-subtle flex justify-center">
            {doc.fileDataUrl && (doc.fileType === 'jpg' || doc.fileType === 'png') ? (
              <div className="w-full max-w-xl bg-surface border border-border rounded p-4">
                <img
                  src={doc.fileDataUrl}
                  alt={doc.judul}
                  className="w-full h-auto rounded object-contain max-h-[600px]"
                />
              </div>
            ) : doc.fileDataUrl && doc.fileType === 'pdf' ? (
              <iframe
                title={`Pratinjau ${doc.fileName}`}
                src={doc.fileDataUrl}
                className="w-full max-w-2xl h-[620px] bg-surface border border-border rounded"
              />
            ) : (
              <div className="w-full max-w-xl bg-surface border border-border rounded p-8 sm:p-10 flex flex-col gap-6 shadow-xs">
                <div className="border-b border-border pb-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-primary-navy tracking-tight">
                      PT {state.settings.organizationName.toUpperCase()}
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">{doc.pengirim}</p>
                  </div>
                  <p className="text-xs text-text-secondary tabular-nums whitespace-nowrap">
                    {formatDateID(doc.tanggalSurat)}
                  </p>
                </div>

                <div className="flex flex-col gap-1">
                  <p className="text-xs text-on-surface font-mono tabular-nums">
                    Nomor: {doc.nomor}
                  </p>
                  <p className="text-xs font-medium text-on-surface">
                    Perihal: {doc.perihal}
                  </p>
                </div>

                <div className="flex flex-col gap-4 text-sm text-on-surface-subtle leading-relaxed">
                  <p>Kepada Yth. {doc.penerima},</p>
                  <p>{doc.isiRingkas}</p>
                  <p>
                    Demikian surat ini disampaikan untuk dapat ditindaklanjuti sesuai prosedur tata
                    kelola kearsipan yang berlaku.
                  </p>
                </div>

                <div className="pt-8 flex justify-end">
                  <div className="text-right">
                    <p className="text-xs text-text-secondary">Hormat kami,</p>
                    <p className="text-sm font-semibold text-on-surface mt-10">
                      {doc.pengirim}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Metadata & Actions Sidebar (1/3) */}
        <aside className="flex flex-col gap-6">
          <div className="bg-surface border border-border rounded-md p-6 flex flex-col gap-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-2">
                  <StatusBadge status={doc.status} />
                </div>
                <h1 className="text-base font-semibold text-on-surface leading-snug">
                  {doc.judul}
                </h1>
              </div>
              <button
                type="button"
                aria-label={doc.isFavorite ? 'Hapus dari favorit' : 'Tandai favorit'}
                onClick={() => toggleFavorite(doc.id)}
                className={`p-2 rounded border border-border transition-colors shrink-0 ${
                  doc.isFavorite
                    ? 'text-warning bg-warning-container/40 border-warning/40'
                    : 'text-text-secondary hover:text-warning hover:bg-surface-subtle'
                }`}
              >
                <Star className={`w-4 h-4 ${doc.isFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>

            <dl className="grid grid-cols-1 gap-2.5 border-t border-border pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Nomor Surat</dt>
                <dd className="font-medium text-on-surface font-mono tabular-nums text-right">
                  {doc.nomor}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Kategori</dt>
                <dd className="font-medium text-on-surface text-right">{doc.kategori}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Folder Kerja</dt>
                <dd className="font-medium text-on-surface text-right">{folderName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Tanggal Surat</dt>
                <dd className="font-medium text-on-surface tabular-nums text-right">
                  {formatDateID(doc.tanggalSurat)}
                </dd>
              </div>
              {doc.tanggalDiterima && (
                <div className="flex justify-between gap-3">
                  <dt className="text-text-secondary">Tgl Diterima</dt>
                  <dd className="font-medium text-on-surface tabular-nums text-right">
                    {formatDateID(doc.tanggalDiterima)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Pengirim</dt>
                <dd className="font-medium text-on-surface text-right">{doc.pengirim}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Penerima</dt>
                <dd className="font-medium text-on-surface text-right">{doc.penerima}</dd>
              </div>
            </dl>

            <div className="border-t border-border pt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowDispositionModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-surface border border-border text-on-surface hover:bg-surface-subtle text-sm font-medium"
              >
                <GitBranch className="w-4 h-4" />
                <span>Buat Disposisi</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-surface border border-border text-on-surface hover:bg-surface-subtle text-sm font-medium"
              >
                <Upload className="w-4 h-4" />
                <span>Ganti File Lampiran</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.jpg,.jpeg,.png"
                onChange={handleFileReplace}
                className="sr-only"
              />

              <button
                type="button"
                onClick={() => setShowTrashConfirm(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-danger-container text-on-danger-container hover:bg-danger hover:text-on-danger text-sm font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus ke Sampah</span>
              </button>
            </div>
          </div>

          {linkedDispositions.length > 0 && (
            <div className="bg-surface border border-border rounded-md p-5 flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-on-surface">
                Riwayat Disposisi ({linkedDispositions.length})
              </h2>
              <ul className="divide-y divide-border">
                {linkedDispositions.map((dsp) => (
                  <li key={dsp.id} className="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-on-surface">
                        {dsp.recipientName}
                      </span>
                      <DispositionStatusBadge status={dsp.status} />
                    </div>
                    <p className="text-xs text-text-secondary">{dsp.instruction}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {showEditModal && (
        <ArchiveFormModal
          mode="edit"
          initialDoc={doc}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {showDispositionModal && (
        <DispositionModal
          defaultDocId={doc.id}
          onClose={() => setShowDispositionModal(false)}
        />
      )}

      {showTrashConfirm && (
        <ConfirmModal
          title="Pindahkan ke Sampah Arsip?"
          message={`Dokumen ${doc.nomor} akan dipindahkan ke Sampah Arsip dan masih dapat dipulihkan selama ${state.settings.retentionDays} hari.`}
          confirmLabel="Hapus ke Sampah"
          onConfirm={() => {
            trashArchives([doc.id]);
            navigate('pusat-arsip');
          }}
          onClose={() => setShowTrashConfirm(false)}
        />
      )}
    </Layout>
  );
};
