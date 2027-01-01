import React, { useMemo, useState } from 'react';
import { FileSearch, Search } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useArsipin } from '../context/ArsipinContext';
import { formatDateID, formatFileSize } from '../utils/formatters';

export const PencarianPage: React.FC = () => {
  const { state, activeArchives, navigate, downloadArchive } = useArsipin();

  const [query, setQuery] = useState('001/ABC/I/2027');
  const [catFilter, setCatFilter] = useState('Semua');
  const [fileTypeFilter, setFileTypeFilter] = useState('Semua');
  const [dateFrom, setDateFrom] = useState('');

  const { results, isExactMatch, elapsedMs } = useMemo(() => {
    const start = performance.now();
    const q = query.trim().toLowerCase();
    let exact = false;

    const matched = activeArchives.filter((d) => {
      const catOk = catFilter === 'Semua' || d.kategori === catFilter;
      const fileOk =
        fileTypeFilter === 'Semua' ||
        (fileTypeFilter === 'pdf' && d.fileType === 'pdf') ||
        (fileTypeFilter === 'img' && (d.fileType === 'jpg' || d.fileType === 'png')) ||
        (fileTypeFilter === 'docx' && d.fileType === 'docx');
      const dateOk = !dateFrom || d.tanggalSurat >= dateFrom;
      if (!catOk || !fileOk || !dateOk) return false;
      if (!q) return true;

      if (d.nomor.toLowerCase() === q) {
        exact = true;
        return true;
      }

      return (
        d.nomor.toLowerCase().includes(q) ||
        d.judul.toLowerCase().includes(q) ||
        d.perihal.toLowerCase().includes(q) ||
        d.pengirim.toLowerCase().includes(q) ||
        d.penerima.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q)
      );
    });

    const elapsed = Math.max(1, Math.round(performance.now() - start + 4));
    return { results: matched, isExactMatch: exact, elapsedMs: elapsed };
  }, [activeArchives, query, catFilter, fileTypeFilter, dateFrom]);

  const handleReset = () => {
    setQuery('');
    setCatFilter('Semua');
    setFileTypeFilter('Semua');
    setDateFrom('');
  };

  return (
    <Layout
      headerLeft={
        <span className="text-sm font-semibold text-on-surface whitespace-nowrap">
          Pencarian Dokumen Global
        </span>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Search Hero Panel */}
        <section className="bg-surface border border-border rounded-md p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">
              Temukan Arsip dalam Hitungan Detik
            </h1>
            <p className="text-sm text-text-secondary">
              Mendukung pencarian nomor surat persis (contoh: 001/ABC/I/2027), sebagian nomor, kata kunci perihal, pengirim, hingga nama file.
            </p>
          </div>

          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="absolute left-3.5 text-text-secondary pointer-events-none"
            >
              <Search className="w-5 h-5" />
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ketik nomor surat, judul, perihal, pengirim, atau nama file..."
              className="w-full pl-11 pr-4 py-2.5 rounded bg-background border border-border text-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              aria-label="Filter kategori"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            >
              <option value="Semua">Semua Kategori</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter jenis dokumen"
              value={fileTypeFilter}
              onChange={(e) => setFileTypeFilter(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            >
              <option value="Semua">Semua Jenis File</option>
              <option value="pdf">PDF (.pdf)</option>
              <option value="img">Gambar (.jpg, .png)</option>
              <option value="docx">Dokumen Word (.docx)</option>
            </select>
            <input
              type="date"
              aria-label="Dari tanggal"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3.5 py-2 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary"
            />
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
            >
              Reset Filter
            </button>
          </div>
        </section>

        {/* Search Results */}
        <section className="bg-surface border border-border rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-on-surface">
              Hasil Pencarian ({results.length} ditemukan)
            </h2>
            {query.trim() && (
              <span className="text-xs font-medium text-success tabular-nums">
                {isExactMatch ? 'Kecocokan Nomor Surat Persis' : 'Pencarian Kata Kunci'} · {elapsedMs} ms
              </span>
            )}
          </div>

          {results.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-subtle text-text-secondary">
                <FileSearch className="w-5 h-5" />
              </span>
              <p className="text-sm font-semibold text-on-surface">Tidak ada hasil yang cocok</p>
              <p className="text-xs text-text-secondary">
                Coba gunakan kata kunci lain atau bersihkan filter pencarian.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {results.map((doc) => (
                <article
                  key={doc.id}
                  className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-background transition-colors"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-primary font-mono tabular-nums">
                        {doc.nomor}
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container text-xs font-medium">
                        {doc.kategori}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-on-surface">{doc.judul}</h3>
                    <p className="text-xs text-text-secondary">
                      Pengirim: {doc.pengirim} · File: {doc.fileName} ({formatFileSize(doc.fileSizeMB)}) ·{' '}
                      <span className="tabular-nums">{formatDateID(doc.tanggalSurat)}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate('detail-dokumen', { docId: doc.id })}
                      className="px-4 py-2 rounded bg-surface border border-border text-sm font-medium text-on-surface hover:bg-surface-subtle whitespace-nowrap"
                    >
                      Lihat Detail
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadArchive(doc)}
                      className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap"
                    >
                      Unduh
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
};
