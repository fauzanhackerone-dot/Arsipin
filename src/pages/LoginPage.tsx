import React, { useState } from 'react';
import { Archive, Eye, EyeOff, LogIn } from 'lucide-react';
import { useArsipin } from '../context/ArsipinContext';

export const LoginPage: React.FC = () => {
  const { state, login } = useArsipin();
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('budi@brendigital.id');
  const [password, setPassword] = useState('arsipin123');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoginError(null);
    setLoginLoading(true);
    const err = await login(email.trim(), password);
    setLoginLoading(false);
    if (err) {
      setLoginError(err);
      return;
    }
    setLoginSuccess(true);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: forgotEmail.trim() }),
    }).catch(() => {});
    setForgotSent(true);
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Brand Mark */}
        <div className="flex flex-col items-center text-center gap-2.5">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-primary-navy text-on-primary-navy">
            <Archive className="w-6 h-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-on-surface tracking-tight">
              {state.settings.appName}
            </h1>
            <p className="text-sm text-text-secondary">
              Sistem Manajemen Arsip Digital Terpadu
            </p>
          </div>
        </div>

        {/* Auth Card: Login */}
        {mode === 'login' ? (
          <main className="bg-surface border border-border rounded-lg p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold text-on-surface">
                Masuk ke Akun Anda
              </h2>
              <p className="text-sm text-text-secondary">
                Masukkan email dan kata sandi resmi instansi untuk mengakses repositori arsip.
              </p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              {loginError && (
                <div className="px-3.5 py-2.5 rounded bg-danger-soft text-danger text-xs font-medium border border-danger/20">
                  {loginError}
                </div>
              )}
              <div className="px-3.5 py-2.5 rounded bg-surface-subtle border border-border flex items-center justify-between gap-2">
                <div className="text-xs text-text-secondary">
                  <span className="font-semibold text-on-surface">Akun Demo:</span> budi@brendigital.id / arsipin123
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('budi@brendigital.id');
                    setPassword('arsipin123');
                  }}
                  className="text-xs font-medium text-primary hover:underline shrink-0"
                >
                  Isi Otomatis
                </button>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-on-surface">Alamat Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@instansi.go.id"
                  className="w-full px-3.5 py-2.5 rounded bg-surface border border-border text-sm text-on-surface placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-on-surface">Kata Sandi</span>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotSent(false);
                      setForgotEmail(email);
                      setMode('forgot');
                    }}
                    className="text-xs font-medium text-primary hover:underline rounded"
                  >
                    Lupa kata sandi?
                  </button>
                </span>
                <span className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded bg-surface border border-border text-sm text-on-surface placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-3 text-text-secondary hover:text-on-surface rounded"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded-sm border-border text-primary focus:ring-primary"
                />
                <span className="text-xs text-text-secondary">
                  Pertahankan sesi masuk selama 7 hari
                </span>
              </label>

              <button
                type="submit"
                disabled={loginSuccess}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium transition-colors disabled:opacity-70"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Masuk ke Dashboard</span>
              </button>
            </form>

            {loginSuccess && (
              <div
                role="status"
                className="p-2.5 rounded bg-success-container text-on-success-container text-xs font-medium"
              >
                Autentikasi berhasil. Mengalihkan ke Dashboard ARSIPIN...
              </div>
            )}

            <div className="pt-4 border-t border-border">
              <p className="text-xs text-text-secondary mb-2">Akses cepat akun demo:</p>
              <div className="flex flex-wrap gap-2">
                {state.users.slice(0, 3).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setEmail(u.email);
                      setPassword('demo12345');
                    }}
                    className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                      email === u.email
                        ? 'bg-primary-container border-primary text-on-primary-container font-medium'
                        : 'bg-background border-border text-on-surface-subtle hover:bg-surface-subtle'
                    }`}
                  >
                    {u.name} · {u.role}
                  </button>
                ))}
              </div>
            </div>
          </main>
        ) : (
          <section className="bg-surface border border-border rounded-lg p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold text-on-surface">
                Atur Ulang Kata Sandi
              </h2>
              <p className="text-sm text-text-secondary">
                Masukkan email terdaftar untuk menerima tautan pemulihan kata sandi.
              </p>
            </div>

            <form onSubmit={handleForgot} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-on-surface">Alamat Email</span>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="nama@instansi.go.id"
                  className="w-full px-3.5 py-2.5 rounded bg-surface border border-border text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium"
              >
                Kirim Tautan Pemulihan
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full px-4 py-2.5 rounded bg-surface border border-border text-on-surface hover:bg-surface-subtle text-sm font-medium"
              >
                Kembali ke Halaman Masuk
              </button>
            </form>

            {forgotSent && (
              <div
                role="status"
                className="p-2.5 rounded bg-primary-container text-on-primary-container text-xs font-medium"
              >
                Tautan pemulihan telah dikirim ke {forgotEmail}.
              </div>
            )}
          </section>
        )}

        <footer className="text-center">
          <p className="text-xs text-text-secondary">
            {state.settings.organizationName} · {state.settings.appName} · Penyimpanan Privat Lokal
          </p>
        </footer>
      </div>
    </div>
  );
};
