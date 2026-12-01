import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Info,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Employee,
  LpjItem,
  LpjStatus,
  ProkerItem,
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

interface LpjViewProps {
  role: UserRole;
  activeEmployee: Employee;
  periode: string;
  employees: Employee[];
  prokers: ProkerItem[];
  lpjs: LpjItem[];
  submissionWindows: SubmissionWindows;
  onUpdateSubmissionWindow: (
    key: keyof SubmissionWindows,
    patch: Partial<SubmissionWindowSchedule>,
  ) => void;
  onAddLpj: (data: Omit<LpjItem, 'id' | 'submittedAt'>) => void;
  onUpdateLpj: (id: string, data: Partial<Omit<LpjItem, 'id'>>) => void;
  onDeleteLpj: (id: string) => void;
}

export function LpjView({
  role,
  activeEmployee,
  periode,
  employees,
  prokers,
  lpjs,
  submissionWindows,
  onUpdateSubmissionWindow,
  onAddLpj,
  onUpdateLpj,
  onDeleteLpj,
}: LpjViewProps) {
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

  const lpjRuntime = getWindowRuntimeStatus(submissionWindows.lpj, nowMs);
  const isLpjOpen = lpjRuntime.isOpenNow;

  const [lpjModalOpen, setLpjModalOpen] = useState(false);
  const [editingLpj, setEditingLpj] = useState<LpjItem | null>(null);
  const [lpjForm, setLpjForm] = useState({
    prokerId: '',
    namaKegiatan: '',
    ringkasanPelaksanaan: '',
    realisasiTarget: '',
    kendalaSolusi: '',
    tautanDokumentasi: '',
    status: 'Diajukan' as LpjStatus,
  });

  const [reviewLpjTarget, setReviewLpjTarget] = useState<LpjItem | null>(null);
  const [reviewLpjStatus, setReviewLpjStatus] =
    useState<LpjStatus>('Terverifikasi');
  const [reviewLpjScore, setReviewLpjScore] = useState<string>('90');
  const [reviewLpjNote, setReviewLpjNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<LpjItem | null>(null);

  const assignedTargetIds = activeEmployee.penilaiTargetIds ?? [];

  const visibleLpjs = useMemo(() => {
    return lpjs.filter((l) => {
      if (l.periode !== periode) return false;
      if (isFillingOwn && l.employeeId !== activeEmployee.id) return false;
      if (
        isReviewingOthers &&
        (l.employeeId === activeEmployee.id ||
          !assignedTargetIds.includes(l.employeeId))
      ) {
        return false;
      }
      if (
        !isFillingOwn &&
        filterEmployee !== 'Semua' &&
        l.employeeId !== filterEmployee
      ) {
        return false;
      }
      if (filterStatus !== 'Semua' && l.status !== filterStatus) return false;
      return true;
    });
  }, [
    lpjs,
    periode,
    isFillingOwn,
    isReviewingOthers,
    assignedTargetIds,
    activeEmployee.id,
    filterEmployee,
    filterStatus,
  ]);

  const myProkersForLpj = prokers.filter(
    (p) => p.employeeId === activeEmployee.id && p.periode === periode,
  );

  const openCreateLpj = () => {
    setEditingLpj(null);
    setLpjForm({
      prokerId: '',
      namaKegiatan: '',
      ringkasanPelaksanaan: '',
      realisasiTarget: '',
      kendalaSolusi: '',
      tautanDokumentasi: '',
      status: 'Diajukan',
    });
    setLpjModalOpen(true);
  };

  const openEditLpj = (item: LpjItem) => {
    setEditingLpj(item);
    setLpjForm({
      prokerId: item.prokerId ?? '',
      namaKegiatan: item.namaKegiatan,
      ringkasanPelaksanaan: item.ringkasanPelaksanaan,
      realisasiTarget: item.realisasiTarget,
      kendalaSolusi: item.kendalaSolusi,
      tautanDokumentasi: item.tautanDokumentasi,
      status: item.status === 'Perlu Revisi' ? 'Diajukan' : item.status,
    });
    setLpjModalOpen(true);
  };

  const handleSaveLpj = (e: React.FormEvent, submitStatus: LpjStatus) => {
    e.preventDefault();
    if (
      !lpjForm.namaKegiatan.trim() ||
      !lpjForm.ringkasanPelaksanaan.trim()
    ) {
      return;
    }
    if (editingLpj) {
      onUpdateLpj(editingLpj.id, {
        ...lpjForm,
        prokerId: lpjForm.prokerId || undefined,
        status: submitStatus,
      });
    } else {
      onAddLpj({
        ...lpjForm,
        employeeId: activeEmployee.id,
        prokerId: lpjForm.prokerId || undefined,
        periode,
        status: submitStatus,
        skorLpj: null,
        catatanReview: '',
      });
    }
    setLpjModalOpen(false);
  };

  const openReviewLpj = (item: LpjItem) => {
    setReviewLpjTarget(item);
    setReviewLpjStatus(
      item.status === 'Perlu Revisi' ? 'Perlu Revisi' : 'Terverifikasi',
    );
    setReviewLpjScore(item.skorLpj !== null ? String(item.skorLpj) : '90');
    setReviewLpjNote(item.catatanReview);
  };

  const handleSubmitReviewLpj = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewLpjTarget) return;
    const parsedScore =
      reviewLpjScore.trim() === ''
        ? null
        : Math.max(0, Math.min(100, Number(reviewLpjScore)));
    onUpdateLpj(reviewLpjTarget.id, {
      status: reviewLpjStatus,
      skorLpj: parsedScore,
      catatanReview: reviewLpjNote.trim(),
    });
    setReviewLpjTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Admin'
              ? 'Monitoring LPJ Pegawai'
              : 'Laporan Pertanggungjawaban (LPJ)'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {role === 'Admin'
              ? `Pemantauan status LPJ kegiatan yang diserahkan pegawai · ${periode}`
              : isReviewingOthers
                ? `Tinjau, verifikasi, dan beri nilai LPJ kegiatan pegawai · ${periode}`
                : `Isi dan ajukan Laporan Pertanggungjawaban kegiatan Anda · ${periode}`}
          </p>
        </div>

        {isFillingOwn && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={!isLpjOpen}
              onClick={openCreateLpj}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              Buat LPJ Kegiatan
            </button>
          </div>
        )}

        {role === 'Admin' && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isLpjOpen) {
                  onUpdateSubmissionWindow('lpj', { isOpen: false });
                } else {
                  const now = new Date();
                  const nextWeek = new Date(now.getTime() + 7 * 86400000);
                  const toLocal = (d: Date) =>
                    new Date(d.getTime() - d.getTimezoneOffset() * 60000)
                      .toISOString()
                      .slice(0, 16);
                  const endMs = new Date(
                    submissionWindows.lpj.endAt,
                  ).getTime();
                  onUpdateSubmissionWindow('lpj', {
                    isOpen: true,
                    startAt: toLocal(now),
                    endAt:
                      !Number.isNaN(endMs) && endMs > now.getTime()
                        ? submissionWindows.lpj.endAt
                        : toLocal(nextWeek),
                  });
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
            >
              {isLpjOpen ? 'Tutup Pengisian LPJ' : 'Buka Pengisian LPJ'}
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
              Pengisian LPJ dilakukan oleh <strong>Pegawai</strong> · Jadwal:{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.lpj.startAt)} s/d{' '}
                {formatDateTimeIndo(submissionWindows.lpj.endAt)}
              </strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="font-semibold text-slate-700">Status:</span>
            {isLpjOpen ? (
              <WindowStatusBadge>
                Sedang Dibuka · Kurang{' '}
                {formatHoursCountdown(lpjRuntime.msToClose)} lagi ditutup
              </WindowStatusBadge>
            ) : lpjRuntime.state === 'upcoming' ? (
              <WindowStatusBadge>
                Menunggu Dibuka · Kurang{' '}
                {formatHoursCountdown(lpjRuntime.msToOpen)} lagi dibuka
              </WindowStatusBadge>
            ) : (
              <WindowStatusBadge>{lpjRuntime.badgeLabel}</WindowStatusBadge>
            )}
          </div>
        </div>
      )}

      {/* Pegawai Schedule / Closed Notice */}
      {isFillingOwn && !isLpjOpen && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs font-medium text-amber-900">
          <Lock className="w-4 h-4 shrink-0" />
          <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
            {lpjRuntime.state === 'upcoming' ? (
              <>
                <WindowStatusBadge>Menunggu Dibuka</WindowStatusBadge>
                <span>
                  Pengisian LPJ dijadwalkan pada{' '}
                  <strong>
                    {formatDateTimeIndo(submissionWindows.lpj.startAt)}
                  </strong>{' '}
                  s/d{' '}
                  <strong>
                    {formatDateTimeIndo(submissionWindows.lpj.endAt)}
                  </strong>
                </span>
                <WindowStatusBadge>
                  Kurang {formatHoursCountdown(lpjRuntime.msToOpen)} lagi dibuka
                </WindowStatusBadge>
                <WindowStatusBadge>
                  Kurang {formatHoursCountdown(lpjRuntime.msToClose)} lagi
                  ditutup
                </WindowStatusBadge>
              </>
            ) : (
              <>
                <WindowStatusBadge>{lpjRuntime.badgeLabel}</WindowStatusBadge>
                <span>
                  Periode pengisian LPJ saat ini sedang ditutup. Hubungi Admin
                  apabila perlu membuka pengisian kembali.
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {isFillingOwn && isLpjOpen && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2.5">
            <WindowStatusBadge>Sedang Dibuka</WindowStatusBadge>
            <span>
              Periode LPJ dibuka:{' '}
              <strong>
                {formatDateTimeIndo(submissionWindows.lpj.startAt)}
              </strong>{' '}
              s/d{' '}
              <strong>{formatDateTimeIndo(submissionWindows.lpj.endAt)}</strong>
            </span>
          </div>
          <WindowStatusBadge>
            Kurang {formatHoursCountdown(lpjRuntime.msToClose)} lagi ditutup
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
            LPJ Saya (Isi & Ajukan)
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
            Verifikasi LPJ Pegawai (Peran Penilai)
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-700">
          Menampilkan {visibleLpjs.length} Laporan Pertanggungjawaban (LPJ) ·{' '}
          {periode}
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
            aria-label="Filter Status LPJ"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
          >
            <option value="Semua">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Diajukan">Diajukan</option>
            <option value="Terverifikasi">Terverifikasi</option>
            <option value="Perlu Revisi">Perlu Revisi</option>
          </select>
        </div>
      </div>

      {/* LPJ List */}
      {visibleLpjs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada Laporan Pertanggungjawaban (LPJ) pada filter yang dipilih.
          </p>
          {isFillingOwn && isLpjOpen && (
            <p className="mt-1 text-xs text-slate-500">
              Setelah kegiatan selesai dilaksanakan, klik "Buat LPJ Kegiatan"
              untuk melaporkan realisasi target dan dokumentasi Anda.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {visibleLpjs.map((item) => {
            const owner = employees.find((e) => e.id === item.employeeId);
            const linkedProker = prokers.find((p) => p.id === item.prokerId);
            const canPegawaiEdit =
              isFillingOwn &&
              isLpjOpen &&
              item.employeeId === activeEmployee.id &&
              item.status !== 'Terverifikasi';

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {owner?.nama} · {owner?.jabatan} · Diserahkan{' '}
                      {formatTanggalIndo(item.submittedAt)}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-900">
                      {item.namaKegiatan}
                    </h2>
                    {linkedProker && (
                      <p className="mt-1 text-xs text-blue-800">
                        Terkait Proker: {linkedProker.namaProgram}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {item.skorLpj !== null && (
                      <span className="text-xs font-semibold text-slate-800 tabular-nums">
                        Skor LPJ: {item.skorLpj}/100
                      </span>
                    )}
                    <StatusText status={item.status} />
                    {isReviewingOthers && (
                      <button
                        type="button"
                        onClick={() => openReviewLpj(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Verifikasi & Nilai LPJ
                      </button>
                    )}
                    {canPegawaiEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditLpj(item)}
                          title="Edit LPJ"
                          className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-slate-100 rounded-md"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Hapus LPJ"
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
                      Ringkasan Pelaksanaan
                    </p>
                    <p className="mt-1 text-slate-700 leading-relaxed">
                      {item.ringkasanPelaksanaan}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Realisasi Target
                    </p>
                    <p className="mt-1 text-slate-800">
                      {item.realisasiTarget}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Kendala & Solusi
                    </p>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {item.kendalaSolusi || '-'}
                    </p>
                    {item.tautanDokumentasi && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-slate-500">
                          Lampiran / Dokumentasi
                        </p>
                        <a
                          href={item.tautanDokumentasi}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-800 hover:underline break-all"
                        >
                          Buka Tautan
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {item.catatanReview && (
                  <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">
                      Catatan Verifikator:{' '}
                    </span>
                    {item.catatanReview}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Create / Edit LPJ */}
      <Modal
        isOpen={lpjModalOpen}
        onClose={() => setLpjModalOpen(false)}
        title={
          editingLpj
            ? 'Edit Laporan Pertanggungjawaban (LPJ)'
            : 'Buat Laporan Pertanggungjawaban (LPJ)'
        }
        subtitle={`Pelapor: ${activeEmployee.nama} · ${periode}`}
        size="xl"
      >
        <form
          onSubmit={(e) => handleSaveLpj(e, 'Diajukan')}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Referensi Program Kerja Saya (Opsional)
              </label>
              <select
                value={lpjForm.prokerId}
                onChange={(e) => {
                  const chosen = myProkersForLpj.find(
                    (p) => p.id === e.target.value,
                  );
                  setLpjForm({
                    ...lpjForm,
                    prokerId: e.target.value,
                    namaKegiatan:
                      chosen && !lpjForm.namaKegiatan
                        ? `LPJ ${chosen.namaProgram}`
                        : lpjForm.namaKegiatan,
                  });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">-- Kegiatan insidental / mandiri --</option>
                {myProkersForLpj.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.namaProgram} ({p.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kegiatan / LPJ <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={lpjForm.namaKegiatan}
                onChange={(e) =>
                  setLpjForm({ ...lpjForm, namaKegiatan: e.target.value })
                }
                placeholder="Contoh: LPJ Tasmi' Kubro Semester Ganjil"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ringkasan Pelaksanaan <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={lpjForm.ringkasanPelaksanaan}
              onChange={(e) =>
                setLpjForm({
                  ...lpjForm,
                  ringkasanPelaksanaan: e.target.value,
                })
              }
              placeholder="Uraikan kronologi pelaksanaan, jumlah peserta, dan keterlibatan pihak terkait..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Realisasi Target <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={lpjForm.realisasiTarget}
              onChange={(e) =>
                setLpjForm({ ...lpjForm, realisasiTarget: e.target.value })
              }
              placeholder="Contoh: 18 santri tuntas tasmi' 5 juz"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kendala & Solusi
            </label>
            <textarea
              rows={2}
              value={lpjForm.kendalaSolusi}
              onChange={(e) =>
                setLpjForm({ ...lpjForm, kendalaSolusi: e.target.value })
              }
              placeholder="Catatan kendala di lapangan dan langkah penyelesaiannya..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Lampiran / Tautan Dokumentasi
            </label>
            <input
              type="url"
              value={lpjForm.tautanDokumentasi}
              onChange={(e) =>
                setLpjForm({ ...lpjForm, tautanDokumentasi: e.target.value })
              }
              placeholder="https://drive.google.com/..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setLpjModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={(e) => handleSaveLpj(e, 'Draft')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              Simpan sebagai Draft
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
            >
              Kirim LPJ
            </button>
          </div>
        </form>
      </Modal>

      {/* Review LPJ Modal (Penilai Pegawai) */}
      <Modal
        isOpen={Boolean(reviewLpjTarget)}
        onClose={() => setReviewLpjTarget(null)}
        title="Verifikasi & Penilaian LPJ"
        subtitle={reviewLpjTarget?.namaKegiatan}
      >
        <form onSubmit={handleSubmitReviewLpj} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status Verifikasi LPJ
              </label>
              <select
                value={reviewLpjStatus}
                onChange={(e) =>
                  setReviewLpjStatus(e.target.value as LpjStatus)
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Terverifikasi">Terverifikasi</option>
                <option value="Perlu Revisi">Perlu Revisi</option>
                <option value="Diajukan">Tetap Diajukan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Skor LPJ (0–100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={reviewLpjScore}
                onChange={(e) => setReviewLpjScore(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Verifikator
            </label>
            <textarea
              rows={3}
              value={reviewLpjNote}
              onChange={(e) => setReviewLpjNote(e.target.value)}
              placeholder="Catatan evaluasi efektivitas kegiatan atau perbaikan LPJ..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setReviewLpjTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
            >
              Simpan Verifikasi
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteLpj(deleteTarget.id);
        }}
        title="Hapus LPJ?"
        message={`LPJ "${deleteTarget?.namaKegiatan}" akan dihapus secara permanen.`}
      />
    </div>
  );
}
