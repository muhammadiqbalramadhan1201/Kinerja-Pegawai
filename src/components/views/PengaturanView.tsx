import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderLock,
  ImagePlus,
  KeyRound,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  AppSettings,
  PeriodeInterval,
  SubmissionWindowSchedule,
  SubmissionWindows,
} from '../../types';
import {
  formatDateTimeIndo,
  formatHoursCountdown,
  getPeriodesBySettings,
  getWindowRuntimeStatus,
} from '../../utils/calculations';
import { MahadLogo } from '../ui/MahadLogo';
import { WindowStatusBadge } from '../ui/WindowStatusBadge';

interface PengaturanViewProps {
  submissionWindows: SubmissionWindows;
  appSettings: AppSettings;
  onUpdateSubmissionWindow: (
    key: keyof SubmissionWindows,
    patch: Partial<SubmissionWindowSchedule>,
  ) => void;
  onUpdateAppSettings: (patch: Partial<AppSettings>) => void;
  onSelectPeriode: (periode: string) => void;
}

export function PengaturanView({
  submissionWindows,
  appSettings,
  onUpdateSubmissionWindow,
  onUpdateAppSettings,
  onSelectPeriode,
}: PengaturanViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoError, setLogoError] = useState('');
  const [logoSuccess, setLogoSuccess] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [newCustomPeriode, setNewCustomPeriode] = useState('');
  const [periodeNotice, setPeriodeNotice] = useState('');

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
    setLogoSuccess('Logo dikembalikan ke logo default KinerjaMAN.');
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

  const availablePeriodes = getPeriodesBySettings(appSettings);
  const currentCustoms =
    appSettings.periodeInterval === '3bulan'
      ? (appSettings.customPeriodes3Bulan ?? [])
      : (appSettings.customPeriodes6Bulan ?? []);

  const handleChangeInterval = (interval: PeriodeInterval) => {
    const nextList = getPeriodesBySettings({
      ...appSettings,
      periodeInterval: interval,
    });
    const nextActive = nextList.includes(appSettings.activePeriode)
      ? appSettings.activePeriode
      : nextList[0];
    onUpdateAppSettings({
      periodeInterval: interval,
      activePeriode: nextActive,
    });
    onSelectPeriode(nextActive);
    setPeriodeNotice(
      interval === '3bulan'
        ? 'Siklus periode penilaian diubah menjadi setiap 3 bulan (Triwulan).'
        : 'Siklus periode penilaian diubah menjadi setiap 6 bulan (Semester).',
    );
  };

  const handleAddCustomPeriode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCustomPeriode.trim();
    if (!clean) return;
    if (availablePeriodes.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      setPeriodeNotice('Nama periode tersebut sudah tersedia dalam daftar.');
      return;
    }
    if (appSettings.periodeInterval === '3bulan') {
      onUpdateAppSettings({
        customPeriodes3Bulan: [clean, ...currentCustoms],
        activePeriode: clean,
      });
    } else {
      onUpdateAppSettings({
        customPeriodes6Bulan: [clean, ...currentCustoms],
        activePeriode: clean,
      });
    }
    onSelectPeriode(clean);
    setNewCustomPeriode('');
    setPeriodeNotice(`Periode "${clean}" berhasil ditambahkan dan diaktifkan.`);
  };

  const handleDeleteCustomPeriode = (targetName: string) => {
    const filtered = currentCustoms.filter((c) => c !== targetName);
    const updatedSettings: Partial<AppSettings> =
      appSettings.periodeInterval === '3bulan'
        ? { customPeriodes3Bulan: filtered }
        : { customPeriodes6Bulan: filtered };
    const nextList = getPeriodesBySettings({
      ...appSettings,
      ...updatedSettings,
    });
    const nextActive =
      appSettings.activePeriode === targetName
        ? nextList[0]
        : appSettings.activePeriode;
    onUpdateAppSettings({
      ...updatedSettings,
      activePeriode: nextActive,
    });
    if (appSettings.activePeriode === targetName) {
      onSelectPeriode(nextActive);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Pengaturan Aplikasi & Jadwal Pengisian
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Atur siklus periode kinerja (3 bulan / 6 bulan), tanggal dan waktu
          pembukaan/penutupan pengisian, serta ubah logo resmi aplikasi.
        </p>
      </div>

      {/* Siklus Periode Penilaian (3 Bulan / 6 Bulan) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100 flex items-start gap-2.5">
          <CalendarRange className="w-5 h-5 text-blue-800 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Siklus Periode Penilaian Kinerja (3 Bulan / 6 Bulan)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pilih rentang periode evaluasi kinerja pegawai yang berlaku di
              menu dropdown Periode Penilaian seluruh pengguna.
            </p>
          </div>
        </div>

        {periodeNotice && (
          <div className="p-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{periodeNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handleChangeInterval('3bulan')}
            className={`text-left p-4 rounded-xl border-2 transition-colors ${
              appSettings.periodeInterval === '3bulan'
                ? 'border-blue-800 bg-sky-50/70'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">
                Setiap 3 Bulan (Triwulan)
              </p>
              {appSettings.periodeInterval === '3bulan' && (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-800 text-white rounded-md">
                  Aktif
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Evaluasi dilakukan 4 kali dalam setahun (Triwulan I, II, III, dan
              IV).
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleChangeInterval('6bulan')}
            className={`text-left p-4 rounded-xl border-2 transition-colors ${
              appSettings.periodeInterval === '6bulan'
                ? 'border-blue-800 bg-sky-50/70'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">
                Setiap 6 Bulan (Semester)
              </p>
              {appSettings.periodeInterval === '6bulan' && (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-800 text-white rounded-md">
                  Aktif
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Evaluasi dilakukan 2 kali dalam setahun ajaran (Semester Ganjil &
              Genap).
            </p>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          <div>
            <label
              htmlFor="active-periode-default"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Periode Aktif Utama
            </label>
            <select
              id="active-periode-default"
              value={
                availablePeriodes.includes(appSettings.activePeriode)
                  ? appSettings.activePeriode
                  : availablePeriodes[0]
              }
              onChange={(e) => {
                onUpdateAppSettings({ activePeriode: e.target.value });
                onSelectPeriode(e.target.value);
                setPeriodeNotice(
                  `Periode aktif utama diatur ke "${e.target.value}".`,
                );
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            >
              {availablePeriodes.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleAddCustomPeriode} className="flex items-end gap-2">
            <div className="flex-1">
              <label
                htmlFor="new-custom-periode"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Tambah Nama Periode Baru (Opsional)
              </label>
              <input
                id="new-custom-periode"
                type="text"
                value={newCustomPeriode}
                onChange={(e) => setNewCustomPeriode(e.target.value)}
                placeholder={
                  appSettings.periodeInterval === '3bulan'
                    ? 'Contoh: Triwulan I 2027 (Jan–Mar 2027)'
                    : 'Contoh: Semester Genap 2026/2027'
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          </form>
        </div>

        {currentCustoms.length > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">
              Periode Tambahan ({appSettings.periodeInterval === '3bulan' ? '3 Bulan' : '6 Bulan'}):
            </p>
            <div className="flex flex-wrap gap-2">
              {currentCustoms.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg"
                >
                  {name}
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomPeriode(name)}
                    title={`Hapus periode ${name}`}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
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
                      <WindowStatusBadge>
                        {runtime.badgeLabel}
                      </WindowStatusBadge>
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

                  <div className="md:col-span-2 pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
                    <CalendarClock className="w-4 h-4 text-blue-800 shrink-0" />
                    {runtime.state === 'upcoming' && (
                      <div className="flex flex-wrap items-center gap-1.5 text-slate-700">
                        <span>Pratinjau hitung mundur pegawai:</span>
                        <WindowStatusBadge>
                          Kurang {formatHoursCountdown(runtime.msToOpen)} lagi
                          dibuka
                        </WindowStatusBadge>
                        <WindowStatusBadge>
                          Kurang {formatHoursCountdown(runtime.msToClose)} lagi
                          ditutup
                        </WindowStatusBadge>
                      </div>
                    )}
                    {runtime.state === 'open' && (
                      <div className="flex flex-wrap items-center gap-1.5 text-slate-700">
                        <span>Pratinjau hitung mundur pegawai:</span>
                        <WindowStatusBadge>
                          Sedang Dibuka · Kurang{' '}
                          {formatHoursCountdown(runtime.msToClose)} lagi ditutup
                        </WindowStatusBadge>
                      </div>
                    )}
                    {runtime.state === 'closed' && (
                      <div className="flex flex-wrap items-center gap-1.5 text-slate-600">
                        <span>Saat ini pengisian dalam status</span>
                        <WindowStatusBadge>
                          {runtime.badgeLabel}
                        </WindowStatusBadge>
                        <span>
                          Ubah tanggal atau klik "Aktifkan Jadwal" untuk membuka
                          periode baru.
                        </span>
                      </div>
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
