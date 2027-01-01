import { ArchiveDoc, AuditLogItem, ArsipinState } from '../types/arsipin';

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatDateID(isoDate?: string): string {
  if (!isoDate) return '-';
  const datePart = isoDate.slice(0, 10);
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, '0')} ${MONTHS_ID[m - 1] || 'Jan'} ${y}`;
}

export function formatDateTimeID(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  const d = String(date.getDate()).padStart(2, '0');
  const m = MONTHS_ID[date.getMonth()];
  const y = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${d} ${m} ${y}, ${hh}:${mm}`;
}

export function formatRelativeTimeID(isoTimestamp: string): string {
  const now = new Date('2027-01-01T17:30:00.000Z').getTime();
  const ts = new Date(isoTimestamp).getTime();
  if (Number.isNaN(ts)) return isoTimestamp;
  const diffMin = Math.round((now - ts) / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60 && diffMin > 0) return `${diffMin} menit lalu`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24 && diffHr > 0) return `${diffHr} jam lalu`;
  return formatDateTimeID(isoTimestamp);
}

export function formatFileSize(mb: number): string {
  return `${mb.toFixed(1).replace('.', ',')} MB`;
}

export function formatNumberID(num: number): string {
  return num.toLocaleString('id-ID');
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function downloadDocumentFile(doc: ArchiveDoc, organizationName: string): void {
  if (doc.fileDataUrl) {
    const a = document.createElement('a');
    a.href = doc.fileDataUrl;
    a.download = doc.fileName;
    a.click();
    return;
  }

  const content = [
    organizationName.toUpperCase(),
    'ARSIP DIGITAL RESMI — ARSIPIN',
    '================================================',
    `Nomor Surat   : ${doc.nomor}`,
    `Judul Dokumen : ${doc.judul}`,
    `Perihal       : ${doc.perihal}`,
    `Kategori      : ${doc.kategori}`,
    `Tanggal Surat : ${formatDateID(doc.tanggalSurat)}`,
    doc.tanggalDiterima ? `Tgl Diterima  : ${formatDateID(doc.tanggalDiterima)}` : null,
    `Pengirim      : ${doc.pengirim}`,
    `Penerima      : ${doc.penerima}`,
    `Status        : ${doc.status}`,
    `Nama Lampiran : ${doc.fileName} (${formatFileSize(doc.fileSizeMB)})`,
    '------------------------------------------------',
    '',
    doc.isiRingkas,
    '',
    '------------------------------------------------',
    'Dokumen ini diunduh dari sistem arsip privat ARSIPIN.',
  ]
    .filter(Boolean)
    .join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = doc.fileName.replace(/\.[^.]+$/, '') + '.txt';
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadAuditCsv(logs: AuditLogItem[]): void {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['Waktu', 'Pengguna', 'Aksi', 'Deskripsi'].join(',');
  const rows = logs.map((l) =>
    [escape(formatDateTimeID(l.timestamp)), escape(l.userName), escape(l.action), escape(l.description)].join(','),
  );
  const csv = [header, ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `arsipin-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJsonBackup(state: ArsipinState): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: state.settings.appName,
    organization: state.settings.organizationName,
    data: {
      archives: state.archives,
      categories: state.categories,
      folders: state.folders,
      dispositions: state.dispositions,
      users: state.users,
      auditLogs: state.auditLogs,
      settings: state.settings,
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `arsipin-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
