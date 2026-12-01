import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  User,
} from 'lucide-react';
import { Employee, UserRole } from '../../types';
import { MahadLogo } from '../ui/MahadLogo';
import { PWAInstallButton } from '../ui/PWAInstallButton';

interface LoginViewProps {
  employees: Employee[];
  adminCredentials: { username: string; password: string };
  customLogoUrl?: string | null;
  onLoginSuccess: (role: UserRole, employeeId?: string) => void;
  onChangeEmployeePassword: (employeeId: string, newPassword: string) => void;
}

export function LoginView({
  employees,
  adminCredentials,
  customLogoUrl,
  onLoginSuccess,
  onChangeEmployeePassword,
}: LoginViewProps) {
  const [loginMode, setLoginMode] = useState<UserRole>('Admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Pegawai Change Password Mode (Halaman Awal)
  const [changePassMode, setChangePassMode] = useState(false);
  const [cpUsername, setCpUsername] = useState('');
  const [cpOldPassword, setCpOldPassword] = useState('');
  const [cpNewPassword, setCpNewPassword] = useState('');
  const [cpConfirmPassword, setCpConfirmPassword] = useState('');
  const [showCpPassword, setShowCpPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanUsername = username.trim().toLowerCase();
    const cleanPassword = password;

    if (!cleanUsername || !cleanPassword) {
      setError('Masukkan username dan password Anda.');
      return;
    }

    if (loginMode === 'Admin') {
      if (
        cleanUsername === adminCredentials.username.toLowerCase() &&
        cleanPassword === adminCredentials.password
      ) {
        onLoginSuccess('Admin');
        return;
      }
      setError('Username atau password Admin tidak sesuai.');
      return;
    }

    // Login Pegawai (matching username or non-empty NIY)
    const matchedEmployee = employees.find(
      (emp) =>
        emp.username.toLowerCase() === cleanUsername ||
        (emp.niy.trim() !== '' && emp.niy.toLowerCase() === cleanUsername),
    );

    if (!matchedEmployee || matchedEmployee.password !== cleanPassword) {
      setError('Username / NIY atau password Pegawai tidak sesuai.');
      return;
    }

    onLoginSuccess('Pegawai', matchedEmployee.id);
  };

  const handleChangeEmployeePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanIdentifier = cpUsername.trim().toLowerCase();
    if (
      !cleanIdentifier ||
      !cpOldPassword ||
      !cpNewPassword ||
      !cpConfirmPassword
    ) {
      setError('Lengkapi seluruh kolom perubahan password.');
      return;
    }

    const matchedEmployee = employees.find(
      (emp) =>
        emp.username.toLowerCase() === cleanIdentifier ||
        (emp.niy.trim() !== '' && emp.niy.toLowerCase() === cleanIdentifier),
    );

    if (!matchedEmployee || matchedEmployee.password !== cpOldPassword) {
      setError('Username / NIY atau password lama pegawai tidak sesuai.');
      return;
    }

    if (cpNewPassword.length < 2) {
      setError(
        'Password baru minimal 2 karakter (huruf/angka/kombinasi bebas).',
      );
      return;
    }

    if (cpNewPassword !== cpConfirmPassword) {
      setError('Konfirmasi password baru tidak cocok.');
      return;
    }

    if (cpNewPassword === cpOldPassword) {
      setError('Password baru tidak boleh sama dengan password lama.');
      return;
    }

    onChangeEmployeePassword(matchedEmployee.id, cpNewPassword);
    setSuccessMsg(
      `Password untuk ${matchedEmployee.nama} berhasil diperbarui (tersinkron ke Data Pegawai). Silakan login dengan password baru.`,
    );
    setUsername(matchedEmployee.username);
    setPassword('');
    setCpUsername('');
    setCpOldPassword('');
    setCpNewPassword('');
    setCpConfirmPassword('');
    setChangePassMode(false);
  };

  return (
    <div className="min-h-screen bg-sky-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white border border-sky-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <MahadLogo
            className="w-10 h-10 shrink-0"
            customLogoUrl={customLogoUrl}
          />
          <div>
            <p className="text-xs font-semibold text-blue-800">
              Yayasan Pendidikan Islam An-Nama'
            </p>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Aplikasi Kinerja Ma'had An-Nama'
            </h1>
          </div>
        </div>

        <div className="mt-7">
          <p className="text-xs font-medium text-slate-500 mb-2">
            Pilih Jalur Login
          </p>
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setLoginMode('Admin');
                setChangePassMode(false);
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2 px-3 text-sm font-semibold rounded-md transition-colors ${
                loginMode === 'Admin'
                  ? 'bg-white text-blue-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Login Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode('Pegawai');
                setChangePassMode(false);
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2 px-3 text-sm font-semibold rounded-md transition-colors ${
                loginMode === 'Pegawai'
                  ? 'bg-white text-blue-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Login Pegawai
            </button>
          </div>
        </div>

        {loginMode === 'Pegawai' && changePassMode ? (
          <form
            onSubmit={handleChangeEmployeePassword}
            className="mt-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-800" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Ganti Password Pegawai
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setChangePassMode(false);
                  setError('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Kembali Login
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="cp-username"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Username atau NIY Pegawai
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="cp-username"
                  type="text"
                  value={cpUsername}
                  onChange={(e) => setCpUsername(e.target.value)}
                  placeholder="Masukkan username atau NIY pegawai"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="cp-old-pass"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Password Lama
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="cp-old-pass"
                  type={showCpPassword ? 'text' : 'password'}
                  value={cpOldPassword}
                  onChange={(e) => setCpOldPassword(e.target.value)}
                  placeholder="Masukkan password saat ini"
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
                <button
                  type="button"
                  onClick={() => setShowCpPassword((prev) => !prev)}
                  aria-label={
                    showCpPassword
                      ? 'Sembunyikan password'
                      : 'Tampilkan password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showCpPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="cp-new-pass"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Password Baru (Minimal 2 Karakter)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="cp-new-pass"
                  type={showCpPassword ? 'text' : 'password'}
                  value={cpNewPassword}
                  onChange={(e) => setCpNewPassword(e.target.value)}
                  placeholder="Minimal 2 karakter (huruf/angka bebas)"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="cp-confirm-pass"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Konfirmasi Password Baru
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="cp-confirm-pass"
                  type={showCpPassword ? 'text' : 'password'}
                  value={cpConfirmPassword}
                  onChange={(e) => setCpConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              Simpan Password Baru
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
              >
                {error}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-3 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {loginMode === 'Admin'
                  ? 'Username Admin'
                  : 'Username atau NIY Pegawai'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={
                    loginMode === 'Admin'
                      ? 'Masukkan username admin'
                      : 'Masukkan username atau NIY pegawai'
                  }
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                {loginMode === 'Pegawai' && (
                  <button
                    type="button"
                    onClick={() => {
                      setChangePassMode(true);
                      setCpUsername(username);
                      setError('');
                      setSuccessMsg('');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:underline"
                  >
                    <KeyRound className="w-3 h-3" />
                    Ganti Password Pegawai
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Masuk sebagai {loginMode}
            </button>
          </form>
        )}

        <div className="mt-4">
          <PWAInstallButton variant="login" />
        </div>

        <p className="mt-6 text-xs text-slate-400 leading-relaxed">
          Pegawai yang ditunjuk Admin sebagai Penilai otomatis mendapatkan
          akses Penilaian Kinerja setelah login sebagai Pegawai.
        </p>
      </div>
    </div>
  );
}

