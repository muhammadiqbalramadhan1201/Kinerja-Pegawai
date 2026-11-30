import {
  ArrowRight,
  ClipboardCheck,
  FileCheck2,
  FolderKanban,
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
  UserRole,
} from '../../types';
import {
  calculateEmployeeKpiMetrics,
  formatRupiah,
  getPredikatKinerja,
} from '../../utils/calculations';
import { StatusText } from '../ui/StatusText';

interface DashboardViewProps {
  role: UserRole;
  activeEmployee: Employee;
  periode: string;
  employees: Employee[];
  kpis: KpiItem[];
  summaries: EvaluationSummary[];
  prokers: ProkerItem[];
  lpjs: LpjItem[];
  onNavigate: (section: NavSection, employeeId?: string) => void;
}

export function DashboardView({
  role,
  activeEmployee,
  periode,
  employees,
  kpis,
  summaries,
  prokers,
  lpjs,
  onNavigate,
}: DashboardViewProps) {
  const periodKpis = kpis.filter((k) => k.periode === periode);
  const periodProkers = prokers.filter((p) => p.periode === periode);
  const periodLpjs = lpjs.filter((l) => l.periode === periode);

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

    const subordinates = employees.filter((e) => e.id !== activeEmployee.id);
    const pendingReviewProkers = periodProkers.filter(
      (p) => p.employeeId !== activeEmployee.id && p.status === 'Diajukan',
    );
    const pendingReviewLpjs = periodLpjs.filter(
      (l) => l.employeeId !== activeEmployee.id && l.status === 'Diajukan',
    );

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-700">
              {activeEmployee.isPenilai
                ? `Beranda Pegawai & Penilai Kinerja · ${periode}`
                : `Beranda Pegawai · ${periode}`}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 tracking-tight">
              Ahlan wa Sahlan, {activeEmployee.nama}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              NIY {activeEmployee.niy} · {activeEmployee.jabatan} ·{' '}
              {activeEmployee.jenisPegawai}
              {activeEmployee.isPenilai && (
                <span className="ml-2 inline-flex items-center gap-1 font-semibold text-teal-700">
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
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4" />
                Nilai Kinerja Pegawai
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('proker_lpj')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Isi Proker & LPJ
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rapot', activeEmployee.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeEmployee.isPenilai
                  ? 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'
                  : 'text-white bg-teal-700 hover:bg-teal-800'
              }`}
            >
              <Printer className="w-4 h-4" />
              Rapot Saya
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
              <span className="font-semibold text-teal-700">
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
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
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
                  {subordinates.map((emp) => {
                    const empKpis = periodKpis.filter(
                      (k) => k.employeeId === emp.id,
                    );
                    const metrics = calculateEmployeeKpiMetrics(empKpis);
                    const summary = summaries.find(
                      (s) => s.employeeId === emp.id && s.periode === periode,
                    );
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6">
                          <p className="font-medium text-slate-900">
                            {emp.nama}
                          </p>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono">{emp.niy}</span> ·{' '}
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
                            className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
                          >
                            Nilai Sekarang
                          </button>
                        </td>
                      </tr>
                    );
                  })}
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
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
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
            <button
              type="button"
              onClick={() => onNavigate('proker_lpj')}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100/70 transition-colors"
            >
              <FolderKanban className="w-4 h-4" />
              Isi / Kelola Proker & LPJ Saya
            </button>
          </div>
        </div>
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
          <p className="text-xs font-medium text-teal-700">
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
            className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            Tugaskan KPI
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Pegawai Aktif</span>
            <Users className="w-4 h-4 text-teal-700" aria-hidden="true" />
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
              className="w-4 h-4 text-teal-700"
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
            <span className="font-semibold text-teal-700">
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
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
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
                          <span className="ml-1.5 text-[11px] font-semibold text-teal-700">
                            (Penilai)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono">{emp.niy}</span> ·{' '}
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
                        className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap"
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
                  className="text-teal-700 hover:underline"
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
                  {penilaiList.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center gap-2 text-xs text-slate-800"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                      <span className="font-medium">{p.nama}</span>
                      <span className="text-slate-400">· {p.jabatan}</span>
                    </li>
                  ))}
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
                            {owner?.nama} · {formatRupiah(p.anggaran)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('proker_lpj')}
                          className="text-xs font-medium text-teal-700 hover:underline shrink-0"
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
                            {owner?.nama} · {formatRupiah(l.realisasiAnggaran)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('proker_lpj')}
                          className="text-xs font-medium text-teal-700 hover:underline shrink-0"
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
