import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Info,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Employee,
  KpiItem,
  LpjItem,
  LpjStatus,
  ProkerItem,
  ProkerStatus,
  UserRole,
} from '../../types';
import { formatRupiah, formatTanggalIndo } from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { StatusText } from '../ui/StatusText';

interface ProkerLpjViewProps {
  role: UserRole;
  activeEmployee: Employee;
  periode: string;
  employees: Employee[];
  kpis: KpiItem[];
  prokers: ProkerItem[];
  lpjs: LpjItem[];
  onAddProker: (data: Omit<ProkerItem, 'id' | 'createdAt'>) => void;
  onUpdateProker: (id: string, data: Partial<Omit<ProkerItem, 'id'>>) => void;
  onDeleteProker: (id: string) => void;
  onAddLpj: (data: Omit<LpjItem, 'id' | 'submittedAt'>) => void;
  onUpdateLpj: (id: string, data: Partial<Omit<LpjItem, 'id'>>) => void;
  onDeleteLpj: (id: string) => void;
}

export function ProkerLpjView({
  role,
  activeEmployee,
  periode,
  employees,
  kpis,
  prokers,
  lpjs,
  onAddProker,
  onUpdateProker,
  onDeleteProker,
  onAddLpj,
  onUpdateLpj,
  onDeleteLpj,
}: ProkerLpjViewProps) {
  const isPenilaiPegawai = role === 'Pegawai' && activeEmployee.isPenilai;
  const [pegawaiScope, setPegawaiScope] = useState<'saya' | 'review'>('saya');
  const [activeTab, setActiveTab] = useState<'proker' | 'lpj'>('proker');
  const [filterEmployee, setFilterEmployee] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');

  // Strict domain rule: ONLY Pegawai fills/edits their own Proker & LPJ
  const isFillingOwn =
    role === 'Pegawai' && (!isPenilaiPegawai || pegawaiScope === 'saya');
  const isReviewingOthers =
    isPenilaiPegawai && pegawaiScope === 'review';

  // Proker Form Modal (strictly for activeEmployee)
  const [prokerModalOpen, setProkerModalOpen] = useState(false);
  const [editingProker, setEditingProker] = useState<ProkerItem | null>(null);
  const [prokerForm, setProkerForm] = useState({
    kpiId: '',
    namaProgram: '',
    tujuan: '',
    waktuPelaksanaan: '',
    anggaran: 0,
    kebutuhan: '',
    targetOutput: '',
    status: 'Diajukan' as ProkerStatus,
  });

  // LPJ Form Modal (strictly for activeEmployee)
  const [lpjModalOpen, setLpjModalOpen] = useState(false);
  const [editingLpj, setEditingLpj] = useState<LpjItem | null>(null);
  const [lpjForm, setLpjForm] = useState({
    prokerId: '',
    namaKegiatan: '',
    ringkasanPelaksanaan: '',
    realisasiTarget: '',
    realisasiAnggaran: 0,
    kendalaSolusi: '',
    tautanDokumentasi: '',
    status: 'Diajukan' as LpjStatus,
  });

  // Review Modals (for Pegawai designated as Penilai)
  const [reviewProkerTarget, setReviewProkerTarget] =
    useState<ProkerItem | null>(null);
  const [reviewProkerStatus, setReviewProkerStatus] =
    useState<ProkerStatus>('Disetujui');
  const [reviewProkerNote, setReviewProkerNote] = useState('');

  const [reviewLpjTarget, setReviewLpjTarget] = useState<LpjItem | null>(null);
  const [reviewLpjStatus, setReviewLpjStatus] =
    useState<LpjStatus>('Terverifikasi');
  const [reviewLpjScore, setReviewLpjScore] = useState<string>('90');
  const [reviewLpjNote, setReviewLpjNote] = useState('');

  // Delete confirmation
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'proker' | 'lpj';
    id: string;
    title: string;
  } | null>(null);

  const visibleProkers = useMemo(() => {
    return prokers.filter((p) => {
      if (p.periode !== periode) return false;
      if (isFillingOwn && p.employeeId !== activeEmployee.id) return false;
      if (isReviewingOthers && p.employeeId === activeEmployee.id) return false;
      if (!isFillingOwn && filterEmployee !== 'Semua' && p.employeeId !== filterEmployee) {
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
    activeEmployee.id,
    filterEmployee,
    filterStatus,
  ]);

  const visibleLpjs = useMemo(() => {
    return lpjs.filter((l) => {
      if (l.periode !== periode) return false;
      if (isFillingOwn && l.employeeId !== activeEmployee.id) return false;
      if (isReviewingOthers && l.employeeId === activeEmployee.id) return false;
      if (!isFillingOwn && filterEmployee !== 'Semua' && l.employeeId !== filterEmployee) {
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
    activeEmployee.id,
    filterEmployee,
    filterStatus,
  ]);

  const myKpisForForm = kpis.filter(
    (k) => k.employeeId === activeEmployee.id && k.periode === periode,
  );

  const myProkersForLpj = prokers.filter(
    (p) => p.employeeId === activeEmployee.id && p.periode === periode,
  );

  const openCreateProker = () => {
    setEditingProker(null);
    setProkerForm({
      kpiId: '',
      namaProgram: '',
      tujuan: '',
      waktuPelaksanaan: '',
      anggaran: 0,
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
      anggaran: item.anggaran,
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

  const openCreateLpj = () => {
    setEditingLpj(null);
    setLpjForm({
      prokerId: '',
      namaKegiatan: '',
      ringkasanPelaksanaan: '',
      realisasiTarget: '',
      realisasiAnggaran: 0,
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
      realisasiAnggaran: item.realisasiAnggaran,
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

  const prokerCount = prokers.filter((p) => {
    if (p.periode !== periode) return false;
    if (isFillingOwn) return p.employeeId === activeEmployee.id;
    if (isReviewingOthers) return p.employeeId !== activeEmployee.id;
    return true;
  }).length;

  const lpjCount = lpjs.filter((l) => {
    if (l.periode !== periode) return false;
    if (isFillingOwn) return l.employeeId === activeEmployee.id;
    if (isReviewingOthers) return l.employeeId !== activeEmployee.id;
    return true;
  }).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Admin'
              ? 'Monitoring Program Kerja & LPJ Pegawai'
              : 'Program Kerja (Proker) & LPJ'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {role === 'Admin'
              ? `Pemantauan status Program Kerja dan LPJ yang diisi oleh pegawai · ${periode}`
              : isReviewingOthers
                ? `Tinjau dan verifikasi Proker serta LPJ yang diajukan oleh pegawai · ${periode}`
                : `Isi dan ajukan Program Kerja serta Laporan Pertanggungjawaban Anda · ${periode}`}
          </p>
        </div>

        {/* ONLY Pegawai filling their own Proker & LPJ sees create buttons */}
        {isFillingOwn && (
          <div className="flex items-center gap-3 shrink-0">
            {activeTab === 'proker' ? (
              <button
                type="button"
                onClick={openCreateProker}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Buat Program Kerja
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateLpj}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Buat LPJ Kegiatan
              </button>
            )}
          </div>
        )}
      </div>

      {/* Admin Read-Only Policy Banner */}
      {role === 'Admin' && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs text-slate-600">
          <Info className="w-4 h-4 text-teal-700 shrink-0" />
          <span>
            Pengisian dan pengajuan Program Kerja serta LPJ dilakukan oleh
            masing-masing <strong>Pegawai</strong>. Verifikasi dan penilaian
            dilakukan oleh pegawai yang ditunjuk sebagai <strong>Penilai</strong>.
          </span>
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
            Proker & LPJ Saya (Isi & Ajukan)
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
            Review Pegawai (Peran Penilai)
          </button>
        </div>
      )}

      {/* Tab Switcher + Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => {
              setActiveTab('proker');
              setFilterStatus('Semua');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'proker'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Program Kerja ({prokerCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('lpj');
              setFilterStatus('Semua');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'lpj'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Laporan Pertanggungjawaban / LPJ ({lpjCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isFillingOwn && (
            <select
              aria-label="Filter Pegawai"
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
            >
              <option value="Semua">Semua Pegawai</option>
              {employees
                .filter(
                  (emp) => !isReviewingOthers || emp.id !== activeEmployee.id,
                )
                .map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nama}
                  </option>
                ))}
            </select>
          )}

          <select
            aria-label="Filter Status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
          >
            <option value="Semua">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Diajukan">Diajukan</option>
            {activeTab === 'proker' ? (
              <option value="Disetujui">Disetujui</option>
            ) : (
              <option value="Terverifikasi">Terverifikasi</option>
            )}
            <option value="Perlu Revisi">Perlu Revisi</option>
          </select>
        </div>
      </div>

      {/* Content List */}
      {activeTab === 'proker' ? (
        visibleProkers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Belum ada Program Kerja pada filter yang dipilih.
            </p>
            {isFillingOwn && (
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
                        <p className="mt-1 text-xs text-teal-700">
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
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
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-md"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                type: 'proker',
                                id: item.id,
                                title: item.namaProgram,
                              })
                            }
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
                      <p className="mt-2 text-xs font-medium text-slate-500">
                        Estimasi Anggaran
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(item.anggaran)}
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
        )
      ) : visibleLpjs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada Laporan Pertanggungjawaban (LPJ) pada filter yang dipilih.
          </p>
          {isFillingOwn && (
            <p className="mt-1 text-xs text-slate-500">
              Setelah kegiatan selesai dilaksanakan, klik "Buat LPJ Kegiatan"
              untuk melaporkan realisasi target dan anggaran Anda.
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
                      <p className="mt-1 text-xs text-teal-700">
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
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
                          className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-md"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({
                              type: 'lpj',
                              id: item.id,
                              title: item.namaKegiatan,
                            })
                          }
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
                    <p className="mt-3 text-xs font-medium text-slate-500">
                      Kendala & Solusi
                    </p>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {item.kendalaSolusi || '-'}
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
                      Realisasi Anggaran
                    </p>
                    <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(item.realisasiAnggaran)}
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
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline break-all"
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

      {/* Modal Create / Edit Proker (Strictly Pegawai Self) */}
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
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
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Estimasi Anggaran (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={prokerForm.anggaran}
                onChange={(e) =>
                  setProkerForm({
                    ...prokerForm,
                    anggaran: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kebutuhan Sarana & Prasarana
              </label>
              <input
                type="text"
                value={prokerForm.kebutuhan}
                onChange={(e) =>
                  setProkerForm({ ...prokerForm, kebutuhan: e.target.value })
                }
                placeholder="Contoh: Aula, proyektor, konsumsi..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>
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
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
            >
              Ajukan Program Kerja
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Create / Edit LPJ (Strictly Pegawai Self) */}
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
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
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Realisasi Anggaran (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={lpjForm.realisasiAnggaran}
                onChange={(e) =>
                  setLpjForm({
                    ...lpjForm,
                    realisasiAnggaran: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>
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
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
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
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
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
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
            >
              Kirim LPJ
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
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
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
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
            >
              Simpan Keputusan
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
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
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
              placeholder="Catatan evaluasi efektivitas kegiatan, anggaran, atau perbaikan LPJ..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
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
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
            >
              Simpan Verifikasi
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => {
          if (!deleteConfirm) return;
          if (deleteConfirm.type === 'proker') {
            onDeleteProker(deleteConfirm.id);
          } else {
            onDeleteLpj(deleteConfirm.id);
          }
        }}
        title={`Hapus ${deleteConfirm?.type === 'proker' ? 'Program Kerja' : 'LPJ'}?`}
        message={`Item "${deleteConfirm?.title}" akan dihapus secara permanen.`}
      />
    </div>
  );
}
