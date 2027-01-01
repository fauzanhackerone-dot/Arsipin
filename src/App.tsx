import React from 'react';
import { ArsipinProvider, useArsipin } from './context/ArsipinContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PusatArsipPage } from './pages/PusatArsipPage';
import { PencarianPage } from './pages/PencarianPage';
import { SuratMasukPage } from './pages/SuratMasukPage';
import { SuratKeluarPage } from './pages/SuratKeluarPage';
import { DetailDokumenPage } from './pages/DetailDokumenPage';
import { FolderKategoriPage } from './pages/FolderKategoriPage';
import { DisposisiPage } from './pages/DisposisiPage';
import { FavoritPage } from './pages/FavoritPage';
import { SampahPage } from './pages/SampahPage';
import { AktivitasAuditPage } from './pages/AktivitasAuditPage';
import { PenggunaPage } from './pages/PenggunaPage';
import { PengaturanPage } from './pages/PengaturanPage';

const AppRouter: React.FC = () => {
  const { route, state } = useArsipin();

  if (!state.isAuthenticated || route === 'login') {
    return <LoginPage />;
  }

  switch (route) {
    case 'dashboard':
      return <DashboardPage />;
    case 'pusat-arsip':
      return <PusatArsipPage />;
    case 'pencarian':
      return <PencarianPage />;
    case 'surat-masuk':
      return <SuratMasukPage />;
    case 'surat-keluar':
      return <SuratKeluarPage />;
    case 'detail-dokumen':
      return <DetailDokumenPage />;
    case 'folder-kategori':
      return <FolderKategoriPage />;
    case 'disposisi':
      return <DisposisiPage />;
    case 'favorit':
      return <FavoritPage />;
    case 'sampah':
      return <SampahPage />;
    case 'aktivitas':
      return <AktivitasAuditPage />;
    case 'pengguna':
      return <PenggunaPage />;
    case 'pengaturan':
      return <PengaturanPage />;
    default:
      return <DashboardPage />;
  }
};

export default function App() {
  return (
    <ArsipinProvider>
      <AppRouter />
    </ArsipinProvider>
  );
}
