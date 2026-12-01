import React, { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { Employee, UserRole } from '../../types';
import { MahadLogo } from '../ui/MahadLogo';

interface LoginViewProps {
  employees: Employee[];
  adminCredentials: { username: string; password: string };
  customLogoUrl?: string | null;
  onLoginSuccess: (role: UserRole, employeeId?: string) => void;
}

export function LoginView({
  employees,
  adminCredentials,
  customLogoUrl,
  onLoginSuccess,
}: LoginViewProps) {
  const [loginMode, setLoginMode] = useState<UserRole>('Admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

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

    // Login Pegawai (matching username or NIY)
    const matchedEmployee = employees.find(
      (emp) =>
        emp.username.toLowerCase() === cleanUsername ||
        emp.niy.toLowerCase() === cleanUsername,
    );

    if (!matchedEmployee || matchedEmployee.password !== cleanPassword) {
      setError('Username / NIY atau password Pegawai tidak sesuai.');
      return;
    }

    onLoginSuccess('Pegawai', matchedEmployee.id);
  };

  const quickFillAdmin = () => {
    setLoginMode('Admin');
    setUsername(adminCredentials.username);
    setPassword(adminCredentials.password);
    setError('');
  };

  const quickFillPegawai = (emp: Employee) => {
    setLoginMode('Pegawai');
    setUsername(emp.username);
    setPassword(emp.password);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {/* Left: Login Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
          <div>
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
                    setError('');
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
                    setError('');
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

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                        : 'Contoh: ahmad.fauzan atau m.rizky'
                    }
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Password
                </label>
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
                      showPassword
                        ? 'Sembunyikan password'
                        : 'Tampilkan password'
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
          </div>

          <p className="mt-8 text-xs text-slate-400">
            Pegawai yang ditunjuk Admin sebagai Penilai otomatis mendapatkan
            akses Penilaian Kinerja setelah login sebagai Pegawai.
          </p>
        </div>

        {/* Right: Quick Demo Account Reference */}
        <div className="lg:col-span-5 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Daftar Akun Uji Coba
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Klik salah satu akun di bawah untuk mengisi username & password
              secara otomatis.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <p className="text-[11px] font-semibold text-slate-500 mb-2">
                  Jalur 1: Administrator
                </p>
                <button
                  type="button"
                  onClick={quickFillAdmin}
                  className="w-full text-left p-3 bg-white border border-slate-200 rounded-lg hover:border-blue-700 transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-900">
                    Admin Lembaga Ma'had
                  </p>
                  <p className="mt-1 text-[11px] font-mono text-slate-600">
                    user: {adminCredentials.username} · pass:{' '}
                    {adminCredentials.password}
                  </p>
                </button>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-slate-500 mb-2">
                  Jalur 2: Pegawai (Pengisi Proker & LPJ)
                </p>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {employees.map((emp) => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => quickFillPegawai(emp)}
                      className="w-full text-left p-3 bg-white border border-slate-200 rounded-lg hover:border-blue-700 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {emp.nama}
                        </p>
                        {emp.isPenilai && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-800 shrink-0">
                            <ShieldCheck className="w-3 h-3" />
                            Penilai
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">{emp.jabatan}</p>
                      <p className="mt-1 text-[11px] font-mono text-slate-600">
                        user: {emp.username} · pass: {emp.password}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
