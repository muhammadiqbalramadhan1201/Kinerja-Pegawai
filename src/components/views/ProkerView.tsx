import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Info,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Employee,
  KpiItem,
  ProkerItem,
  ProkerStatus,
  SubmissionWindowSchedule,
  SubmissionWindows,
  UserRole,
} from '../../types';
import {
  formatDateTimeIndo,
  formatHoursCountdown,
  formatTanggalIndo,
  getWindowRuntimeStatus,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { StatusText } from '../ui/StatusText';
import { WindowStatusBadge } from '../ui/WindowStatusBadge';

interface ProkerViewProps {
  role: UserRole;
  activeEmployee: Employee;
  periode: string;
  employees: Employee[];
  kpis: KpiItem[];
  prokers: ProkerItem[];
  submissionWindows: SubmissionWindows;
  onUpdateSubmissionWindow: (
    key: keyof SubmissionWindows,
    patch: Partial<SubmissionWindowSchedule>,
  ) => void;
  onAddProker: (data: Omit<ProkerItem, 'id' | 'createdAt'>) => void;
  onUpdateProker: (id: string, data: Partial<Omit<ProkerItem, 'id'>>) => void;
  onDeleteProker: (id: string) => void;
}

export function ProkerView({
  role,
  activeEmployee,
  periode,
  employees,
  kpis,
  prokers,
  submissionWindows,
  onUpdateSubmissionWindow,
  onAddProker,
  onUpdateProker,
  onDeleteProker,
}: ProkerViewProps) {
  const isPenilaiPegawai = role === 'Pegawai' && activeEmployee.isPenilai;
  const [pegawaiScope, setPegawaiScope] = useState<'saya' | 'review'>('saya');
  const [filterEmployee, setFilterEmployee] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const isFillingOwn =
    role === 'Pegawai' && (!isPenilaiPegawai || pegawaiScope === 'saya');
  const isReviewingOthers = isPenilaiPegawai && pegawaiScope === 'review';

  const prokerRuntime = getWindowRuntimeStatus(submissionWindows.proker, nowMs);
  const isProkerOpen = prokerRuntime.isOpenNow;

  const [prokerModalOpen, setProkerModalOpen] = useState(false);
  const [editingProker, setEditingProker] = useState<ProkerItem | null>(null);
  const [prokerForm, setProkerForm] = useState({
    kpiId: '',
    namaProgram: '',
    tujuan: '',
    waktuPelaksanaan: '',
    kebutuhan: '',
    targetOutput: '',
    status: 'Diajukan' as ProkerStatus,
  });

  const [reviewProkerTarget, setReviewProkerTarget] =
    useState<ProkerItem | null>(null);
  const [reviewProkerStatus, setReviewProkerStatus] =
    useState<ProkerStatus>('Disetujui');
  const [reviewProkerNote, setReviewProkerNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<ProkerItem | null>(null);

  const assignedTargetIds = activeEmployee.penilaiTargetIds ?? [];

  const visibleProkers = useMemo(() => {
    return prokers.filter((p) => {
      if (p.periode !== periode) return false;
      if (isFillingOwn && p.employeeId !== activeEmployee.id) return false;
      if (
        isReviewingOthers &&
        (p.employeeId === activeEmployee.id ||
          !assignedTargetIds.includes(p.employeeId))
      ) {
        return false;
      }
      if (
        !isFillingOwn &&
        filterEmployee !== 'Semua' &&
        p.employeeId !== filterEmployee
      ) {
        return false;
      }
      if (filterStatus !== 'Semua' && p.status !== filterStatus) return false;
      return true;
    });
  }, [
    prokers,
    periode,
    isFillingOwn,
    isReviewingOthers,
    assignedTargetIds,
    activeEmployee.id,
    filterEmployee,
    filterStatus,
  ]);

  const myKpisForForm = kpis.filter(
    (k) => k.employeeId === activeEmployee.id && k.periode === periode,
  );

  const openCreateProker = () => {
    setEditingProker(null);
    setProkerForm({
      kpiId: '',
      namaProgram: '',
      tujuan: '',
      waktuPelaksanaan: '',
      kebutuhan: '',
      targetOutput: '',
      status: 'Diajukan',
    });
    setProkerModalOpen(true);
  };

  const openEditProker = (item: ProkerItem) => {
    setEditingProker(item);
    setProkerForm({
      kpiId: item.kpiId ?? '',
      namaProgram: item.namaProgram,
      tujuan: item.tujuan,
      waktuPelaksanaan: item.waktuPelaksanaan,
      kebutuhan: item.kebutuhan,
      targetOutput: item.targetOutput,
      status: item.status === 'Perlu Revisi' ? 'Diajukan' : item.status,
    });
    setProkerModalOpen(true);
  };

  const handleSaveProker = (
    e: React.FormEvent,
    submitStatus: ProkerStatus,
  ) => {
    e.preventDefault();
    if (!prokerForm.namaProgram.trim() || !prokerForm.tujuan.trim()) return;
    if (editingProker) {
      onUpdateProker(editingProker.id, {
        ...prokerForm,
        kpiId: prokerForm.kpiId || undefined,
        status: submitStatus,
      });
    } else {
      onAddProker({
        ...prokerForm,
        employeeId: activeEmployee.id,
        kpiId: prokerForm.kpiId || undefined,
        periode,
        status: submitStatus,
        catatanReview: '',
      });
    }
    setProkerModalOpen(false);
  };

  const openReviewProker = (item: ProkerItem) => {
    setReviewProkerTarget(item);
    setReviewProkerStatus(
      item.status === 'Perlu Revisi' ? 'Perlu Revisi' : 'Disetujui',
    );
    setReviewProkerNote(item.catatanReview);
  };

  const handleSubmitReviewProker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewProkerTarget) return;
    onUpdateProker(reviewProkerTarget.id, {
      status: reviewProkerStatus,
      catatanReview: reviewProkerNote.trim(),
    });
    setReviewProkerTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Admin'
              ? 'Monitoring Program Kerja Pegawai'
              : 'Program Kerja (Proker)'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {role === 'Admin'
              ? `Pemantauan status Program Kerja yang diisi oleh pegawai · ${periode}`
              : isReviewingOthers
                ? `Tinjau dan setujui Program Kerja yang diajukan oleh pegawai · ${periode}`
                : `Isi dan ajukan rencana Program Kerja Anda · ${periode}`}
          </p>
        </div>

        {isFillingOwn && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={!isProkerOpen}
              onClick={openCreateProker}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              Buat Program Kerja
            </button>
          </div>
        )}

        {role === 'Admin' && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isProkerOpen) {
                  onUpdateSubmissionWindow('proker', { isOpen: false });
                } else {
                  const now = new Date();
                  const nextWeek = new Date(now.getTime() + 7 * 86400000);
                  const toLocal = (d: Date) =>
                    new Date(d.getTime() - d.getTimezoneOffset() * 60000)
                      .toISOString()
                      .slice(0, 16);
                  const endMs = new Date(
                    submissionWindows.proker.endAt,
                  ).getTime();
                  onUpdateSubmissionWindow('proker', {
                    isOpen: true,
                    startAt: toLocal(now),
                    endAt:
                      !Number.isNaN(endMs) && endMs > now.getTime()
                        ? submissionWindows.proker.endAt
                        : toLocal(nextWeek),
                  });
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
            >
              {isProkerOpen
                ? 'Tutup Pengisian Proker'
                : 'Buka Pengisian Proker'}
            </button>
          </div>
        )}
      </div>

      {/* Admin Policy Banner */}
      {role === 'Admin' && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-blue-800 shrink-0" />
            <span>
              Pengisian Program Kerja dilakukan oleh <strong>Pegawai</strong> ·
              Jadwal:{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.proker.startAt)} s/d{' '}
                {formatDateTimeIndo(submissionWindows.proker.endAt)}
              </strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="font-semibold text-slate-700">Status:</span>
            {isProkerOpen ? (
              <WindowStatusBadge>
                Sedang Dibuka · Kurang{' '}
                {formatHoursCountdown(prokerRuntime.msToClose)} lagi ditutup
              </WindowStatusBadge>
            ) : prokerRuntime.state === 'upcoming' ? (
              <WindowStatusBadge>
                Menunggu Dibuka · Kurang{' '}
                {formatHoursCountdown(prokerRuntime.msToOpen)} lagi dibuka
              </WindowStatusBadge>
            ) : (
              <WindowStatusBadge>{prokerRuntime.badgeLabel}</WindowStatusBadge>
            )}
          </div>
        </div>
      )}

      {/* Pegawai Schedule / Closed Notice */}
      {isFillingOwn && !isProkerOpen && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs font-medium text-amber-900">
          <Lock className="w-4 h-4 shrink-0" />
          <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
            {prokerRuntime.state === 'upcoming' ? (
              <>
                <WindowStatusBadge>Menunggu Dibuka</WindowStatusBadge>
                <span>
                  Pengisian Program Kerja (Proker) dijadwalkan pada{' '}
                  <strong>
                    {formatDateTimeIndo(submissionWindows.proker.startAt)}
                  </strong>{' '}
                  s/d{' '}
                  <strong>
                    {formatDateTimeIndo(submissionWindows.proker.endAt)}
                  </strong>
                </span>
                <WindowStatusBadge>
                  Kurang {formatHoursCountdown(prokerRuntime.msToOpen)} lagi
                  dibuka
                </WindowStatusBadge>
                <WindowStatusBadge>
                  Kurang {formatHoursCountdown(prokerRuntime.msToClose)} lagi
                  ditutup
                </WindowStatusBadge>
              </>
            ) : (
              <>
                <WindowStatusBadge>
                  {prokerRuntime.badgeLabel}
                </WindowStatusBadge>
                <span>
                  Periode pengisian Program Kerja (Proker) saat ini sedang
                  ditutup. Hubungi Admin apabila perlu membuka pengisian
                  kembali.
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {isFillingOwn && isProkerOpen && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2.5">
            <WindowStatusBadge>Sedang Dibuka</WindowStatusBadge>
            <span>
              Periode Program Kerja dibuka:{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.proker.startAt)}
              </strong>{' '}
              s/d{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.proker.endAt)}
              </strong>
            </span>
          </div>
          <WindowStatusBadge>
            Kurang {formatHoursCountdown(prokerRuntime.msToClose)} lagi ditutup
          </WindowStatusBadge>
        </div>
      )}

      {/* Scope Switcher for Pegawai who is also designated as Penilai */}
      {isPenilaiPegawai && (
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => {
              setPegawaiScope('saya');
              setFilterEmployee('Semua');
            }}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              pegawaiScope === 'saya'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Proker Saya (Isi & Ajukan)
          </button>
          <button
            type="button"
            onClick={() => {
              setPegawaiScope('review');
              setFilterEmployee('Semua');
            }}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              pegawaiScope === 'review'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Review Proker Pegawai (Peran Penilai)
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-700">
          Menampilkan {visibleProkers.length} Program Kerja · {periode}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {!isFillingOwn && (
            <select
              aria-label="Filter Pegawai"
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
            >
              <option value="Semua">Semua Pegawai</option>
              {employees
                .filter(
                  (emp) =>
                    !isReviewingOthers ||
                    (emp.id !== activeEmployee.id &&
                      assignedTargetIds.includes(emp.id)),
                )
                .map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nama}
                  </option>
                ))}
            </select>
          )}

          <select
            aria-label="Filter Status Proker"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
          >
            <option value="Semua">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Diajukan">Diajukan</option>
            <option value="Disetujui">Disetujui</option>
            <option value="Perlu Revisi">Perlu Revisi</option>
          </select>
        </div>
      </div>

      {/* Proker List */}
      {visibleProkers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada Program Kerja pada filter yang dipilih.
          </p>
          {isFillingOwn && isProkerOpen && (
            <p className="mt-1 text-xs text-slate-500">
              Klik tombol "Buat Program Kerja" untuk mengisi dan mengajukan
              rencana kegiatan Anda.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {visibleProkers.map((item) => {
            const owner = employees.find((e) => e.id === item.employeeId);
            const linkedKpi = kpis.find((k) => k.id === item.kpiId);
            const canPegawaiEdit =
              isFillingOwn &&
              isProkerOpen &&
              item.employeeId === activeEmployee.id &&
              item.status !== 'Disetujui';

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {owner?.nama} · {owner?.jabatan} · Dibuat{' '}
                      {formatTanggalIndo(item.createdAt)}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-900">
                      {item.namaProgram}
                    </h2>
                    {linkedKpi && (
                      <p className="mt-1 text-xs text-blue-800">
                        Terhubung ke KPI: {linkedKpi.kpi}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusText status={item.status} />
                    {isReviewingOthers && (
                      <button
                        type="button"
                        onClick={() => openReviewProker(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Review Proker
                      </button>
                    )}
                    {canPegawaiEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditProker(item)}
                          title="Edit Proker"
                          className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-slate-100 rounded-md"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Hapus Proker"
                          className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
                  <div className="md:col-span-2">
                    <p className="text-xs font-medium text-slate-500">
                      Tujuan Program
                    </p>
                    <p className="mt-1 text-slate-700 leading-relaxed">
                      {item.tujuan}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Waktu Pelaksanaan
                    </p>
                    <p className="mt-1 font-medium text-slate-900">
                      {item.waktuPelaksanaan}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Target Output
                    </p>
                    <p className="mt-1 text-slate-700">{item.targetOutput}</p>
                    {item.kebutuhan && (
                      <>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                          Kebutuhan Sarana
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {item.kebutuhan}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {item.catatanReview && (
                  <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">
                      Catatan Review Penilai:{' '}
                    </span>
                    {item.catatanReview}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Create / Edit Proker */}
      <Modal
        isOpen={prokerModalOpen}
        onClose={() => setProkerModalOpen(false)}
        title={editingProker ? 'Edit Program Kerja' : 'Ajukan Program Kerja'}
        subtitle={`Pelapor: ${activeEmployee.nama} · ${periode}`}
        size="xl"
      >
        <form
          onSubmit={(e) => handleSaveProker(e, 'Diajukan')}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Program Kerja <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={prokerForm.namaProgram}
                onChange={(e) =>
                  setProkerForm({ ...prokerForm, namaProgram: e.target.value })
                }
                placeholder="Contoh: Dauroh Tahsin & Tasmi' Santri"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Keterkaitan KPI Saya (Opsional)
              </label>
              <select
                value={prokerForm.kpiId}
                onChange={(e) =>
                  setProkerForm({ ...prokerForm, kpiId: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">-- Tidak terhubung KPI spesifik --</option>
                {myKpisForForm.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.kpi}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tujuan Program <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={2}
              required
              value={prokerForm.tujuan}
              onChange={(e) =>
                setProkerForm({ ...prokerForm, tujuan: e.target.value })
              }
              placeholder="Jelaskan maksud dan tujuan program kerja ini..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Waktu Pelaksanaan <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={prokerForm.waktuPelaksanaan}
                onChange={(e) =>
                  setProkerForm({
                    ...prokerForm,
                    waktuPelaksanaan: e.target.value,
                  })
                }
                placeholder="Contoh: 12–14 Desember 2026"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Output <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={prokerForm.targetOutput}
                onChange={(e) =>
                  setProkerForm({ ...prokerForm, targetOutput: e.target.value })
                }
                placeholder="Contoh: 25 santri lulus ujian tasmi'"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kebutuhan Sarana & Prasarana (Non-Anggaran)
            </label>
            <input
              type="text"
              value={prokerForm.kebutuhan}
              onChange={(e) =>
                setProkerForm({ ...prokerForm, kebutuhan: e.target.value })
              }
              placeholder="Contoh: Aula, proyektor, sertifikat (pengajuan dana diisi di menu RAB)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setProkerModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={(e) => handleSaveProker(e, 'Draft')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              Simpan sebagai Draft
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
            >
              Ajukan Program Kerja
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Proker Modal (Penilai Pegawai) */}
      <Modal
        isOpen={Boolean(reviewProkerTarget)}
        onClose={() => setReviewProkerTarget(null)}
        title="Review Program Kerja"
        subtitle={reviewProkerTarget?.namaProgram}
      >
        <form onSubmit={handleSubmitReviewProker} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Keputusan Review
            </label>
            <select
              value={reviewProkerStatus}
              onChange={(e) =>
                setReviewProkerStatus(e.target.value as ProkerStatus)
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Disetujui">Disetujui</option>
              <option value="Perlu Revisi">Perlu Revisi</option>
              <option value="Diajukan">Tetap Diajukan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Review / Arahan
            </label>
            <textarea
              rows={3}
              value={reviewProkerNote}
              onChange={(e) => setReviewProkerNote(e.target.value)}
              placeholder="Berikan catatan persetujuan atau poin revisi yang diperlukan..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setReviewProkerTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
            >
              Simpan Keputusan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteProker(deleteTarget.id);
        }}
        title="Hapus Program Kerja?"
        message={`Program Kerja "${deleteTarget?.namaProgram}" akan dihapus secara permanen.`}
      />
    </div>
  );
}
