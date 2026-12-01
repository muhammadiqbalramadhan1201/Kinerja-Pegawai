import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Info,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Employee,
  JenisPegawai,
  KpiItem,
  KpiJenis,
  SubmissionWindowSchedule,
  SubmissionWindows,
  UserRole,
} from '../../types';
import {
  PERIODES_3_BULAN,
  PERIODES_6_BULAN,
  calculateWeightedScore,
  formatDateTimeIndo,
  formatHoursCountdown,
  getWindowRuntimeStatus,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { StatusText } from '../ui/StatusText';
import { WindowStatusBadge } from '../ui/WindowStatusBadge';

interface KpiViewProps {
  role: UserRole;
  activeEmployee: Employee;
  periode: string;
  availablePeriodes: string[];
  employees: Employee[];
  kpis: KpiItem[];
  submissionWindows: SubmissionWindows;
  onUpdateSubmissionWindow: (
    key: keyof SubmissionWindows,
    patch: Partial<SubmissionWindowSchedule>,
  ) => void;
  onAddKpi: (
    data: Omit<
      KpiItem,
      | 'id'
      | 'realisasi'
      | 'catatanPegawai'
      | 'skor'
      | 'catatanPenilai'
      | 'statusPenilaian'
      | 'updatedAt'
    >,
    targetEmployeeIds?: string[],
  ) => void;
  onCopyKpisBatch: (
    items: Omit<
      KpiItem,
      | 'id'
      | 'realisasi'
      | 'catatanPegawai'
      | 'skor'
      | 'catatanPenilai'
      | 'statusPenilaian'
      | 'updatedAt'
    >[],
  ) => void;
  onUpdateKpi: (id: string, data: Partial<Omit<KpiItem, 'id'>>) => void;
  onDeleteKpi: (id: string) => void;
  onNavigateToPenilaian: (employeeId: string) => void;
}

const KPI_JENIS_OPTIONS: KpiJenis[] = [
  'Kuantitatif',
  'Kualitatif',
  'Kedisiplinan',
  'Programatik',
];

const JENIS_PEGAWAI_GROUPS: JenisPegawai[] = [
  'Pegawai Tetap Yayasan',
  'Pegawai Kontrak 1',
  'Pegawai Kontrak 2',
  'Freelance',
];

export function KpiView({
  role,
  activeEmployee,
  periode,
  availablePeriodes,
  employees,
  kpis,
  submissionWindows,
  onUpdateSubmissionWindow,
  onAddKpi,
  onCopyKpisBatch,
  onUpdateKpi,
  onDeleteKpi,
  onNavigateToPenilaian,
}: KpiViewProps) {
  const isPenilaiPegawai = role === 'Pegawai' && activeEmployee.isPenilai;
  const [pegawaiScope, setPegawaiScope] = useState<'saya' | 'bawahan'>('saya');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const kpiRuntime = getWindowRuntimeStatus(
    submissionWindows.kpiRealisasi,
    nowMs,
  );

  const assignedTargetIds = activeEmployee.penilaiTargetIds ?? [];
  const browsableEmployees = useMemo(() => {
    if (role === 'Admin') return employees;
    if (isPenilaiPegawai && pegawaiScope === 'bawahan') {
      return employees.filter(
        (e) => e.id !== activeEmployee.id && assignedTargetIds.includes(e.id),
      );
    }
    return [activeEmployee];
  }, [
    role,
    isPenilaiPegawai,
    pegawaiScope,
    employees,
    activeEmployee,
    assignedTargetIds,
  ]);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(
    employees[1]?.id ?? employees[0]?.id ?? '',
  );

  const canBrowseAll =
    role === 'Admin' || (isPenilaiPegawai && pegawaiScope === 'bawahan');

  const effectiveEmployeeId = !canBrowseAll
    ? activeEmployee.id
    : browsableEmployees.some((e) => e.id === selectedEmployeeId)
      ? selectedEmployeeId
      : (browsableEmployees[0]?.id ?? '');

  const currentEmployee =
    browsableEmployees.find((e) => e.id === effectiveEmployeeId) ??
    (canBrowseAll ? browsableEmployees[0] : activeEmployee);

  const employeeKpis = useMemo(
    () =>
      kpis.filter(
        (k) => k.employeeId === effectiveEmployeeId && k.periode === periode,
      ),
    [kpis, effectiveEmployeeId, periode],
  );

  const totalBobot = employeeKpis.reduce(
    (sum, item) => sum + Number(item.bobot || 0),
    0,
  );

  // Admin Add / Edit KPI modal
  const [isKpiModalOpen, setIsKpiModalOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState<KpiItem | null>(null);
  const [assignMode, setAssignMode] = useState<'single' | 'group'>('single');
  const [targetGroup, setTargetGroup] = useState<JenisPegawai>(
    'Pegawai Tetap Yayasan',
  );
  const [kpiForm, setKpiForm] = useState({
    employeeId: effectiveEmployeeId,
    kpi: '',
    sasaranIndikator: '',
    jenis: 'Kuantitatif' as KpiJenis,
    target: '',
    bobot: 20,
  });
  const [kpiError, setKpiError] = useState('');

  // Detail / Input Realisasi Modal
  const [realisasiTarget, setRealisasiTarget] = useState<KpiItem | null>(null);
  const [realisasiInput, setRealisasiInput] = useState('');
  const [catatanPegawaiInput, setCatatanPegawaiInput] = useState('');
  const [tautanDokumentasiInput, setTautanDokumentasiInput] = useState('');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<KpiItem | null>(null);

  // Copy KPI Periode Lalu Modal (Admin)
  const pastPeriodOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...availablePeriodes,
          ...PERIODES_6_BULAN,
          ...PERIODES_3_BULAN,
          ...kpis.map((k) => k.periode),
        ]),
      ).filter((p) => p !== periode),
    [availablePeriodes, kpis, periode],
  );
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copySourcePeriode, setCopySourcePeriode] = useState<string>(
    pastPeriodOptions[0] ?? 'Semester Genap 2025/2026',
  );
  const [copyScope, setCopyScope] = useState<'selected' | 'all'>('selected');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [copyNotice, setCopyNotice] = useState('');

  const copyCandidates = useMemo(() => {
    const sourceItems = kpis.filter((k) => {
      if (k.periode !== copySourcePeriode) return false;
      if (copyScope === 'selected' && k.employeeId !== effectiveEmployeeId) {
        return false;
      }
      return true;
    });

    if (!skipDuplicates) return sourceItems;

    return sourceItems.filter(
      (src) =>
        !kpis.some(
          (existing) =>
            existing.periode === periode &&
            existing.employeeId === src.employeeId &&
            existing.kpi.trim().toLowerCase() === src.kpi.trim().toLowerCase(),
        ),
    );
  }, [kpis, copySourcePeriode, copyScope, effectiveEmployeeId, skipDuplicates, periode]);

  const openCopyModal = () => {
    const defaultSource =
      pastPeriodOptions.find((p) =>
        kpis.some((k) => k.periode === p),
      ) ?? pastPeriodOptions[0] ?? '';
    setCopySourcePeriode(defaultSource);
    setCopyScope('selected');
    setSkipDuplicates(true);
    setCopyModalOpen(true);
  };

  const handleConfirmCopyKpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (copyCandidates.length === 0) return;
    onCopyKpisBatch(
      copyCandidates.map((item) => ({
        employeeId: item.employeeId,
        periode,
        kpi: item.kpi,
        sasaranIndikator: item.sasaranIndikator,
        jenis: item.jenis,
        target: item.target,
        bobot: item.bobot,
      })),
    );
    setCopyModalOpen(false);
    setCopyNotice(
      `Berhasil menyalin ${copyCandidates.length} tugas KPI dari ${copySourcePeriode} ke ${periode}.`,
    );
  };

  const openAddKpiModal = () => {
    setEditingKpi(null);
    setAssignMode('single');
    setKpiForm({
      employeeId: effectiveEmployeeId,
      kpi: '',
      sasaranIndikator: '',
      jenis: 'Kuantitatif',
      target: '',
      bobot: Math.max(
        5,
        Math.min(30, 100 - totalBobot > 0 ? 100 - totalBobot : 20),
      ),
    });
    setKpiError('');
    setIsKpiModalOpen(true);
  };

  const openEditKpiModal = (item: KpiItem) => {
    setEditingKpi(item);
    setAssignMode('single');
    setKpiForm({
      employeeId: item.employeeId,
      kpi: item.kpi,
      sasaranIndikator: item.sasaranIndikator,
      jenis: item.jenis,
      target: item.target,
      bobot: item.bobot,
    });
    setKpiError('');
    setIsKpiModalOpen(true);
  };

  const handleSaveKpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !kpiForm.kpi.trim() ||
      !kpiForm.sasaranIndikator.trim() ||
      !kpiForm.target.trim()
    ) {
      setKpiError('Judul KPI, Sasaran Indikator, dan Target wajib diisi.');
      return;
    }
    const weight = Number(kpiForm.bobot);
    if (Number.isNaN(weight) || weight <= 0 || weight > 100) {
      setKpiError('Bobot harus bernilai antara 1% hingga 100%.');
      return;
    }

    if (editingKpi) {
      onUpdateKpi(editingKpi.id, {
        kpi: kpiForm.kpi.trim(),
        sasaranIndikator: kpiForm.sasaranIndikator.trim(),
        jenis: kpiForm.jenis,
        target: kpiForm.target.trim(),
        bobot: weight,
      });
    } else if (assignMode === 'group') {
      const groupIds = employees
        .filter((emp) => emp.jenisPegawai === targetGroup)
        .map((emp) => emp.id);
      if (groupIds.length === 0) {
        setKpiError(`Tidak ada pegawai pada kelompok "${targetGroup}".`);
        return;
      }
      onAddKpi(
        {
          employeeId: groupIds[0],
          periode,
          kpi: kpiForm.kpi.trim(),
          sasaranIndikator: kpiForm.sasaranIndikator.trim(),
          jenis: kpiForm.jenis,
          target: kpiForm.target.trim(),
          bobot: weight,
        },
        groupIds,
      );
    } else {
      onAddKpi({
        employeeId: kpiForm.employeeId,
        periode,
        kpi: kpiForm.kpi.trim(),
        sasaranIndikator: kpiForm.sasaranIndikator.trim(),
        jenis: kpiForm.jenis,
        target: kpiForm.target.trim(),
        bobot: weight,
      });
    }
    setIsKpiModalOpen(false);
  };

  const openRealisasiModal = (item: KpiItem) => {
    setRealisasiTarget(item);
    setRealisasiInput(item.realisasi);
    setCatatanPegawaiInput(item.catatanPegawai);
    setTautanDokumentasiInput(item.tautanDokumentasi ?? '');
  };

  const handleSaveRealisasi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!realisasiTarget) return;
    onUpdateKpi(realisasiTarget.id, {
      realisasi: realisasiInput.trim(),
      catatanPegawai: catatanPegawaiInput.trim(),
      tautanDokumentasi: tautanDokumentasiInput.trim(),
    });
    setRealisasiTarget(null);
  };

  const isAdmin = role === 'Admin';
  const isViewingOwnKpi =
    role === 'Pegawai' && effectiveEmployeeId === activeEmployee.id;
  const canEditRealisasi = isViewingOwnKpi && kpiRuntime.isOpenNow;

  const weightStatusColor =
    totalBobot === 100
      ? 'text-emerald-700'
      : totalBobot > 100
        ? 'text-rose-700'
        : 'text-amber-700';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Admin'
              ? 'Penugasan KPI & Tugas Pegawai'
              : 'Daftar KPI & Realisasi Capaian'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? `Tetapkan indikator kinerja, target, dan bobot untuk periode ${periode}.`
              : `Pantau target KPI dan perbarui realisasi capaian pada ${periode}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (kpiRuntime.isOpenNow) {
                    onUpdateSubmissionWindow('kpiRealisasi', { isOpen: false });
                  } else {
                    const now = new Date();
                    const nextWeek = new Date(now.getTime() + 7 * 86400000);
                    const toLocal = (d: Date) =>
                      new Date(d.getTime() - d.getTimezoneOffset() * 60000)
                        .toISOString()
                        .slice(0, 16);
                    const endMs = new Date(
                      submissionWindows.kpiRealisasi.endAt,
                    ).getTime();
                    onUpdateSubmissionWindow('kpiRealisasi', {
                      isOpen: true,
                      startAt: toLocal(now),
                      endAt:
                        !Number.isNaN(endMs) && endMs > now.getTime()
                          ? submissionWindows.kpiRealisasi.endAt
                          : toLocal(nextWeek),
                    });
                  }
                }}
                className="px-3.5 py-2.5 text-xs font-semibold text-blue-900 bg-sky-50 border border-sky-300 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap"
              >
                {kpiRuntime.isOpenNow
                  ? 'Tutup Pengisian Realisasi'
                  : 'Buka Pengisian Realisasi'}
              </button>
              <button
                type="button"
                onClick={openCopyModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-blue-900 bg-sky-50 border border-sky-300 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap"
              >
                <Copy className="w-4 h-4" />
                Copy Tugas KPI Tahun Lalu
              </button>
              <button
                type="button"
                onClick={openAddKpiModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Tugaskan KPI Baru
              </button>
            </>
          )}
          {isPenilaiPegawai &&
            pegawaiScope === 'bawahan' &&
            effectiveEmployeeId && (
              <button
                type="button"
                onClick={() => onNavigateToPenilaian(effectiveEmployeeId)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
              >
                Nilai KPI Pegawai Ini
              </button>
            )}
        </div>
      </div>

      {/* Admin Schedule Status Banner */}
      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-blue-800 shrink-0" />
            <span>
              Jadwal Pengisian Realisasi KPI Pegawai:{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.kpiRealisasi.startAt)} s/d{' '}
                {formatDateTimeIndo(submissionWindows.kpiRealisasi.endAt)}
              </strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="font-semibold text-slate-700">Status:</span>
            {kpiRuntime.isOpenNow ? (
              <WindowStatusBadge>
                Sedang Dibuka · Kurang{' '}
                {formatHoursCountdown(kpiRuntime.msToClose)} lagi ditutup
              </WindowStatusBadge>
            ) : kpiRuntime.state === 'upcoming' ? (
              <WindowStatusBadge>
                Menunggu Dibuka · Kurang{' '}
                {formatHoursCountdown(kpiRuntime.msToOpen)} lagi dibuka
              </WindowStatusBadge>
            ) : (
              <WindowStatusBadge>{kpiRuntime.badgeLabel}</WindowStatusBadge>
            )}
          </div>
        </div>
      )}

      {/* Pegawai Schedule Banner */}
      {isViewingOwnKpi && !kpiRuntime.isOpenNow && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs font-medium text-amber-900">
          <Lock className="w-4 h-4 shrink-0" />
          <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
            {kpiRuntime.state === 'upcoming' ? (
              <>
                <WindowStatusBadge>Menunggu Dibuka</WindowStatusBadge>
                <span>
                  Pengisian realisasi KPI dijadwalkan pada{' '}
                  <strong>
                    {formatDateTimeIndo(submissionWindows.kpiRealisasi.startAt)}
                  </strong>{' '}
                  s/d{' '}
                  <strong>
                    {formatDateTimeIndo(submissionWindows.kpiRealisasi.endAt)}
                  </strong>
                </span>
                <WindowStatusBadge>
                  Kurang {formatHoursCountdown(kpiRuntime.msToOpen)} lagi dibuka
                </WindowStatusBadge>
                <WindowStatusBadge>
                  Kurang {formatHoursCountdown(kpiRuntime.msToClose)} lagi
                  ditutup
                </WindowStatusBadge>
              </>
            ) : (
              <>
                <WindowStatusBadge>{kpiRuntime.badgeLabel}</WindowStatusBadge>
                <span>
                  Periode pengisian realisasi KPI saat ini sedang ditutup.
                  Hubungi Admin apabila perlu membuka pengisian kembali.
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {isViewingOwnKpi && kpiRuntime.isOpenNow && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2.5">
            <WindowStatusBadge>Sedang Dibuka</WindowStatusBadge>
            <span>
              Periode Pengisian KPI & Realisasi dibuka:{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.kpiRealisasi.startAt)}
              </strong>{' '}
              s/d{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.kpiRealisasi.endAt)}
              </strong>
            </span>
          </div>
          <WindowStatusBadge>
            Kurang {formatHoursCountdown(kpiRuntime.msToClose)} lagi ditutup
          </WindowStatusBadge>
        </div>
      )}

      {copyNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{copyNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setCopyNotice('')}
            className="text-emerald-700 hover:underline font-semibold"
          >
            Tutup
          </button>
        </div>
      )}

      {isPenilaiPegawai && (
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setPegawaiScope('saya')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              pegawaiScope === 'saya'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            KPI Saya (Isi Realisasi)
          </button>
          <button
            type="button"
            onClick={() => setPegawaiScope('bawahan')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              pegawaiScope === 'bawahan'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pantau KPI Pegawai ({assignedTargetIds.length})
          </button>
        </div>
      )}

      {canBrowseAll && browsableEmployees.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Belum ada pegawai yang ditugaskan kepada Anda untuk dipantau/dinilai.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Hubungi Admin untuk memilih daftar pegawai yang Anda nilai pada menu
            Data Pegawai.
          </p>
        </div>
      ) : (
        <>
          {/* Employee Selector & Bobot Meter */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex-1 min-w-0">
              {canBrowseAll ? (
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label
                    htmlFor="kpi-employee-select"
                    className="text-xs font-medium text-slate-500 whitespace-nowrap"
                  >
                    Pilih Pegawai:
                  </label>
                  <select
                    id="kpi-employee-select"
                    value={effectiveEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    className="w-full sm:max-w-md px-3 py-2 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-700"
                  >
                    {browsableEmployees.map((emp) => {
                      const empBobot = kpis
                        .filter(
                          (k) =>
                            k.employeeId === emp.id && k.periode === periode,
                        )
                        .reduce((s, i) => s + i.bobot, 0);
                      return (
                        <option key={emp.id} value={emp.id}>
                          {emp.nama} — {emp.jabatan} (Bobot: {empBobot}%)
                        </option>
                      );
                    })}
                  </select>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {currentEmployee?.nama}
                  </p>
                  <p className="text-xs text-slate-500">
                    {currentEmployee?.niy
                      ? `NIY ${currentEmployee.niy} · `
                      : ''}
                    {currentEmployee?.jabatan}
                  </p>
                </div>
              )}
            </div>

        {/* Visual Total Weight Indicator */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-slate-600">
              Total Bobot KPI Pegawai
            </span>
            <span
              className={`inline-flex items-center gap-1 font-semibold tabular-nums ${weightStatusColor}`}
            >
              {totalBobot === 100 ? (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {totalBobot}% / 100%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                totalBobot === 100
                  ? 'bg-emerald-600'
                  : totalBobot > 100
                    ? 'bg-rose-600'
                    : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(totalBobot, 100)}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {totalBobot === 100
              ? 'Total bobot seimbang (100%). Siap untuk penilaian.'
              : totalBobot > 100
                ? 'Bobot melebihi 100%. Kurangi bobot pada salah satu indikator.'
                : `Tersisa ${100 - totalBobot}% bobot yang belum dialokasikan.`}
          </p>
        </div>
      </div>

      {/* KPI Structured Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {employeeKpis.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Belum ada KPI yang ditugaskan untuk {currentEmployee?.nama} pada{' '}
              {periode}.
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={openAddKpiModal}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Tambah KPI Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">KPI</th>
                  <th className="py-3 px-4">Sasaran Indikator</th>
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4 text-right">Bobot</th>
                  <th className="py-3 px-4">Status & Skor</th>
                  <th className="py-3 px-5 text-right">Tombol Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {employeeKpis.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/70 transition-colors align-top"
                  >
                    <td className="py-4 px-5 min-w-[220px]">
                      <p className="font-semibold text-slate-900">{item.kpi}</p>
                      {item.realisasi ? (
                        <p className="mt-1 text-xs text-blue-800 line-clamp-2">
                          Realisasi: {item.realisasi}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-slate-400">
                          Belum ada laporan realisasi
                        </p>
                      )}
                      {item.tautanDokumentasi && (
                        <a
                          href={item.tautanDokumentasi}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline break-all"
                        >
                          Lampiran Dokumentasi
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-600 min-w-[220px] max-w-[280px] leading-relaxed">
                      {item.sasaranIndikator}
                    </td>
                    <td className="py-4 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.jenis}
                    </td>
                    <td className="py-4 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {item.target}
                    </td>
                    <td className="py-4 px-4 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {item.bobot}%
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusText status={item.statusPenilaian} />
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        {item.skor !== null
                          ? `Skor ${item.skor} (${calculateWeightedScore(
                              item.skor,
                              item.bobot,
                            ).toFixed(2)})`
                          : 'Belum dinilai'}
                      </p>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openRealisasiModal(item)}
                          title="Lihat Detail / Input Realisasi"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-800 bg-sky-50 hover:bg-sky-100 rounded-md transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {canEditRealisasi ? 'Input Realisasi' : 'Detail'}
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditKpiModal(item)}
                              title="Edit KPI"
                              className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              title="Hapus KPI"
                              className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </>
      )}

      {/* Modal Add / Edit KPI (Admin) */}
      <Modal
        isOpen={isKpiModalOpen}
        onClose={() => setIsKpiModalOpen(false)}
        title={editingKpi ? 'Edit Penugasan KPI' : 'Tugaskan KPI Baru'}
        subtitle={`Periode: ${periode}`}
      >
        <form onSubmit={handleSaveKpi} className="space-y-4">
          {kpiError && (
            <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
              {kpiError}
            </div>
          )}

          {!editingKpi && (
            <div className="space-y-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setAssignMode('single')}
                  className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors ${
                    assignMode === 'single'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pegawai Tertentu
                </button>
                <button
                  type="button"
                  onClick={() => setAssignMode('group')}
                  className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors ${
                    assignMode === 'group'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Berdasarkan Kelompok Pegawai
                </button>
              </div>

              {assignMode === 'single' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pegawai Penerima Tugas
                  </label>
                  <select
                    value={kpiForm.employeeId}
                    onChange={(e) =>
                      setKpiForm({ ...kpiForm, employeeId: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-700"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.nama} ({emp.jabatan})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kelompok Jenis Pegawai
                  </label>
                  <select
                    value={targetGroup}
                    onChange={(e) =>
                      setTargetGroup(e.target.value as JenisPegawai)
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-700"
                  >
                    {JENIS_PEGAWAI_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g} (
                        {employees.filter((emp) => emp.jenisPegawai === g).length}{' '}
                        pegawai)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              KPI (Key Performance Indicator){' '}
              <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={kpiForm.kpi}
              onChange={(e) => setKpiForm({ ...kpiForm, kpi: e.target.value })}
              placeholder="Contoh: Pencapaian Target Setoran Hafalan Santri"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Sasaran Indikator <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={2}
              required
              value={kpiForm.sasaranIndikator}
              onChange={(e) =>
                setKpiForm({ ...kpiForm, sasaranIndikator: e.target.value })
              }
              placeholder="Jelaskan tolok ukur keberhasilan indikator ini..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jenis KPI
              </label>
              <select
                value={kpiForm.jenis}
                onChange={(e) =>
                  setKpiForm({ ...kpiForm, jenis: e.target.value as KpiJenis })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-700"
              >
                {KPI_JENIS_OPTIONS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={kpiForm.target}
                onChange={(e) =>
                  setKpiForm({ ...kpiForm, target: e.target.value })
                }
                placeholder='Contoh: "100%" atau "30 Santri"'
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Bobot (%) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={kpiForm.bobot}
                onChange={(e) =>
                  setKpiForm({ ...kpiForm, bobot: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsKpiModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
            >
              {editingKpi ? 'Simpan Perubahan' : 'Tugaskan KPI'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail & Input Realisasi */}
      <Modal
        isOpen={Boolean(realisasiTarget)}
        onClose={() => setRealisasiTarget(null)}
        title="Detail KPI & Laporan Realisasi"
        subtitle={realisasiTarget?.kpi}
      >
        {realisasiTarget && (
          <form onSubmit={handleSaveRealisasi} className="space-y-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-700">
                  Jenis: {realisasiTarget.jenis} · Target:{' '}
                  {realisasiTarget.target}
                </span>
                <span className="font-semibold text-blue-900 tabular-nums">
                  Bobot: {realisasiTarget.bobot}%
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                <span className="font-medium text-slate-700">
                  Sasaran Indikator:
                </span>{' '}
                {realisasiTarget.sasaranIndikator}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Realisasi / Capaian Aktual
              </label>
              <textarea
                rows={3}
                value={realisasiInput}
                onChange={(e) => setRealisasiInput(e.target.value)}
                disabled={!canEditRealisasi}
                placeholder="Tuliskan capaian nyata yang telah dilaksanakan..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Catatan Pegawai / Bukti Pendukung
              </label>
              <textarea
                rows={2}
                value={catatanPegawaiInput}
                onChange={(e) => setCatatanPegawaiInput(e.target.value)}
                disabled={!canEditRealisasi}
                placeholder="Keterangan tambahan atau kendala lapangan..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Lampiran / Tautan Dokumentasi
              </label>
              <input
                type="text"
                value={tautanDokumentasiInput}
                onChange={(e) => setTautanDokumentasiInput(e.target.value)}
                disabled={!canEditRealisasi}
                placeholder="https://drive.google.com/... atau tautan dokumen bukti"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 disabled:bg-slate-50"
              />
              {tautanDokumentasiInput.trim() && (
                <a
                  href={tautanDokumentasiInput.trim()}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:underline break-all"
                >
                  Buka Tautan Dokumentasi
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              )}
            </div>

            {realisasiTarget.catatanPenilai && (
              <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-lg text-xs text-blue-900">
                <p className="font-semibold mb-0.5">
                  Catatan Penilai (Skor: {realisasiTarget.skor ?? '-'}):
                </p>
                <p>{realisasiTarget.catatanPenilai}</p>
              </div>
            )}

            {isViewingOwnKpi && !kpiRuntime.isOpenNow && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Pengisian realisasi sedang {kpiRuntime.badgeLabel.toLowerCase()},
                sehingga kolom realisasi hanya dapat dibaca.
              </p>
            )}

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setRealisasiTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Tutup
              </button>
              {canEditRealisasi && (
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
                >
                  Simpan Realisasi
                </button>
              )}
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteKpi(deleteTarget.id);
        }}
        title="Hapus Penugasan KPI?"
        message={`KPI "${deleteTarget?.kpi}" akan dihapus dari daftar penilaian pegawai pada periode ini.`}
      />

      {/* Modal Copy Tugas KPI Tahun Lalu (Admin) */}
      <Modal
        isOpen={copyModalOpen}
        onClose={() => setCopyModalOpen(false)}
        title="Copy Tugas KPI Tahun Lalu"
        subtitle={`Salin daftar indikator KPI dari periode sebelumnya ke ${periode}`}
        size="xl"
      >
        <form onSubmit={handleConfirmCopyKpi} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sumber Periode Tahun Lalu
              </label>
              <select
                value={copySourcePeriode}
                onChange={(e) => setCopySourcePeriode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-700"
              >
                {pastPeriodOptions.map((p) => {
                  const count = kpis.filter((k) => k.periode === p).length;
                  return (
                    <option key={p} value={p}>
                      {p} ({count} KPI)
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Penyalinan Pegawai
              </label>
              <select
                value={copyScope}
                onChange={(e) =>
                  setCopyScope(e.target.value as 'selected' | 'all')
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-700"
              >
                <option value="selected">
                  Hanya {currentEmployee.nama}
                </option>
                <option value="all">
                  Seluruh Pegawai ({employees.length} orang)
                </option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="w-4 h-4 accent-blue-800 rounded border-slate-300"
            />
            <span>
              Lewati KPI yang sudah ada pada periode {periode} (hindari
              duplikat)
            </span>
          </label>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Pratinjau KPI yang Akan Disalin</span>
              <span className="tabular-nums text-blue-800">
                {copyCandidates.length} indikator siap disalin
              </span>
            </div>

            {copyCandidates.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Tidak ada KPI yang tersedia untuk disalin dari{' '}
                <strong>{copySourcePeriode}</strong> (atau seluruh KPI sudah
                ada di {periode}).
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {copyCandidates.map((item) => {
                  const emp = employees.find((e) => e.id === item.employeeId);
                  return (
                    <div
                      key={item.id}
                      className="px-4 py-3 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">
                          {item.kpi}
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          {emp?.nama} · {item.jenis} · Target: {item.target}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-blue-900 shrink-0 tabular-nums">
                        {item.bobot}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setCopyModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={copyCandidates.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              <Copy className="w-4 h-4" />
              Salin {copyCandidates.length} Tugas KPI
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
