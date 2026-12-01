import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderLock,
  ImagePlus,
  KeyRound,
  Lock,
  RotateCcw,
  Unlock,
} from 'lucide-react';
import {
  AppSettings,
  SubmissionWindowSchedule,
  SubmissionWindows,
} from '../../types';
import {
  formatDateTimeIndo,
  formatHoursCountdown,
  getWindowRuntimeStatus,
} from '../../utils/calculations';
import { MahadLogo } from '../ui/MahadLogo';

interface PengaturanViewProps {
  submissionWindows: SubmissionWindows;
  appSettings: AppSettings;
  onUpdateSubmissionWindow: (
    key: keyof SubmissionWindows,
    patch: Partial<SubmissionWindowSchedule>,
  ) => void;
  onUpdateAppSettings: (patch: Partial<AppSettings>) => void;
}

export function PengaturanView({
  submissionWindows,
  appSettings,
  onUpdateSubmissionWindow,
  onUpdateAppSettings,
}: PengaturanViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoError, setLogoError] = useState('');
  const [logoSuccess, setLogoSuccess] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [oldAdminPass, setOldAdminPass] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [confirmAdminPass, setConfirmAdminPass] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const handleChangeAdminPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (oldAdminPass !== appSettings.adminPassword) {
      setPassError('Password Admin lama tidak sesuai.');
      return;
    }
    if (newAdminPass.length < 2) {
      setPassError(
        'Password baru minimal terdiri dari 2 karakter (huruf/angka/kombinasi bebas).',
      );
      return;
    }
    if (newAdminPass !== confirmAdminPass) {
      setPassError('Konfirmasi password baru tidak cocok.');
      return;
    }

    onUpdateAppSettings({ adminPassword: newAdminPass });
    setOldAdminPass('');
    setNewAdminPass('');
    setConfirmAdminPass('');
    setPassSuccess(
      'Password login Admin berhasil diperbarui. Gunakan password baru saat login berikutnya.',
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoError('');
    setLogoSuccess('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setLogoError('File harus berupa gambar (PNG, JPG, SVG, atau WEBP).');
      return;
    }

    if (file.size > 1024 * 1024 * 1.5) {
      setLogoError('Ukuran logo maksimal 1.5 MB agar tersimpan optimal.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result) {
        onUpdateAppSettings({ customLogoUrl: result });
        setLogoSuccess('Logo aplikasi berhasil diperbarui.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetLogo = () => {
    onUpdateAppSettings({ customLogoUrl: null });
    setLogoError('');
    setLogoSuccess("Logo dikembalikan ke logo default Ma'had An-Nama'.");
  };

  const windowItems: {
    key: keyof SubmissionWindows;
    title: string;
    description: string;
    schedule: SubmissionWindowSchedule;
  }[] = [
    {
      key: 'kpiRealisasi',
      title: 'Periode Pengisian KPI & Realisasi (Pegawai)',
      description:
        'Tentukan tanggal dan jam pembukaan hingga penutupan bagi pegawai untuk mengisi laporan realisasi KPI.',
      schedule: submissionWindows.kpiRealisasi,
    },
    {
      key: 'penilaian',
      title: 'Periode Penilaian Kinerja (Penilai)',
      description:
        'Tentukan tanggal dan jam pembukaan hingga penutupan bagi pejabat penilai untuk mengisi skor dan finalisasi rapot pegawai.',
      schedule: submissionWindows.penilaian,
    },
    {
      key: 'proker',
      title: 'Periode Pengisian Program Kerja (Proker)',
      description:
        'Tentukan tanggal dan jam mulai hingga batas penutupan pengisian Proker pegawai.',
      schedule: submissionWindows.proker,
    },
    {
      key: 'lpj',
      title: 'Periode Pengisian Laporan Pertanggungjawaban (LPJ)',
      description:
        'Tentukan tanggal dan jam mulai hingga batas penutupan pengisian LPJ pegawai.',
      schedule: submissionWindows.lpj,
    },
    {
      key: 'rab',
      title: 'Periode Pengisian Rencana Anggaran Biaya (RAB)',
      description:
        'Tentukan tanggal dan jam mulai hingga batas penutupan pengisian RAB pegawai.',
      schedule: submissionWindows.rab,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Pengaturan Aplikasi & Jadwal Pengisian
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Atur tanggal dan waktu pembukaan/penutupan pengisian KPI & Realisasi,
          Penilaian Kinerja, Proker, LPJ, RAB serta ubah logo resmi aplikasi.
        </p>
      </div>

      {/* Periode Pengisian Control */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <FolderLock className="w-5 h-5 text-blue-800" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Jadwal Buka / Tutup Periode Pengisian & Penilaian
            </h2>
            <p className="text-xs text-slate-500">
              Jadwal ini tampil otomatis di Dashboard Pegawai beserta hitungan
              jam menuju pembukaan dan penutupan. Notifikasi merah "Silahkan
              diisi" aktif di menu kiri selama periode sedang dibuka.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {windowItems.map((item) => {
            const runtime = getWindowRuntimeStatus(item.schedule, nowMs);
            return (
              <div key={item.key} className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <span
                        className={`text-xs font-semibold ${
                          runtime.state === 'open'
                            ? 'text-red-600'
                            : runtime.state === 'upcoming'
                              ? 'text-blue-800'
                              : 'text-slate-500'
                        }`}
                      >
                        {runtime.badgeLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSubmissionWindow(item.key, { isOpen: true })
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        item.schedule.isOpen
                          ? 'bg-blue-800 text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      Aktifkan Jadwal
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSubmissionWindow(item.key, { isOpen: false })
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        !item.schedule.isOpen
                          ? 'bg-blue-800 text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Tutup Paksa
                    </button>
                  </div>
                </div>

                {/* Date & Time Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tanggal & Waktu Pembukaan
                    </label>
                    <input
                      type="datetime-local"
                      value={item.schedule.startAt}
                      onChange={(e) =>
                        onUpdateSubmissionWindow(item.key, {
                          startAt: e.target.value,
                          isOpen: true,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Dibuka: {formatDateTimeIndo(item.schedule.startAt)}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tanggal & Waktu Penutupan
                    </label>
                    <input
                      type="datetime-local"
                      value={item.schedule.endAt}
                      onChange={(e) =>
                        onUpdateSubmissionWindow(item.key, {
                          endAt: e.target.value,
                          isOpen: true,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Ditutup: {formatDateTimeIndo(item.schedule.endAt)}
                    </p>
                  </div>

                  <div className="md:col-span-2 pt-2 border-t border-slate-200 flex flex-wrap items-center gap-3 text-xs">
                    <CalendarClock className="w-4 h-4 text-blue-800 shrink-0" />
                    {runtime.state === 'upcoming' && (
                      <span className="text-slate-700">
                        Pratinjau hitung mundur pegawai:{' '}
                        <strong className="text-blue-900">
                          Kurang {formatHoursCountdown(runtime.msToOpen)} lagi
                          dibuka
                        </strong>{' '}
                        ·{' '}
                        <strong className="text-slate-900">
                          Kurang {formatHoursCountdown(runtime.msToClose)} lagi
                          ditutup
                        </strong>
                      </span>
                    )}
                    {runtime.state === 'open' && (
                      <span className="text-slate-700">
                        Pratinjau hitung mundur pegawai:{' '}
                        <strong className="text-red-600">
                          Sedang Dibuka · Kurang{' '}
                          {formatHoursCountdown(runtime.msToClose)} lagi ditutup
                        </strong>
                      </span>
                    )}
                    {runtime.state === 'closed' && (
                      <span className="text-slate-500">
                        Saat ini pengisian dalam status{' '}
                        <strong>{runtime.badgeLabel}</strong>. Ubah tanggal
                        atau klik "Aktifkan Jadwal" untuk membuka periode baru.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Logo Customization */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            Ubah Logo Aplikasi
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Logo yang diunggah akan tampil pada menu kiri, halaman login,
            cetakan Rapot Kinerja, dan cetakan RAB Kolektif.
          </p>
        </div>

        {logoError && (
          <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
            {logoError}
          </div>
        )}

        {logoSuccess && (
          <div className="p-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{logoSuccess}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl flex items-center justify-center w-28 h-28 shrink-0">
            <MahadLogo
              className="w-16 h-16"
              customLogoUrl={appSettings.customLogoUrl}
            />
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-slate-900">
                {appSettings.customLogoUrl
                  ? 'Menggunakan Logo Kustom Lembaga'
                  : 'Menggunakan Logo Default Aplikasi'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Format yang didukung: PNG, JPG, SVG, WEBP (Maksimal 1.5 MB).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
              >
                <ImagePlus className="w-4 h-4" />
                Unggah Logo Baru
              </button>

              {appSettings.customLogoUrl && (
                <button
                  type="button"
                  onClick={handleResetLogo}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Kembalikan Logo Default
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Admin Password Change */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <KeyRound className="w-5 h-5 text-blue-800 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Ubah Password Akun Admin
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Username Admin aktif:{' '}
                <span className="font-mono font-semibold text-slate-800">
                  @{appSettings.adminUsername}
                </span>
              </p>
            </div>
          </div>
        </div>

        {passError && (
          <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
            {passError}
          </div>
        )}

        {passSuccess && (
          <div className="p-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{passSuccess}</span>
          </div>
        )}

        <form
          onSubmit={handleChangeAdminPassword}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password Admin Lama <span className="text-rose-600">*</span>
            </label>
            <input
              type={showAdminPass ? 'text' : 'password'}
              required
              value={oldAdminPass}
              onChange={(e) => setOldAdminPass(e.target.value)}
              placeholder="Masukkan password saat ini"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password Baru <span className="text-rose-600">*</span>
            </label>
            <input
              type={showAdminPass ? 'text' : 'password'}
              required
              minLength={2}
              value={newAdminPass}
              onChange={(e) => setNewAdminPass(e.target.value)}
              placeholder="Minimal 2 karakter (huruf/angka bebas)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Konfirmasi Password Baru <span className="text-rose-600">*</span>
            </label>
            <input
              type={showAdminPass ? 'text' : 'password'}
              required
              minLength={2}
              value={confirmAdminPass}
              onChange={(e) => setConfirmAdminPass(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowAdminPass((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              {showAdminPass ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  Sembunyikan karakter password
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  Tampilkan karakter password
                </>
              )}
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Simpan Password Admin Baru
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
