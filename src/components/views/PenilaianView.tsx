import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  Info,
  Lock,
  Printer,
} from 'lucide-react';
import {
  Employee,
  EvaluationSummary,
  KpiItem,
  LpjItem,
  PenilaianStatus,
  ProkerItem,
  SubmissionWindows,
} from '../../types';
import {
  calculateEmployeeKpiMetrics,
  calculateWeightedScore,
  formatDateTimeIndo,
  formatHoursCountdown,
  getWindowRuntimeStatus,
} from '../../utils/calculations';
import { StatusText } from '../ui/StatusText';
import { WindowStatusBadge } from '../ui/WindowStatusBadge';

interface PenilaianViewProps {
  activeEmployee: Employee;
  periode: string;
  employees: Employee[];
  initialSelectedEmployeeId?: string;
  kpis: KpiItem[];
  summaries: EvaluationSummary[];
  prokers: ProkerItem[];
  lpjs: LpjItem[];
  submissionWindows: SubmissionWindows;
  onUpdateKpi: (id: string, data: Partial<Omit<KpiItem, 'id'>>) => void;
  onUpsertSummary: (
    employeeId: string,
    periode: string,
    data: Partial<Omit<EvaluationSummary, 'id' | 'employeeId' | 'periode'>>,
  ) => void;
  onOpenRapot: (employeeId: string) => void;
}

export function PenilaianView({
  activeEmployee,
  periode,
  employees,
  initialSelectedEmployeeId,
  kpis,
  summaries,
  prokers,
  lpjs,
  submissionWindows,
  onUpdateKpi,
  onUpsertSummary,
  onOpenRapot,
}: PenilaianViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const penilaianRuntime = getWindowRuntimeStatus(
    submissionWindows.penilaian,
    nowMs,
  );

  const assignedTargetIds = activeEmployee.penilaiTargetIds ?? [];
  const evaluableEmployees = useMemo(() => {
    return employees.filter(
      (e) => e.id !== activeEmployee.id && assignedTargetIds.includes(e.id),
    );
  }, [employees, activeEmployee.id, assignedTargetIds]);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(
    initialSelectedEmployeeId &&
      assignedTargetIds.includes(initialSelectedEmployeeId) &&
      initialSelectedEmployeeId !== activeEmployee.id
      ? initialSelectedEmployeeId
      : (evaluableEmployees[0]?.id ?? ''),
  );
  const [inspectTab, setInspectTab] = useState<'kpi' | 'proker' | 'lpj'>(
    'kpi',
  );
  const [saveNotice, setSaveNotice] = useState<string>('');

  useEffect(() => {
    if (
      initialSelectedEmployeeId &&
      evaluableEmployees.some((e) => e.id === initialSelectedEmployeeId)
    ) {
      setSelectedEmployeeId(initialSelectedEmployeeId);
    } else if (
      !evaluableEmployees.some((e) => e.id === selectedEmployeeId) &&
      evaluableEmployees[0]
    ) {
      setSelectedEmployeeId(evaluableEmployees[0].id);
    }
  }, [initialSelectedEmployeeId, evaluableEmployees, selectedEmployeeId]);

  const effectiveEmployee =
    evaluableEmployees.find((e) => e.id === selectedEmployeeId) ??
    evaluableEmployees[0];

  const empKpis = useMemo(
    () =>
      kpis.filter(
        (k) =>
          k.employeeId === effectiveEmployee?.id && k.periode === periode,
      ),
    [kpis, effectiveEmployee?.id, periode],
  );

  const empProkers = useMemo(
    () =>
      prokers.filter(
        (p) =>
          p.employeeId === effectiveEmployee?.id && p.periode === periode,
      ),
    [prokers, effectiveEmployee?.id, periode],
  );

  const empLpjs = useMemo(
    () =>
      lpjs.filter(
        (l) =>
          l.employeeId === effectiveEmployee?.id && l.periode === periode,
      ),
    [lpjs, effectiveEmployee?.id, periode],
  );

  const summary = summaries.find(
    (s) => s.employeeId === effectiveEmployee?.id && s.periode === periode,
  );

  const [rekomendasi, setRekomendasi] = useState('');
  const [namaPenilai, setNamaPenilai] = useState(activeEmployee.nama);
  const [jabatanPenilai, setJabatanPenilai] = useState(activeEmployee.jabatan);
  const [statusFinal, setStatusFinal] = useState<PenilaianStatus>('Draft');

  useEffect(() => {
    setRekomendasi(summary?.rekomendasi ?? '');
    setNamaPenilai(summary?.namaPenilai ?? activeEmployee.nama);
    setJabatanPenilai(summary?.jabatanPenilai ?? activeEmployee.jabatan);
    setStatusFinal(summary?.statusFinal ?? 'Draft');
    setSaveNotice('');
  }, [
    effectiveEmployee?.id,
    periode,
    summary,
    activeEmployee.nama,
    activeEmployee.jabatan,
  ]);

  const metrics = calculateEmployeeKpiMetrics(empKpis);
  const canEditScores = activeEmployee.isPenilai && penilaianRuntime.isOpenNow;

  const handleSaveSummary = (finalStatus: PenilaianStatus) => {
    if (!effectiveEmployee || !canEditScores) return;
    if (finalStatus === 'Terverifikasi') {
      empKpis.forEach((item) => {
        if (item.statusPenilaian !== 'Terverifikasi') {
          onUpdateKpi(item.id, { statusPenilaian: 'Terverifikasi' });
        }
      });
    } else if (finalStatus === 'Terkirim') {
      empKpis.forEach((item) => {
        if (item.statusPenilaian === 'Draft') {
          onUpdateKpi(item.id, { statusPenilaian: 'Terkirim' });
        }
      });
    }

    onUpsertSummary(effectiveEmployee.id, periode, {
      rekomendasi: rekomendasi.trim(),
      namaPenilai: namaPenilai.trim() || activeEmployee.nama,
      jabatanPenilai: jabatanPenilai.trim() || activeEmployee.jabatan,
      statusFinal: finalStatus,
      tanggalFinalisasi: new Date().toISOString().slice(0, 10),
    });

    setStatusFinal(finalStatus);
    setSaveNotice(
      finalStatus === 'Terverifikasi'
        ? 'Penilaian dan status Rapot Kinerja berhasil difinalisasi.'
        : 'Catatan penilaian berhasil disimpan.',
    );
  };

  if (!effectiveEmployee) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <p className="text-sm font-semibold text-slate-800">
          Belum ada pegawai yang ditugaskan untuk Anda nilai.
        </p>
        <p className="text-xs text-slate-500">
          Minta Admin untuk memilih nama-nama pegawai yang menjadi amanah
          penilaian Anda pada menu Data Pegawai.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Penilaian Kinerja Pegawai
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Penilai: <strong className="text-slate-700">{activeEmployee.nama}</strong>{' '}
            ({activeEmployee.jabatan}) · {periode}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenRapot(effectiveEmployee.id)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="w-4 h-4" />
          Pratinjau Rapot Kinerja
        </button>
      </div>

      {/* Jadwal Penilaian Kinerja Banner */}
      {!penilaianRuntime.isOpenNow ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs font-medium text-amber-900">
          <Lock className="w-4 h-4 shrink-0" />
          <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
            {penilaianRuntime.state === 'upcoming' ? (
              <>
                <WindowStatusBadge>Menunggu Dibuka</WindowStatusBadge>
                <span>
                  Periode Penilaian Kinerja dijadwalkan pada{' '}
                  <strong>
                    {formatDateTimeIndo(submissionWindows.penilaian.startAt)}
                  </strong>{' '}
                  s/d{' '}
                  <strong>
                    {formatDateTimeIndo(submissionWindows.penilaian.endAt)}
                  </strong>
                </span>
                <WindowStatusBadge>
                  Kurang {formatHoursCountdown(penilaianRuntime.msToOpen)} lagi
                  dibuka
                </WindowStatusBadge>
                <WindowStatusBadge>
                  Kurang {formatHoursCountdown(penilaianRuntime.msToClose)} lagi
                  ditutup
                </WindowStatusBadge>
              </>
            ) : (
              <>
                <WindowStatusBadge>
                  {penilaianRuntime.badgeLabel}
                </WindowStatusBadge>
                <span>
                  Periode Penilaian Kinerja saat ini sedang ditutup. Hubungi
                  Admin apabila perlu membuka pengisian nilai kembali.
                </span>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2.5">
            <WindowStatusBadge>Sedang Dibuka</WindowStatusBadge>
            <span>
              Periode Penilaian Kinerja dibuka:{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.penilaian.startAt)}
              </strong>{' '}
              s/d{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.penilaian.endAt)}
              </strong>
            </span>
          </div>
          <WindowStatusBadge>
            Kurang {formatHoursCountdown(penilaianRuntime.msToClose)} lagi
            ditutup
          </WindowStatusBadge>
        </div>
      )}

      {/* Employee Switcher & Live Score Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-5">
          <label
            htmlFor="eval-emp-select"
            className="block text-xs font-medium text-slate-500 mb-1.5"
          >
            Pilih Pegawai yang Dinilai
          </label>
          <select
            id="eval-emp-select"
            value={effectiveEmployee.id}
            onChange={(e) => setSelectedEmployeeId(e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-700"
          >
            {evaluableEmployees.map((emp) => {
              const eKpis = kpis.filter(
                (k) => k.employeeId === emp.id && k.periode === periode,
              );
              const eMetrics = calculateEmployeeKpiMetrics(eKpis);
              return (
                <option key={emp.id} value={emp.id}>
                  {emp.nama} — {emp.jabatan} ({eMetrics.scoredCount}/
                  {eMetrics.totalCount} dinilai)
                </option>
              );
            })}
          </select>
          <p className="mt-1.5 text-xs text-slate-500">
            {effectiveEmployee.niy ? (
              <>
                NIY <span className="font-mono">{effectiveEmployee.niy}</span> ·{' '}
              </>
            ) : null}
            {effectiveEmployee.jabatan} · {effectiveEmployee.jenisPegawai}
          </p>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4 lg:border-l lg:border-slate-200 lg:pl-6">
          <div>
            <p className="text-xs text-slate-500">Total Bobot</p>
            <p
              className={`mt-1 text-xl font-bold tabular-nums ${
                metrics.totalBobot === 100
                  ? 'text-emerald-700'
                  : 'text-amber-700'
              }`}
            >
              {metrics.totalBobot}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Nilai Akhir</p>
            <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {metrics.scoredCount > 0
                ? metrics.totalNilaiAkhir.toFixed(2)
                : '-'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Predikat</p>
            <p className="mt-1 text-sm font-semibold text-blue-800">
              {metrics.predikat.label}
              {metrics.predikat.arab !== '-'
                ? ` (${metrics.predikat.arab})`
                : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Status Rapot</p>
            <div className="mt-1.5">
              <StatusText status={statusFinal} />
            </div>
          </div>
        </div>
      </div>

      {/* Sub-tabs: Penilaian KPI vs Program Kerja vs LPJ */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setInspectTab('kpi')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            inspectTab === 'kpi'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Skor Indikator KPI ({empKpis.length})
        </button>
        <button
          type="button"
          onClick={() => setInspectTab('proker')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            inspectTab === 'proker'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Program Kerja ({empProkers.length})
        </button>
        <button
          type="button"
          onClick={() => setInspectTab('lpj')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            inspectTab === 'lpj'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          LPJ ({empLpjs.length})
        </button>
      </div>

      {inspectTab === 'kpi' ? (
        <div className="space-y-4">
          {empKpis.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Belum ada KPI yang ditugaskan kepada {effectiveEmployee.nama} pada{' '}
              {periode}.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
              {empKpis.map((item, idx) => {
                const weighted = calculateWeightedScore(item.skor, item.bobot);
                return (
                  <div key={item.id} className="p-6 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">
                          Indikator #{idx + 1} · {item.jenis} · Target:{' '}
                          <span className="font-medium text-slate-700">
                            {item.target}
                          </span>{' '}
                          · Bobot:{' '}
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {item.bobot}%
                          </span>
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-slate-900">
                          {item.kpi}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          {item.sasaranIndikator}
                        </p>

                        <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                          <p className="font-medium text-slate-700">
                            Laporan Realisasi Pegawai:
                          </p>
                          <p className="mt-0.5 text-slate-800">
                            {item.realisasi ||
                              'Pegawai belum menginput realisasi.'}
                          </p>
                          {item.catatanPegawai && (
                            <p className="mt-1 text-slate-500">
                              Catatan: {item.catatanPegawai}
                            </p>
                          )}
                          {item.tautanDokumentasi && (
                            <div className="mt-2">
                              <a
                                href={item.tautanDokumentasi}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:underline break-all"
                              >
                                Lampiran / Tautan Dokumentasi
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Scoring Controls */}
                      <div className="w-full lg:w-80 shrink-0 space-y-3 bg-slate-50/70 border border-slate-200 rounded-lg p-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Skor (0–100)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              disabled={!canEditScores}
                              value={item.skor ?? ''}
                              placeholder="0–100"
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '') {
                                  onUpdateKpi(item.id, { skor: null });
                                  return;
                                }
                                const num = Math.max(
                                  0,
                                  Math.min(100, Number(val)),
                                );
                                onUpdateKpi(item.id, { skor: num });
                              }}
                              className="w-full px-3 py-1.5 text-sm font-mono font-semibold bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                            />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-700 mb-1">
                              Nilai Tertimbang
                            </p>
                            <div className="px-3 py-1.5 text-sm font-mono font-bold text-blue-900 bg-sky-50 border border-sky-200 rounded-md tabular-nums">
                              {item.skor !== null ? weighted.toFixed(2) : '-'}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Status Penilaian
                          </label>
                          <select
                            disabled={!canEditScores}
                            value={item.statusPenilaian}
                            onChange={(e) =>
                              onUpdateKpi(item.id, {
                                statusPenilaian: e.target
                                  .value as PenilaianStatus,
                              })
                            }
                            className="w-full px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                          >
                            <option value="Draft">Draft</option>
                            <option value="Terkirim">Terkirim</option>
                            <option value="Terverifikasi">Terverifikasi</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Catatan Penilai
                          </label>
                          <textarea
                            rows={2}
                            disabled={!canEditScores}
                            value={item.catatanPenilai}
                            onChange={(e) =>
                              onUpdateKpi(item.id, {
                                catatanPenilai: e.target.value,
                              })
                            }
                            placeholder="Umpan balik untuk indikator ini..."
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Overall Evaluator Recommendation & Finalize Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Catatan Akhir & Finalisasi Rapot Kinerja
                </h2>
                <p className="text-xs text-slate-500">
                  Rekomendasi ini akan tercetak pada lembar resmi Rapot Kinerja
                  Pegawai.
                </p>
              </div>
              <StatusText status={statusFinal} />
            </div>

            {saveNotice && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{saveNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Pejabat Penilai
                </label>
                <input
                  type="text"
                  disabled={!canEditScores}
                  value={namaPenilai}
                  onChange={(e) => setNamaPenilai(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jabatan Penilai
                </label>
                <input
                  type="text"
                  disabled={!canEditScores}
                  value={jabatanPenilai}
                  onChange={(e) => setJabatanPenilai(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 disabled:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Rekomendasi / Catatan Kepala atau Penilai
              </label>
              <textarea
                rows={3}
                disabled={!canEditScores}
                value={rekomendasi}
                onChange={(e) => setRekomendasi(e.target.value)}
                placeholder="Tuliskan apresiasi, arahan pembinaan, atau rekomendasi pengembangan amanah..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 disabled:bg-slate-50"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={!canEditScores}
                onClick={() => handleSaveSummary('Draft')}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Simpan Draft
              </button>
              <button
                type="button"
                disabled={!canEditScores}
                onClick={() => handleSaveSummary('Terkirim')}
                className="px-4 py-2 text-sm font-medium text-blue-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Kirim Penilaian
              </button>
              <button
                type="button"
                disabled={!canEditScores}
                onClick={() => handleSaveSummary('Terverifikasi')}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
              >
                Finalisasi & Verifikasi Rapot
              </button>
            </div>
          </div>
        </div>
      ) : inspectTab === 'proker' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <FolderKanban className="w-4 h-4 text-blue-800" />
            <h2 className="text-base font-semibold text-slate-900">
              Program Kerja Terkait
            </h2>
          </div>
          {empProkers.length === 0 ? (
            <p className="text-sm text-slate-500">
              Pegawai belum mengajukan Program Kerja pada periode ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {empProkers.map((p) => (
                <div key={p.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {p.namaProgram}
                    </p>
                    <StatusText status={p.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{p.tujuan}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Waktu: {p.waktuPelaksanaan} · Output: {p.targetOutput}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <FileText className="w-4 h-4 text-blue-800" />
            <h2 className="text-base font-semibold text-slate-900">
              LPJ Yang Diserahkan
            </h2>
          </div>
          {empLpjs.length === 0 ? (
            <p className="text-sm text-slate-500">
              Pegawai belum menyerahkan LPJ pada periode ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {empLpjs.map((l) => (
                <div key={l.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {l.namaKegiatan}
                    </p>
                    <StatusText status={l.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Realisasi: {l.realisasiTarget}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    Skor LPJ: {l.skorLpj !== null ? `${l.skorLpj}/100` : '-'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
