import React, { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import {
  ArchiveDoc,
  ArchiveStatus,
  CategoryItem,
  DispositionPriority,
  FileExtension,
  UserAccount,
  UserRole,
  UserStatus,
} from '../types/arsipin';
import { useArsipin } from '../context/ArsipinContext';
import { formatFileSize } from '../utils/formatters';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-surface border border-border rounded-lg w-full ${maxWidthClass} max-h-[90vh] flex flex-col overflow-hidden shadow-xl`}
      >
        <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0">
          <h2 className="text-base font-semibold text-on-surface">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1 rounded text-text-secondary hover:bg-surface-subtle hover:text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
};

interface ArchiveFormModalProps {
  mode: 'create' | 'edit';
  defaultCategory?: string;
  initialDoc?: ArchiveDoc;
  onClose: () => void;
}

const STATUS_OPTIONS: ArchiveStatus[] = [
  'Baru',
  'Diproses',
  'Draft',
  'Final',
  'Terkirim',
  'Selesai',
  'Diarsipkan',
];

export const ArchiveFormModal: React.FC<ArchiveFormModalProps> = ({
  mode,
  defaultCategory = 'Surat Masuk',
  initialDoc,
  onClose,
}) => {
  const { state, activeArchives, addArchive, updateArchive, showToast } = useArsipin();

  const [nomor, setNomor] = useState(initialDoc?.nomor || '');
  const [judul, setJudul] = useState(initialDoc?.judul || '');
  const [perihal, setPerihal] = useState(initialDoc?.perihal || '');
  const [kategori, setKategori] = useState(initialDoc?.kategori || defaultCategory);
  const [folderId, setFolderId] = useState(initialDoc?.folderId || state.folders[0]?.id || '');
  const [tanggalSurat, setTanggalSurat] = useState(initialDoc?.tanggalSurat || '2027-01-01');
  const [tanggalDiterima, setTanggalDiterima] = useState(
    initialDoc?.tanggalDiterima || '2027-01-01',
  );
  const [pengirim, setPengirim] = useState(
    initialDoc?.pengirim || (defaultCategory === 'Surat Keluar' ? state.settings.organizationName : ''),
  );
  const [penerima, setPenerima] = useState(
    initialDoc?.penerima || (defaultCategory === 'Surat Masuk' ? 'Kepala Operasional' : ''),
  );
  const [status, setStatus] = useState<ArchiveStatus>(
    initialDoc?.status || (defaultCategory === 'Surat Keluar' ? 'Draft' : 'Baru'),
  );
  const [isiRingkas, setIsiRingkas] = useState(initialDoc?.isiRingkas || '');
  const [fileName, setFileName] = useState(initialDoc?.fileName || 'Dokumen_Arsip_2027.pdf');
  const [fileSizeMB, setFileSizeMB] = useState(initialDoc?.fileSizeMB || 1.2);
  const [fileType, setFileType] = useState<FileExtension>(initialDoc?.fileType || 'pdf');
  const [fileDataUrl, setFileDataUrl] = useState<string | undefined>(initialDoc?.fileDataUrl);

  const duplicateExists =
    nomor.trim().length > 0 &&
    activeArchives.some(
      (d) =>
        d.nomor.toLowerCase() === nomor.trim().toLowerCase() &&
        d.id !== initialDoc?.id,
    );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setFileName(file.name);
    setFileSizeMB(sizeMB);
    setFileType(validExt);

    if (file.size <= 2 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => setFileDataUrl(typeof reader.result === 'string' ? reader.result : undefined);
      reader.readAsDataURL(file);
    } else {
      setFileDataUrl(undefined);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomor.trim() || !judul.trim()) return;

    const payload = {
      nomor: nomor.trim(),
      judul: judul.trim(),
      perihal: perihal.trim() || judul.trim(),
      kategori,
      folderId: folderId || undefined,
      tanggalSurat,
      tanggalDiterima: kategori === 'Surat Masuk' ? tanggalDiterima : undefined,
      pengirim: pengirim.trim() || state.settings.organizationName,
      penerima: penerima.trim() || 'Divisi Operasional',
      status,
      fileName: fileName.trim() || `${nomor.replace(/[^\w-]/g, '_')}.pdf`,
      fileSizeMB,
      fileType,
      fileDataUrl,
      isiRingkas:
        isiRingkas.trim() ||
        `Dokumen resmi dengan perihal "${judul.trim()}" telah diregistrasikan dan disimpan pada repositori arsip digital ${state.settings.appName}.`,
    };

    if (mode === 'edit' && initialDoc) {
      updateArchive(initialDoc.id, payload);
    } else {
      addArchive(payload);
    }
    onClose();
  };

  return (
    <ModalShell
      title={
        mode === 'edit'
          ? 'Edit Metadata Arsip'
          : defaultCategory === 'Surat Masuk'
            ? 'Registrasi Surat Masuk'
            : defaultCategory === 'Surat Keluar'
              ? 'Buat Surat Keluar'
              : 'Tambah Arsip Baru'
      }
      onClose={onClose}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">
            Nomor Surat <span className="text-danger">*</span>
          </span>
          <input
            type="text"
            required
            value={nomor}
            onChange={(e) => setNomor(e.target.value)}
            placeholder="Contoh: 005/BREN/I/2027"
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface font-mono focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
          />
          {duplicateExists && (
            <span className="text-xs font-medium text-warning">
              Peringatan: Nomor surat ini sudah terdaftar di arsip.
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">
            Judul Dokumen <span className="text-danger">*</span>
          </span>
          <input
            type="text"
            required
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            placeholder="Contoh: Surat Penawaran Kerja Sama Sistem"
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Kategori</span>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
            >
              {state.categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Folder Kerja</span>
            <select
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
            >
              <option value="">Tanpa Folder</option>
              {state.folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">
              Tanggal Surat <span className="text-danger">*</span>
            </span>
            <input
              type="date"
              required
              value={tanggalSurat}
              onChange={(e) => setTanggalSurat(e.target.value)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
            />
          </label>

          {kategori === 'Surat Masuk' ? (
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-on-surface">Tanggal Diterima</span>
              <input
                type="date"
                value={tanggalDiterima}
                onChange={(e) => setTanggalDiterima(e.target.value)}
                className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>
          ) : (
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-on-surface">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ArchiveStatus)}
                className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Pengirim</span>
            <input
              type="text"
              value={pengirim}
              onChange={(e) => setPengirim(e.target.value)}
              placeholder="Nama instansi atau divisi"
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Penerima</span>
            <input
              type="text"
              value={penerima}
              onChange={(e) => setPenerima(e.target.value)}
              placeholder="Tujuan surat"
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
            />
          </label>
        </div>

        {kategori === 'Surat Masuk' && (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Status Penanganan</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ArchiveStatus)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">Perihal / Ringkasan Isi</span>
          <textarea
            rows={2}
            value={isiRingkas}
            onChange={(e) => setIsiRingkas(e.target.value)}
            placeholder="Catatan ringkas mengenai isi surat atau dokumen..."
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none resize-none"
          />
        </label>

        {/* File Attachment */}
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">Lampiran Dokumen</span>
          <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-md border border-dashed border-border bg-background hover:bg-surface-subtle cursor-pointer transition-colors">
            <span className="flex items-center gap-2.5 min-w-0">
              <Upload className="w-4 h-4 text-primary shrink-0" />
              <span className="text-sm text-on-surface truncate">
                {fileName} ({formatFileSize(fileSizeMB)})
              </span>
            </span>
            <span className="text-xs font-medium text-primary whitespace-nowrap shrink-0">
              Pilih File
            </span>
            <input
              type="file"
              accept=".pdf,.docx,.jpg,.jpeg,.png"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium"
          >
            {mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Arsip'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

interface DispositionModalProps {
  defaultDocId?: string;
  onClose: () => void;
}

export const DispositionModal: React.FC<DispositionModalProps> = ({ defaultDocId, onClose }) => {
  const { activeArchives, state, addDisposition } = useArsipin();
  const [docId, setDocId] = useState(defaultDocId || activeArchives[0]?.id || '');
  const [recipientName, setRecipientName] = useState(state.users[1]?.name || 'Siti Aminah');
  const [recipientDivision, setRecipientDivision] = useState(
    state.users[1]?.division || 'Kepala Operasional',
  );
  const [priority, setPriority] = useState<DispositionPriority>('Normal');
  const [deadline, setDeadline] = useState('2027-01-08');
  const [instruction, setInstruction] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const doc = activeArchives.find((d) => d.id === docId);
    if (!doc || !instruction.trim()) return;
    addDisposition({
      docId: doc.id,
      nomorSurat: doc.nomor,
      recipientName: recipientName.trim(),
      recipientDivision: recipientDivision.trim(),
      instruction: instruction.trim(),
      priority,
      deadline,
      status: 'Menunggu',
    });
    onClose();
  };

  return (
    <ModalShell title="Buat Disposisi Baru" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">Dokumen / Nomor Surat</span>
          <select
            value={docId}
            onChange={(e) => setDocId(e.target.value)}
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          >
            {activeArchives.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nomor} — {d.judul}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Penerima Disposisi</span>
            <select
              value={recipientName}
              onChange={(e) => {
                const name = e.target.value;
                setRecipientName(name);
                const u = state.users.find((usr) => usr.name === name);
                if (u) setRecipientDivision(u.division);
              }}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            >
              {state.users.map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Divisi / Jabatan</span>
            <input
              type="text"
              value={recipientDivision}
              onChange={(e) => setRecipientDivision(e.target.value)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Prioritas</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as DispositionPriority)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            >
              <option value="Rendah">Rendah</option>
              <option value="Normal">Normal</option>
              <option value="Tinggi">Tinggi</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Tenggat Waktu</span>
            <input
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">
            Instruksi / Catatan <span className="text-danger">*</span>
          </span>
          <textarea
            rows={3}
            required
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Contoh: Mohon tindak lanjuti dan laporkan hasilnya sebelum tenggat waktu."
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary resize-none"
          />
        </label>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium"
          >
            Kirim Disposisi
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const FolderModal: React.FC<{
  initial?: { id: string; name: string; description: string };
  onClose: () => void;
}> = ({ initial, onClose }) => {
  const { addFolder, renameFolder } = useArsipin();
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (initial) {
      renameFolder(initial.id, name);
    } else {
      addFolder(name, description);
    }
    onClose();
  };

  return (
    <ModalShell title={initial ? 'Ubah Nama Folder' : 'Folder Baru'} onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">
            Nama Folder <span className="text-danger">*</span>
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Arsip Proyek Q1 2027"
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          />
        </label>
        {!initial && (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Deskripsi Singkat</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tujuan pengelompokan dokumen"
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            />
          </label>
        )}
        <div className="flex justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium"
          >
            Simpan
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const CategoryModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { addCategory } = useArsipin();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tone, setTone] = useState<CategoryItem['tone']>('primary');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addCategory(name, description, tone);
    onClose();
  };

  return (
    <ModalShell title="Kategori Baru" onClose={onClose} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">
            Nama Kategori <span className="text-danger">*</span>
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Nota Dinas"
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">Deskripsi</span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Penjelasan jenis dokumen"
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">Aksen Ikon</span>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as CategoryItem['tone'])}
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          >
            <option value="primary">Biru (Utama)</option>
            <option value="success">Hijau</option>
            <option value="warning">Amber</option>
            <option value="danger">Merah</option>
            <option value="neutral">Netral</option>
          </select>
        </label>
        <div className="flex justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium"
          >
            Tambah Kategori
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const UserModal: React.FC<{ initial?: UserAccount; onClose: () => void }> = ({
  initial,
  onClose,
}) => {
  const { addUser, updateUser } = useArsipin();
  const [name, setName] = useState(initial?.name || '');
  const [email, setEmail] = useState(initial?.email || '');
  const [division, setDivision] = useState(initial?.division || 'Operasional');
  const [role, setRole] = useState<UserRole>(initial?.role || 'Staff');
  const [status, setStatus] = useState<UserStatus>(initial?.status || 'Aktif');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    if (initial) {
      updateUser(initial.id, {
        name: name.trim(),
        email: email.trim(),
        division: division.trim(),
        role,
        status,
      });
    } else {
      addUser({
        name: name.trim(),
        email: email.trim(),
        division: division.trim(),
        role,
        status,
      });
    }
    onClose();
  };

  return (
    <ModalShell
      title={initial ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">
            Nama Lengkap <span className="text-danger">*</span>
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama pegawai"
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">
            Alamat Email <span className="text-danger">*</span>
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@brendigital.id"
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-on-surface">Divisi</span>
          <input
            type="text"
            value={division}
            onChange={(e) => setDivision(e.target.value)}
            className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
          />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Peran (Role)</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            >
              <option value="Super Admin">Super Admin</option>
              <option value="Administrator">Administrator</option>
              <option value="Staff">Staff</option>
              <option value="Viewer">Viewer</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-on-surface">Status Akun</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as UserStatus)}
              className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            >
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium"
          >
            {initial ? 'Simpan Perubahan' : 'Tambah Pengguna'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const MoveCategoryModal: React.FC<{
  count: number;
  onConfirm: (category: string) => void;
  onClose: () => void;
}> = ({ count, onConfirm, onClose }) => {
  const { state } = useArsipin();
  const [target, setTarget] = useState(state.categories[0]?.name || 'Surat Masuk');

  return (
    <ModalShell title="Pindahkan Kategori Arsip" onClose={onClose} maxWidthClass="max-w-md">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-text-secondary">
          Pilih kategori tujuan untuk memindahkan{' '}
          <span className="font-semibold text-on-surface">{count} arsip terpilih</span> tanpa
          menduplikasi berkas.
        </p>
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className="w-full px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
        >
          {state.categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="flex justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(target);
              onClose();
            }}
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium"
          >
            Pindahkan
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export const ConfirmModal: React.FC<{
  title: string;
  message: string;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onClose: () => void;
}> = ({ title, message, confirmLabel, tone = 'danger', onConfirm, onClose }) => (
  <ModalShell title={title} onClose={onClose} maxWidthClass="max-w-md">
    <div className="flex flex-col gap-4">
      <p className="text-sm text-on-surface-subtle">{message}</p>
      <div className="flex justify-end gap-2 pt-4 border-t border-border">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-4 py-2 rounded text-sm font-medium ${
            tone === 'danger'
              ? 'bg-danger text-on-danger hover:bg-on-danger-container'
              : 'bg-primary text-on-primary hover:bg-secondary-navy'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </ModalShell>
);
