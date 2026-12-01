import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  Anchor,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  UserPlus,
} from 'lucide-react';
import { auth, FIREBASE_PROJECT_ID } from '../firebase';

const DEMO_USERNAME = 'admin';
const DEMO_EMAIL = 'admin@tomcrewing.id';
const DEMO_PASS = 'TomCrewing2026!';

export const LoginView: React.FC = () => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASS);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConsoleGuide, setShowConsoleGuide] = useState(false);

  const performLogin = async (rawIdentifier: string, rawPassword: string) => {
    setErrorMsg(null);
    setShowConsoleGuide(false);

    const rawId = rawIdentifier.trim();
    const resolvedEmail = rawId.toLowerCase() === DEMO_USERNAME ? DEMO_EMAIL : rawId;

    if (!resolvedEmail || !resolvedEmail.includes('@')) {
      setErrorMsg('Masukkan username "admin" atau alamat email yang valid.');
      return;
    }
    if (rawPassword.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    setLoading(true);
    try {
      if (authMode === 'register') {
        const cleanName = fullName.trim() || 'Admin TOM CREWING';
        const cred = await createUserWithEmailAndPassword(auth, resolvedEmail, rawPassword);
        await updateProfile(cred.user, { displayName: cleanName });
      } else {
        try {
          await signInWithEmailAndPassword(auth, resolvedEmail, rawPassword);
        } catch (signInErr) {
          const code = (signInErr as { code?: string })?.code || '';
          if (
            (code === 'auth/user-not-found' || code === 'auth/invalid-credential') &&
            resolvedEmail === DEMO_EMAIL &&
            rawPassword === DEMO_PASS
          ) {
            const cred = await createUserWithEmailAndPassword(auth, resolvedEmail, rawPassword);
            await updateProfile(cred.user, { displayName: 'Admin Demo TOM CREWING' });
          } else {
            throw signInErr;
          }
        }
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setShowConsoleGuide(true);
        setErrorMsg(
          `Provider Email/Password belum diaktifkan di Firebase Console untuk proyek "${FIREBASE_PROJECT_ID}".`
        );
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('Email sudah terdaftar. Silakan masuk melalui tab Masuk Admin.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setErrorMsg('Username/email atau kata sandi admin tidak sesuai.');
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg('Terlalu banyak percobaan login. Tunggu beberapa saat sebelum mencoba lagi.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses autentikasi.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(identifier, password);
  };

  const handleOneClickDemoLogin = async () => {
    setAuthMode('login');
    setIdentifier(DEMO_EMAIL);
    setPassword(DEMO_PASS);
    await performLogin(DEMO_EMAIL, DEMO_PASS);
  };

  return (
    <div className="min-h-screen bg-slate-50 grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left Maritime Visual Panel */}
      <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-screen bg-slate-900 overflow-hidden">
        <img
          src="/src/assets/images/tom_crewing_harbor_hero_1796090665943.jpg"
          alt="Terminal Pelabuhan Kapal Muatan dan Penumpang TOM CREWING"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/30" />

        <div className="relative z-10 h-full flex flex-col justify-between p-8 lg:p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sky-600 flex items-center justify-center">
              <Anchor className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap">
              TOM CREWING
            </span>
          </div>

          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-wide text-sky-300 mb-3">
              Sistem Operasional Pelayaran &amp; Manifest Terpadu
            </p>
            <h1 className="font-display text-3xl lg:text-4xl font-bold leading-tight text-white mb-4 [text-wrap:balance]">
              Kontrol Muatan Kapal, Penumpang, dan Awak Secara Real-Time
            </h1>
            <p className="text-sm lg:text-base text-slate-200 leading-relaxed mb-8">
              Seluruh data master kapal, jadwal pelayaran, manifest muatan kargo, hingga daftar
              penumpang tersinkronisasi langsung ke cloud database Firebase di semua perangkat.
            </p>

            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/15">
              <div>
                <p className="text-xs text-slate-300 mb-1">Database Cloud</p>
                <p className="text-sm font-semibold text-white">Firebase Firestore</p>
              </div>
              <div>
                <p className="text-xs text-slate-300 mb-1">Sinkronisasi</p>
                <p className="text-sm font-semibold text-white">Real-Time Multi-Perangkat</p>
              </div>
              <div>
                <p className="text-xs text-slate-300 mb-1">Cakupan Modul</p>
                <p className="text-sm font-semibold text-white">Master · Transaksi · Laporan</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Admin Login Form Panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-white">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">
              Login Admin TOM CREWING
            </h2>
            <p className="text-sm text-slate-600">
              Masuk menggunakan akun demo atau kredensial admin untuk mengakses database real-time.
            </p>
          </div>

          {/* Auth Mode Switch */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setIdentifier(DEMO_EMAIL);
                setPassword(DEMO_PASS);
                setErrorMsg(null);
                setShowConsoleGuide(false);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                authMode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setIdentifier('');
                setPassword('');
                setErrorMsg(null);
                setShowConsoleGuide(false);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                authMode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Admin Baru
            </button>
          </div>

          {errorMsg && (
            <div className="border border-red-200 bg-red-50 rounded-xl p-4 mb-5 text-xs text-red-800 leading-relaxed">
              <p className="font-semibold mb-1">{errorMsg}</p>
              {showConsoleGuide && (
                <ol className="list-decimal list-inside space-y-1 text-red-700 mt-2">
                  <li>
                    Buka{' '}
                    <a
                      href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold text-red-900 hover:text-red-950"
                    >
                      Firebase Console &rarr; Authentication &rarr; Sign-in method
                    </a>
                    .
                  </li>
                  <li>
                    Klik <strong>Add new provider</strong> &rarr; pilih{' '}
                    <strong>Email/Password</strong>, aktifkan <strong>Enable</strong>, lalu klik{' '}
                    <strong>Save</strong>.
                  </li>
                </ol>
              )}
            </div>
          )}

          {/* Demo Account Card with 1-Click Login */}
          {authMode === 'login' && (
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-4 mb-6">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-sky-700" />
                  Akun Demo Siap Pakai
                </span>
                <button
                  type="button"
                  onClick={handleOneClickDemoLogin}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {loading ? 'Memproses...' : 'Masuk Akun Demo'}
                </button>
              </div>
              <div className="text-xs text-slate-600 space-y-1 font-mono">
                <div>Username: {DEMO_USERNAME} · Email: {DEMO_EMAIL}</div>
                <div>Password: {DEMO_PASS}</div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {authMode === 'register' && (
              <div>
                <label
                  htmlFor="register-fullname"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Nama Lengkap Admin
                </label>
                <div className="relative">
                  <UserPlus className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {authMode === 'login' ? 'Username atau Email Admin' : 'Email Admin'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={authMode === 'login' ? 'admin atau admin@tomcrewing.id' : 'nama@perusahaan.co.id'}
                  autoComplete="username"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {loading
                ? 'Memproses...'
                : authMode === 'login'
                ? 'Masuk Admin'
                : 'Buat Akun & Masuk'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
