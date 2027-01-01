import React from 'react';
import { Star } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useArsipin } from '../context/ArsipinContext';
import { formatDateID, formatFileSize } from '../utils/formatters';

export const FavoritPage: React.FC = () => {
  const { favoriteArchives, toggleFavorite, navigate } = useArsipin();

  return (
    <Layout
      headerLeft={
        <span className="text-sm font-semibold text-on-surface whitespace-nowrap">
          Arsip Favorit
        </span>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Favorit</h1>
          <p className="text-sm text-text-secondary">
            Akses cepat ke dokumen penting yang Anda tandai tanpa menduplikasi file asli.
          </p>
        </section>

        {favoriteArchives.length === 0 ? (
          <section className="bg-surface border border-border rounded-md p-12 text-center flex flex-col items-center gap-3">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-subtle text-text-secondary">
              <Star className="w-6 h-6" />
            </span>
            <h2 className="text-base font-semibold text-on-surface">Belum ada dokumen favorit</h2>
            <p className="text-sm text-text-secondary max-w-md">
              Tandai ikon bintang pada dokumen penting di Pusat Arsip atau Detail Dokumen untuk
              mengaksesnya dengan cepat di sini.
            </p>
            <button
              type="button"
              onClick={() => navigate('pusat-arsip')}
              className="mt-1 px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium"
            >
              Jelajahi Pusat Arsip
            </button>
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {favoriteArchives.map((doc) => (
              <article
                key={doc.id}
                className="bg-surface border border-border rounded-md p-6 flex flex-col justify-between gap-4 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-primary font-mono tabular-nums">
                      {doc.nomor}
                    </span>
                    <h2 className="text-sm font-semibold text-on-surface mt-1 leading-snug">
                      {doc.judul}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label={`Hapus ${doc.nomor} dari favorit`}
                    onClick={() => toggleFavorite(doc.id)}
                    className="p-1.5 rounded text-warning hover:bg-surface-subtle shrink-0"
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>
                <p className="text-xs text-text-secondary">
                  {doc.kategori} ·{' '}
                  <span className="tabular-nums">{formatDateID(doc.tanggalSurat)}</span> ·{' '}
                  <span className="tabular-nums">{formatFileSize(doc.fileSizeMB)}</span>
                </p>
                <footer className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => navigate('detail-dokumen', { docId: doc.id })}
                    className="px-3 py-1.5 rounded text-sm font-medium text-primary hover:bg-primary-container transition-colors"
                  >
                    Lihat Detail
                  </button>
                </footer>
              </article>
            ))}
          </section>
        )}
      </div>
    </Layout>
  );
};
