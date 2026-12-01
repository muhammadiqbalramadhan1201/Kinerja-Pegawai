import { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import {
  Employee,
  EvaluationSummary,
  KpiItem,
  LpjItem,
  ProkerItem,
  UserRole,
} from '../../types';
import {
  calculateEmployeeKpiMetrics,
  calculateWeightedScore,
  formatTanggalIndo,
} from '../../utils/calculations';
import { MahadLogo } from '../ui/MahadLogo';
import { StatusText } from '../ui/StatusText';

interface RapotViewProps {
  role: UserRole;
  activeEmployee: Employee;
  periode: string;
  employees: Employee[];
  initialSelectedEmployeeId?: string;
  kpis: KpiItem[];
  summaries: EvaluationSummary[];
  prokers: ProkerItem[];
  lpjs: LpjItem[];
  customLogoUrl?: string | null;
}

export function RapotView({
  role,
  activeEmployee,
  periode,
  employees,
  initialSelectedEmployeeId,
  kpis,
  summaries,
  prokers,
  lpjs,
  customLogoUrl,
}: RapotViewProps) {
  const assignedTargetIds = activeEmployee.penilaiTargetIds ?? [];
  const selectableEmployees = useMemo(() => {
    if (role === 'Admin') return employees;
    if (activeEmployee.isPenilai) {
      return employees.filter(
        (e) => e.id === activeEmployee.id || assignedTargetIds.includes(e.id),
      );
    }
    return [activeEmployee];
  }, [role, employees, activeEmployee, assignedTargetIds]);

  const canSelectAnyEmployee = selectableEmployees.length > 1;

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(
    initialSelectedEmployeeId &&
      selectableEmployees.some((e) => e.id === initialSelectedEmployeeId)
      ? initialSelectedEmployeeId
      : (selectableEmployees[0]?.id ?? activeEmployee.id),
  );

  useEffect(() => {
    if (
      initialSelectedEmployeeId &&
      selectableEmployees.some((e) => e.id === initialSelectedEmployeeId)
    ) {
      setSelectedEmployeeId(initialSelectedEmployeeId);
    } else if (!selectableEmployees.some((e) => e.id === selectedEmployeeId)) {
      setSelectedEmployeeId(selectableEmployees[0]?.id ?? activeEmployee.id);
    }
  }, [initialSelectedEmployeeId, selectableEmployees, selectedEmployeeId, activeEmployee.id]);

  const targetEmployee = !canSelectAnyEmployee
    ? activeEmployee
    : (selectableEmployees.find((e) => e.id === selectedEmployeeId) ??
      activeEmployee);

  const empKpis = useMemo(
    () =>
      kpis.filter(
        (k) => k.employeeId === targetEmployee.id && k.periode === periode,
      ),
    [kpis, targetEmployee.id, periode],
  );

  const empProkers = useMemo(
    () =>
      prokers.filter(
        (p) => p.employeeId === targetEmployee.id && p.periode === periode,
      ),
    [prokers, targetEmployee.id, periode],
  );

  const empLpjs = useMemo(
    () =>
      lpjs.filter(
        (l) => l.employeeId === targetEmployee.id && l.periode === periode,
      ),
    [lpjs, targetEmployee.id, periode],
  );

  const summary = summaries.find(
    (s) => s.employeeId === targetEmployee.id && s.periode === periode,
  );

  const metrics = calculateEmployeeKpiMetrics(empKpis);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Toolbar (hidden on print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          {canSelectAnyEmployee ? (
            <>
              <label
                htmlFor="rapot-emp-select"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Rapot Pegawai:
              </label>
              <select
                id="rapot-emp-select"
                value={targetEmployee.id}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="w-full sm:max-w-md px-3 py-2 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-700"
              >
                {selectableEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nama} — {emp.jabatan} ({emp.niy})
                  </option>
                ))}
              </select>
            </>
          ) : (
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Rapot Kinerja Pribadi
              </p>
              <p className="text-xs text-slate-500">
                {targetEmployee.nama} · {periode}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="w-4 h-4" />
          Cetak / Export PDF
        </button>
      </div>

      {/* Official Report Sheet */}
      <div className="print-only-container bg-white border border-slate-200 rounded-xl p-6 sm:p-10 max-w-5xl mx-auto">
        {/* Institutional Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b-2 border-slate-900">
          <div className="flex items-center gap-4">
            <MahadLogo
              className="w-12 h-12 shrink-0"
              customLogoUrl={customLogoUrl}
            />
            <div>
              <p className="text-xs font-semibold tracking-wider text-blue-800 uppercase">
                Yayasan Pendidikan Islam An-Nama'
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Rapot Kinerja Pegawai Ma'had An-Nama'
              </h1>
              <p className="text-xs text-slate-500">
                Dokumen Evaluasi Capaian Kinerja & Akuntabilitas Amanah Lembaga
              </p>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-xs text-slate-500">Status Dokumen</p>
            <div className="mt-1">
              <StatusText status={summary?.statusFinal ?? 'Draft'} />
            </div>
            <p className="mt-1 text-xs font-mono text-slate-500">
              {periode}
            </p>
          </div>
        </div>

        {/* Employee Identity Block */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3 pb-6 border-b border-slate-200 text-sm">
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <span className="text-slate-500">Nama Lengkap</span>
            <span className="font-semibold text-slate-900 text-right">
              {targetEmployee.nama}
            </span>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <span className="text-slate-500">NIY</span>
            <span className="font-mono font-semibold text-slate-900 text-right">
              {targetEmployee.niy}
            </span>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <span className="text-slate-500">Jabatan</span>
            <span className="font-medium text-slate-900 text-right">
              {targetEmployee.jabatan}
            </span>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <span className="text-slate-500">Jenis Pegawai</span>
            <span className="font-medium text-slate-900 text-right">
              {targetEmployee.jenisPegawai}
            </span>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <span className="text-slate-500">Status Pegawai</span>
            <span className="font-medium text-slate-900 text-right">
              {targetEmployee.statusPegawai}
            </span>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
            <span className="text-slate-500">Periode Penilaian</span>
            <span className="font-medium text-slate-900 text-right">
              {periode}
            </span>
          </div>
        </div>

        {/* KPI Assessment Table */}
        <div className="mt-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            A. Penilaian Indikator Kinerja Utama (KPI)
          </h2>

          {empKpis.length === 0 ? (
            <div className="p-6 border border-slate-200 rounded-lg text-center text-sm text-slate-500">
              Belum ada KPI yang tercatat untuk pegawai ini pada periode{' '}
              {periode}.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-3 text-center w-10">No</th>
                    <th className="py-3 px-3">KPI & Sasaran Indikator</th>
                    <th className="py-3 px-3">Jenis</th>
                    <th className="py-3 px-3">Target</th>
                    <th className="py-3 px-3 text-right">Bobot</th>
                    <th className="py-3 px-3 text-right">Capaian / Nilai</th>
                    <th className="py-3 px-3 text-right">Nilai Tertimbang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {empKpis.map((item, idx) => {
                    const weighted = calculateWeightedScore(
                      item.skor,
                      item.bobot,
                    );
                    return (
                      <tr key={item.id} className="align-top">
                        <td className="py-3 px-3 text-center font-mono text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 min-w-[240px]">
                          <p className="font-semibold text-slate-900">
                            {item.kpi}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {item.sasaranIndikator}
                          </p>
                          {item.realisasi && (
                            <p className="mt-1 text-xs text-slate-500">
                              Realisasi: {item.realisasi}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                          {item.jenis}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                          {item.target}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {item.bobot}%
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {item.skor !== null ? item.skor : '-'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {item.skor !== null ? weighted.toFixed(2) : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t-2 border-slate-300 font-semibold text-slate-900">
                    <td colSpan={4} className="py-3 px-4 text-right text-xs">
                      Total Bobot & Nilai Akhir Kinerja
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {metrics.totalBobot}%
                    </td>
                    <td className="py-3 px-3 text-right text-xs text-slate-500">
                      Skala 100
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-base font-bold text-blue-900 tabular-nums">
                      {metrics.scoredCount > 0
                        ? metrics.totalNilaiAkhir.toFixed(2)
                        : '-'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Final Grade & Predicate Summary */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 print-break-inside-avoid">
          <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/60">
            <p className="text-xs font-medium text-slate-500">
              Total Nilai Akhir
            </p>
            <p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">
              {metrics.scoredCount > 0
                ? metrics.totalNilaiAkhir.toFixed(2)
                : '-'}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Dari {metrics.scoredCount} dari {metrics.totalCount} indikator
              dinilai
            </p>
          </div>

          <div className="md:col-span-2 p-4 border border-slate-200 rounded-lg bg-slate-50/60 flex flex-col justify-center">
            <p className="text-xs font-medium text-slate-500">
              Predikat Kinerja
            </p>
            <p className="mt-1 text-xl font-bold text-blue-900">
              {metrics.predikat.label}
              {metrics.predikat.arab !== '-'
                ? ` (${metrics.predikat.arab})`
                : ''}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {metrics.predikat.description}
            </p>
          </div>
        </div>

        {/* Proker & LPJ Accountability Summary */}
        <div className="mt-6 print-break-inside-avoid">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            B. Ringkasan Program Kerja & Laporan Pertanggungjawaban (LPJ)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 border border-slate-200 rounded-lg">
              <p className="font-semibold text-slate-800 mb-2">
                Program Kerja ({empProkers.length})
              </p>
              {empProkers.length === 0 ? (
                <p className="text-slate-500">
                  Tidak ada Program Kerja pada periode ini.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {empProkers.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="text-slate-700">{p.namaProgram}</span>
                      <span className="font-medium text-slate-900 shrink-0">
                        {p.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="p-4 border border-slate-200 rounded-lg">
              <p className="font-semibold text-slate-800 mb-2">
                LPJ Kegiatan ({empLpjs.length})
              </p>
              {empLpjs.length === 0 ? (
                <p className="text-slate-500">
                  Tidak ada LPJ pada periode ini.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {empLpjs.map((l) => (
                    <li
                      key={l.id}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="text-slate-700">
                        {l.namaKegiatan}
                      </span>
                      <span className="font-medium text-slate-900 shrink-0 tabular-nums">
                        {l.status}
                        {l.skorLpj !== null ? ` · ${l.skorLpj}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Evaluator Recommendation */}
        <div className="mt-6 p-4 border border-slate-200 rounded-lg print-break-inside-avoid">
          <h2 className="text-sm font-semibold text-slate-900">
            C. Rekomendasi / Catatan Kepala atau Penilai
          </h2>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed">
            {summary?.rekomendasi ||
              'Belum ada catatan rekomendasi tertulis dari pejabat penilai untuk periode ini.'}
          </p>
        </div>

        {/* Signature Block */}
        <div className="mt-10 pt-4 grid grid-cols-2 gap-8 text-center text-xs sm:text-sm print-break-inside-avoid">
          <div>
            <p className="text-slate-500">Pegawai yang Dinilai,</p>
            <div className="h-20" />
            <p className="font-semibold text-slate-900 underline underline-offset-4">
              {targetEmployee.nama}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              NIY. {targetEmployee.niy}
            </p>
          </div>
          <div>
            <p className="text-slate-500">
              Ciawi,{' '}
              {formatTanggalIndo(
                summary?.tanggalFinalisasi || new Date().toISOString(),
              )}
            </p>
            <p className="text-slate-600">
              {summary?.jabatanPenilai || "Mudir Ma'had An-Nama'"}
            </p>
            <div className="h-16" />
            <p className="font-semibold text-slate-900 underline underline-offset-4">
              {summary?.namaPenilai || 'Ust. Ahmad Fauzan, Lc., M.Pd.'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Pejabat Penilai Kinerja
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
