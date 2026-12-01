import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileCheck2,
  FolderKanban,
  KeyRound,
  Printer,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Employee,
  EvaluationSummary,
  KpiItem,
  LpjItem,
  NavSection,
  ProkerItem,
  RabItem,
  SubmissionWindows,
  UserRole,
} from '../../types';
import {
  calculateEmployeeKpiMetrics,
  extractAcademicYear,
  formatDateTimeIndo,
  formatHoursCountdown,
  getPredikatKinerja,
  getWindowRuntimeStatus,
} from '../../utils/calculations';
import {
  AdminRabBarChart,
  AdminRapotBarChart,
  YearlyRapotChart,
  YearlyRapotPoint,
} from '../ui/DashboardCharts';
import { Modal } from '../ui/Modal';
import { StatusText } from '../ui/StatusText';
import { WindowStatusBadge } from '../ui/WindowStatusBadge';

interface DashboardViewProps {
  role: UserRole;
  activeEmployee: Employee;
  periode: string;
  availablePeriodes: string[];
  employees: Employee[];
  kpis: KpiItem[];
  summaries: EvaluationSummary[];
  prokers: ProkerItem[];
  lpjs: LpjItem[];
  rabs: RabItem[];
  submissionWindows: SubmissionWindows;
  onNavigate: (section: NavSection, employeeId?: string) => void;
  onUpdateEmployee: (id: string, data: Partial<Omit<Employee, 'id'>>) => void;
}

export function DashboardView({
  role,
  activeEmployee,
  periode,
  availablePeriodes,
  employees,
  kpis,
  summaries,
  prokers,
  lpjs,
  rabs,
  submissionWindows,
  onNavigate,
  onUpdateEmployee,
}: DashboardViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const handleOpenPwModal = () => {
    setOldPass('');
    setNewPass('');
    setConfirmPass('');
    setPwError('');
    setPwSuccess('');
    setShowPw(false);
    setPwModalOpen(true);
  };

  const handleSaveEmployeePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (!oldPass || !newPass || !confirmPass) {
      setPwError('Lengkapi seluruh kolom perubahan password.');
      return;
    }

    if (oldPass !== activeEmployee.password) {
      setPwError('Password lama tidak sesuai.');
      return;
    }

    if (newPass.length < 2) {
      setPwError(
        'Password baru minimal 2 karakter (huruf/angka/kombinasi bebas).',
      );
      return;
    }

    if (newPass !== confirmPass) {
      setPwError('Konfirmasi password baru tidak cocok.');
      return;
    }

    if (newPass === oldPass) {
      setPwError('Password baru tidak boleh sama dengan password lama.');
      return;
    }

    onUpdateEmployee(activeEmployee.id, { password: newPass });
    setOldPass('');
    setNewPass('');
    setConfirmPass('');
    setPwSuccess(
      'Password akun berhasil diubah dan otomatis tersinkron ke Data Pegawai.',
    );
  };

  const periodKpis = kpis.filter((k) => k.periode === periode);
  const periodProkers = prokers.filter((p) => p.periode === periode);
  const periodLpjs = lpjs.filter((l) => l.periode === periode);
  const periodRabs = rabs.filter((r) => r.periode === periode);

  const yearlyRapotData: YearlyRapotPoint[] = useMemo(() => {
    const allYears = Array.from(
      new Set([
        ...availablePeriodes.map((p) => extractAcademicYear(p)),
        ...kpis
          .filter((k) => k.employeeId === activeEmployee.id)
          .map((k) => extractAcademicYear(k.periode)),
      ]),
    ).sort();

    return allYears.map((year) => {
      const yearPeriodNames = Array.from(
        new Set(
          [
            ...availablePeriodes,
            ...kpis.map((k) => k.periode),
          ].filter((p) => extractAcademicYear(p) === year),
        ),
      );
      const periodScores: number[] = [];
      yearPeriodNames.forEach((pName) => {
        const pKpis = kpis.filter(
          (k) => k.employeeId === activeEmployee.id && k.periode === pName,
        );
        const m = calculateEmployeeKpiMetrics(pKpis);
        if (m.scoredCount > 0) {
          periodScores.push(m.totalNilaiAkhir);
        }
      });

      const avg =
        periodScores.length > 0
          ? Number(
              (
                periodScores.reduce((a, b) => a + b, 0) / periodScores.length
              ).toFixed(2),
            )
          : 0;

      return {
        year,
        averageScore: avg,
        hasScore: periodScores.length > 0,
        periodCount: periodScores.length,
      };
    });
  }, [availablePeriodes, kpis, activeEmployee.id]);

  if (role === 'Pegawai') {
    const myKpis = periodKpis.filter((k) => k.employeeId === activeEmployee.id);
    const myProkers = periodProkers.filter(
      (p) => p.employeeId === activeEmployee.id,
    );
    const myLpjs = periodLpjs.filter((l) => l.employeeId === activeEmployee.id);
    const myMetrics = calculateEmployeeKpiMetrics(myKpis);
    const mySummary = summaries.find(
      (s) => s.employeeId === activeEmployee.id && s.periode === periode,
    );
    const realizedCount = myKpis.filter((k) => k.realisasi.trim() !== '').length;

    const assignedTargetIds = activeEmployee.penilaiTargetIds ?? [];
    const subordinates = employees.filter(
      (e) => e.id !== activeEmployee.id && assignedTargetIds.includes(e.id),
    );
    const pendingReviewProkers = periodProkers.filter(
      (p) =>
        p.employeeId !== activeEmployee.id &&
        assignedTargetIds.includes(p.employeeId) &&
        p.status === 'Diajukan',
    );
    const pendingReviewLpjs = periodLpjs.filter(
      (l) =>
        l.employeeId !== activeEmployee.id &&
        assignedTargetIds.includes(l.employeeId) &&
        l.status === 'Diajukan',
    );

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-800">
              {activeEmployee.isPenilai
                ? `Beranda Pegawai & Penilai Kinerja · ${periode}`
                : `Beranda Pegawai · ${periode}`}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 tracking-tight">
              Ahlan wa Sahlan, {activeEmployee.nama}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {activeEmployee.niy ? `NIY ${activeEmployee.niy} · ` : ''}
              {activeEmployee.jabatan} · {activeEmployee.jenisPegawai}
              {activeEmployee.isPenilai && (
                <span className="ml-2 inline-flex items-center gap-1 font-semibold text-blue-800">
                  <ShieldCheck className="w-3.5 h-3.5" /> Penilai Kinerja
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {activeEmployee.isPenilai && (
              <button
                type="button"
                onClick={() => onNavigate('penilaian')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4" />
                Nilai Kinerja Pegawai
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('proker')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Program Kerja
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lpj')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              LPJ Kegiatan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rapot', activeEmployee.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeEmployee.isPenilai
                  ? 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'
                  : 'text-white bg-blue-800 hover:bg-blue-900'
              }`}
            >
              <Printer className="w-4 h-4" />
              Rapot Saya
            </button>
            <button
              type="button"
              onClick={handleOpenPwModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-4 h-4 text-blue-800" />
              Ganti Password
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Nilai Akhir Saya
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {myMetrics.scoredCount > 0
                ? myMetrics.totalNilaiAkhir.toFixed(2)
                : '-'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Predikat:{' '}
              <span className="font-semibold text-blue-800">
                {myMetrics.predikat.label}
                {myMetrics.predikat.arab !== '-'
                  ? ` (${myMetrics.predikat.arab})`
                  : ''}
              </span>
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Kelengkapan KPI & Realisasi
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {realizedCount}/{myKpis.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Total bobot tertugas: {myMetrics.totalBobot}%
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Program Kerja Saya
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {myProkers.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {myProkers.filter((p) => p.status === 'Disetujui').length}{' '}
              disetujui
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">LPJ Saya</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {myLpjs.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {myLpjs.filter((l) => l.status === 'Terverifikasi').length}{' '}
              terverifikasi
            </p>
          </div>
        </div>

        {/* Schedule Countdown + Yearly Rapot Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Jadwal Pembukaan & Penutupan Pengisian */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2.5">
              <CalendarClock className="w-4 h-4 text-blue-800 shrink-0" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Jadwal Periode Pengisian
                </h2>
                <p className="text-xs text-slate-500">
                  Hitung mundur otomatis pembukaan & penutupan oleh Admin
                </p>
              </div>
            </div>
            <div className="divide-y divide-slate-100 flex-1">
              {[
                {
                  key: 'kpiRealisasi',
                  label: 'KPI & Realisasi (Pegawai)',
                  schedule: submissionWindows.kpiRealisasi,
                  targetSection: 'kpi' as NavSection,
                },
                ...(activeEmployee.isPenilai
                  ? [
                      {
                        key: 'penilaian',
                        label: 'Penilaian Kinerja (Penilai)',
                        schedule: submissionWindows.penilaian,
                        targetSection: 'penilaian' as NavSection,
                      },
                    ]
                  : []),
                {
                  key: 'proker',
                  label: 'Program Kerja (Proker)',
                  schedule: submissionWindows.proker,
                  targetSection: 'proker' as NavSection,
                },
                {
                  key: 'lpj',
                  label: 'Laporan Pertanggungjawaban (LPJ)',
                  schedule: submissionWindows.lpj,
                  targetSection: 'lpj' as NavSection,
                },
                {
                  key: 'rab',
                  label: 'Rencana Anggaran Biaya (RAB)',
                  schedule: submissionWindows.rab,
                  targetSection: 'rab' as NavSection,
                },
              ].map((win) => {
                const rt = getWindowRuntimeStatus(win.schedule, nowMs);
                return (
                  <div key={win.key} className="p-4 sm:px-6 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {win.label}
                      </p>
                      <WindowStatusBadge className="shrink-0">
                        {rt.badgeLabel}
                      </WindowStatusBadge>
                    </div>

                    <p className="text-xs text-slate-600">
                      Jadwal:{' '}
                      <span className="font-medium text-slate-800">
                        {formatDateTimeIndo(win.schedule.startAt)}
                      </span>{' '}
                      s/d{' '}
                      <span className="font-medium text-slate-800">
                        {formatDateTimeIndo(win.schedule.endAt)}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      {rt.state === 'upcoming' && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <WindowStatusBadge>
                            Kurang {formatHoursCountdown(rt.msToOpen)} lagi
                            dibuka
                          </WindowStatusBadge>
                          <WindowStatusBadge>
                            Kurang {formatHoursCountdown(rt.msToClose)} lagi
                            ditutup
                          </WindowStatusBadge>
                        </div>
                      )}
                      {rt.state === 'open' && (
                        <WindowStatusBadge>
                          Kurang {formatHoursCountdown(rt.msToClose)} lagi
                          ditutup
                        </WindowStatusBadge>
                      )}
                      {rt.state === 'closed' && (
                        <WindowStatusBadge>
                          Pengisian Ditutup
                        </WindowStatusBadge>
                      )}

                      {rt.isOpenNow && (
                        <button
                          type="button"
                          onClick={() => onNavigate(win.targetSection)}
                          className="text-xs font-semibold text-blue-800 hover:underline whitespace-nowrap"
                        >
                          Isi Sekarang →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grafik Rekap Nilai Rapot Tiap Tahun */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Grafik Rekap Nilai Rapot Tiap Tahun
                </h2>
                <p className="text-xs text-slate-500">
                  Perkembangan rata-rata nilai kinerja {activeEmployee.nama} per
                  tahun ajaran
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('rapot', activeEmployee.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap"
              >
                Lihat Rapot <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <YearlyRapotChart data={yearlyRapotData} />
          </div>
        </div>

        {/* If this Pegawai is designated as Penilai, show their evaluation queue */}
        {activeEmployee.isPenilai && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Tugas Penilaian Kinerja Pegawai (Amanah Penilai)
                </h2>
                <p className="text-xs text-slate-500">
                  {pendingReviewProkers.length} Proker dan{' '}
                  {pendingReviewLpjs.length} LPJ pegawai menunggu review Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('penilaian')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap"
              >
                Buka Meja Penilaian <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Pegawai yang Dinilai</th>
                    <th className="py-3 px-4 text-right">Progres Skor KPI</th>
                    <th className="py-3 px-4 text-right">Nilai Akhir</th>
                    <th className="py-3 px-4">Status Rapot</th>
                    <th className="py-3 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {subordinates.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-6 px-6 text-center text-xs text-slate-500"
                      >
                        Belum ada pegawai yang ditugaskan kepada Anda untuk
                        dinilai. Hubungi Admin untuk memilih daftar pegawai pada
                        menu Data Pegawai.
                      </td>
                    </tr>
                  ) : (
                    subordinates.map((emp) => {
                      const empKpis = periodKpis.filter(
                        (k) => k.employeeId === emp.id,
                      );
                      const metrics = calculateEmployeeKpiMetrics(empKpis);
                      const summary = summaries.find(
                        (s) =>
                          s.employeeId === emp.id && s.periode === periode,
                      );
                      return (
                        <tr key={emp.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-6">
                            <p className="font-medium text-slate-900">
                              {emp.nama}
                            </p>
                            <p className="text-xs text-slate-500">
                              {emp.niy ? (
                                <>
                                  <span className="font-mono">{emp.niy}</span> ·{' '}
                                </>
                              ) : null}
                              {emp.jabatan}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-xs text-slate-600">
                            {metrics.scoredCount}/{metrics.totalCount} KPI
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums">
                            {metrics.scoredCount > 0
                              ? metrics.totalNilaiAkhir.toFixed(2)
                              : '-'}
                          </td>
                          <td className="py-3 px-4">
                            <StatusText
                              status={summary?.statusFinal ?? 'Draft'}
                            />
                          </td>
                          <td className="py-3 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => onNavigate('penilaian', emp.id)}
                              className="text-xs font-medium text-blue-800 hover:underline whitespace-nowrap"
                            >
                              Nilai Sekarang
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Daftar KPI & Tugas Saya
                </h2>
                <p className="text-xs text-slate-500">
                  Ringkasan indikator kinerja pada {periode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('kpi')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap"
              >
                Update Realisasi <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {myKpis.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada KPI yang ditugaskan untuk periode ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myKpis.map((item) => (
                  <div
                    key={item.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">
                        {item.kpi}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.jenis} · Target: {item.target} · Bobot:{' '}
                        <span className="tabular-nums font-medium text-slate-700">
                          {item.bobot}%
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Skor</p>
                        <p className="text-sm font-semibold text-slate-900 tabular-nums">
                          {item.skor !== null ? item.skor : '-'}
                        </p>
                      </div>
                      <StatusText status={item.statusPenilaian} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Catatan Penilai & Status Rapot
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Status verifikasi rapot periode {periode}
              </p>
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Status Rapot</span>
                  <StatusText status={mySummary?.statusFinal ?? 'Draft'} />
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">
                    Rekomendasi / Catatan Penilai
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {mySummary?.rekomendasi ||
                      'Belum ada catatan finalisasi dari penilai pada periode ini.'}
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('proker')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
              >
                <FolderKanban className="w-3.5 h-3.5 shrink-0" />
                Proker Saya
              </button>
              <button
                type="button"
                onClick={() => onNavigate('lpj')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
              >
                <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                LPJ Saya
              </button>
            </div>
          </div>
        </div>

        <Modal
          isOpen={pwModalOpen}
          onClose={() => setPwModalOpen(false)}
          title="Ganti Password Akun Pegawai"
          subtitle={`Username: @${activeEmployee.username}${
            activeEmployee.niy ? ` · NIY: ${activeEmployee.niy}` : ''
          }`}
          size="md"
        >
          <form onSubmit={handleSaveEmployeePassword} className="space-y-4">
            {pwError && (
              <div
                role="alert"
                className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
              >
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div
                role="status"
                className="p-3 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{pwSuccess}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="dash-old-pass"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Password Lama
              </label>
              <div className="relative">
                <input
                  id="dash-old-pass"
                  type={showPw ? 'text' : 'password'}
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  placeholder="Masukkan password saat ini"
                  className="w-full px-3.5 py-2 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((prev) => !prev)}
                  aria-label={
                    showPw ? 'Sembunyikan password' : 'Tampilkan password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPw ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="dash-new-pass"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Password Baru (Minimal 2 Karakter)
              </label>
              <input
                id="dash-new-pass"
                type={showPw ? 'text' : 'password'}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Minimal 2 karakter (huruf/angka bebas)"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="dash-confirm-pass"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Konfirmasi Password Baru
              </label>
              <input
                id="dash-confirm-pass"
                type={showPw ? 'text' : 'password'}
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Ulangi password baru"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
              >
                <KeyRound className="w-4 h-4" />
                Simpan Password
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // Admin Dashboard
  const employeeStats = employees.map((emp) => {
    const empKpis = periodKpis.filter((k) => k.employeeId === emp.id);
    const metrics = calculateEmployeeKpiMetrics(empKpis);
    const summary = summaries.find(
      (s) => s.employeeId === emp.id && s.periode === periode,
    );
    return { emp, metrics, summary };
  });

  const evaluatedEmployees = employeeStats.filter(
    (s) => s.metrics.scoredCount > 0,
  );
  const avgInstitutionScore =
    evaluatedEmployees.length > 0
      ? Number(
          (
            evaluatedEmployees.reduce(
              (acc, cur) => acc + cur.metrics.totalNilaiAkhir,
              0,
            ) / evaluatedEmployees.length
          ).toFixed(2),
        )
      : 0;

  const pendingProkers = periodProkers.filter((p) => p.status === 'Diajukan');
  const pendingLpjs = periodLpjs.filter((l) => l.status === 'Diajukan');
  const penilaiList = employees.filter((e) => e.isPenilai);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-800">
            Ringkasan Kinerja Kelembagaan · {periode}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 tracking-tight">
            Panel Kendali Admin Ma'had An-Nama'
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola data pegawai, tunjuk pegawai sebagai Penilai, tugaskan bobot
            KPI, serta pantau Proker, LPJ, dan Rapot Kinerja.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('pegawai')}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Kelola Pegawai & Penilai
          </button>
          <button
            type="button"
            onClick={() => onNavigate('kpi')}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
          >
            Tugaskan KPI
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Pegawai Aktif</span>
            <Users className="w-4 h-4 text-blue-800" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {employees.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {penilaiList.length} Pegawai ditunjuk sebagai Penilai
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Rata-Rata Kinerja Ma'had</span>
            <ClipboardCheck
              className="w-4 h-4 text-blue-800"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {evaluatedEmployees.length > 0
              ? avgInstitutionScore.toFixed(2)
              : '-'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Predikat:{' '}
            <span className="font-semibold text-blue-800">
              {
                getPredikatKinerja(
                  avgInstitutionScore,
                  evaluatedEmployees.length > 0,
                ).label
              }
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Proker Diajukan Pegawai</span>
            <FolderKanban
              className="w-4 h-4 text-amber-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {pendingProkers.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Dari total {periodProkers.length} program kerja periode ini
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">LPJ Diajukan Pegawai</span>
            <FileCheck2
              className="w-4 h-4 text-amber-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {pendingLpjs.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Dari total {periodLpjs.length} LPJ yang masuk
          </p>
        </div>
      </div>

      {/* Admin Charts: Nilai Rapot Setiap Pegawai & Total RAB Tiap Pegawai */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Grafik Nilai Rapot Setiap Pegawai
              </h2>
              <p className="text-xs text-slate-500">
                Perbandingan capaian nilai akhir rapot pegawai · {periode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rapot')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap"
            >
              Semua Rapot <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <AdminRapotBarChart
            data={employeeStats.map(({ emp, metrics }) => ({
              employeeId: emp.id,
              nama: emp.nama,
              jabatan: emp.jabatan,
              score: metrics.totalNilaiAkhir,
              hasScore: metrics.scoredCount > 0,
            }))}
            onSelectEmployee={(empId) => onNavigate('rapot', empId)}
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Grafik Total RAB Tiap Pegawai
              </h2>
              <p className="text-xs text-slate-500">
                Rekapitulasi pengajuan anggaran biaya per pegawai · {periode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rab')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap"
            >
              Kelola RAB <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <AdminRabBarChart
            data={employees.map((emp) => {
              const empRabs = periodRabs.filter((r) => r.employeeId === emp.id);
              const calcTotal = (list: RabItem[]) =>
                list.reduce(
                  (sum, r) =>
                    sum +
                    r.rincianItems.reduce(
                      (s, line) =>
                        s + Number(line.volume || 0) * Number(line.hargaSatuan || 0),
                      0,
                    ),
                  0,
                );
              const approvedAmount = calcTotal(
                empRabs.filter((r) => r.status === 'Disetujui'),
              );
              const pendingAmount = calcTotal(
                empRabs.filter(
                  (r) => r.status === 'Diajukan' || r.status === 'Draft',
                ),
              );
              return {
                employeeId: emp.id,
                nama: emp.nama,
                jabatan: emp.jabatan,
                approvedAmount,
                pendingAmount,
                totalAmount: approvedAmount + pendingAmount,
              };
            })}
            onSelectEmployee={() => onNavigate('rab')}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Rekapitulasi Capaian Kinerja Pegawai
              </h2>
              <p className="text-xs text-slate-500">
                Status bobot KPI, skor akhir tertimbang, dan rapot periode{' '}
                {periode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rapot')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:text-blue-900 whitespace-nowrap"
            >
              Buka Rapot <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Pegawai / Jabatan</th>
                  <th className="py-3 px-4 text-right">Bobot KPI</th>
                  <th className="py-3 px-4 text-right">Nilai Akhir</th>
                  <th className="py-3 px-4">Predikat</th>
                  <th className="py-3 px-4">Status Rapot</th>
                  <th className="py-3 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {employeeStats.map(({ emp, metrics, summary }) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900">
                        {emp.nama}
                        {emp.isPenilai && (
                          <span className="ml-1.5 text-[11px] font-semibold text-blue-800">
                            (Penilai)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {emp.niy ? (
                          <>
                            <span className="font-mono">{emp.niy}</span> ·{' '}
                          </>
                        ) : null}
                        {emp.jabatan}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      <span
                        className={`font-medium ${
                          metrics.totalBobot === 100
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {metrics.totalBobot}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                      {metrics.scoredCount > 0
                        ? metrics.totalNilaiAkhir.toFixed(2)
                        : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="font-medium text-slate-700">
                        {metrics.predikat.label}
                      </span>
                      {metrics.predikat.arab !== '-' && (
                        <span className="text-slate-400">
                          {' '}
                          ({metrics.predikat.arab})
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={summary?.statusFinal ?? 'Draft'} />
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate('rapot', emp.id)}
                        className="text-xs font-medium text-blue-800 hover:text-blue-950 whitespace-nowrap"
                      >
                        Lihat Rapot
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Monitoring Penilai & Pengajuan
            </h2>
            <p className="text-xs text-slate-500">
              Pejabat penilai aktif serta Proker & LPJ masuk dari pegawai
            </p>
          </div>
          <div className="p-6 space-y-5 flex-1">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
                <span>Pegawai Ditunjuk sebagai Penilai</span>
                <button
                  type="button"
                  onClick={() => onNavigate('pegawai')}
                  className="text-blue-800 hover:underline"
                >
                  Atur
                </button>
              </div>
              {penilaiList.length === 0 ? (
                <p className="text-xs text-amber-700">
                  Belum ada pegawai yang ditunjuk sebagai Penilai. Atur di menu
                  Data Pegawai.
                </p>
              ) : (
                <ul className="space-y-2">
                  {penilaiList.map((p) => {
                    const targetCount = (p.penilaiTargetIds ?? []).filter(
                      (id) =>
                        id !== p.id && employees.some((emp) => emp.id === id),
                    ).length;
                    return (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2 text-xs text-slate-800"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-800 shrink-0" />
                          <span className="font-medium truncate">{p.nama}</span>
                        </span>
                        <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                          Menilai {targetCount} pegawai
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
                <span>Proker & LPJ Diajukan Pegawai</span>
                <span className="tabular-nums">
                  {pendingProkers.length + pendingLpjs.length} item
                </span>
              </div>
              {pendingProkers.length + pendingLpjs.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Semua pengajuan periode ini telah ditinjau.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {pendingProkers.map((p) => {
                    const owner = employees.find((e) => e.id === p.employeeId);
                    return (
                      <li
                        key={p.id}
                        className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            Proker: {p.namaProgram}
                          </p>
                          <p className="text-xs text-slate-500">
                            {owner?.nama} · {p.waktuPelaksanaan}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('proker')}
                          className="text-xs font-medium text-blue-800 hover:underline shrink-0"
                        >
                          Pantau
                        </button>
                      </li>
                    );
                  })}
                  {pendingLpjs.map((l) => {
                    const owner = employees.find((e) => e.id === l.employeeId);
                    return (
                      <li
                        key={l.id}
                        className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            LPJ: {l.namaKegiatan}
                          </p>
                          <p className="text-xs text-slate-500">
                            {owner?.nama} · {l.realisasiTarget}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('lpj')}
                          className="text-xs font-medium text-blue-800 hover:underline shrink-0"
                        >
                          Pantau
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
