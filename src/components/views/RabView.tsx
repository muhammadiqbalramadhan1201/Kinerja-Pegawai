import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Info,
  Layers,
  Lock,
  Pencil,
  Plus,
  Printer,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  Employee,
  ProkerItem,
  RabItem,
  RabLineItem,
  RabStatus,
  SubmissionWindowSchedule,
  SubmissionWindows,
  UserRole,
} from '../../types';
import {
  formatDateTimeIndo,
  formatHoursCountdown,
  formatRupiah,
  formatTanggalIndo,
  generateId,
  getWindowRuntimeStatus,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { MahadLogo } from '../ui/MahadLogo';
import { Modal } from '../ui/Modal';
import { StatusText } from '../ui/StatusText';
import { WindowStatusBadge } from '../ui/WindowStatusBadge';

interface RabViewProps {
  role: UserRole;
  activeEmployee: Employee;
  periode: string;
  employees: Employee[];
  prokers: ProkerItem[];
  rabs: RabItem[];
  rabKomponens: string[];
  submissionWindows: SubmissionWindows;
  customLogoUrl?: string | null;
  onUpdateSubmissionWindow: (
    key: keyof SubmissionWindows,
    patch: Partial<SubmissionWindowSchedule>,
  ) => void;
  onAddRabKomponen: (name: string) => void;
  onDeleteRabKomponen: (name: string) => void;
  onAddRab: (data: Omit<RabItem, 'id' | 'updatedAt'>) => void;
  onUpdateRab: (id: string, data: Partial<Omit<RabItem, 'id'>>) => void;
  onDeleteRab: (id: string) => void;
}

const KATEGORI_OPTIONS = [
  'Kegiatan Santri & Tahfidz',
  'Pengembangan Mutu & Kurikulum',
  'Operasional Keuangan & Tata Usaha',
  'Pembinaan Asrama & Bahasa',
  'Sarana & Prasarana',
];

function computeRabTotal(items: RabLineItem[]): number {
  return items.reduce(
    (sum, item) =>
      sum + Number(item.volume || 0) * Number(item.hargaSatuan || 0),
    0,
  );
}

export function RabView({
  role,
  activeEmployee,
  periode,
  employees,
  prokers,
  rabs,
  rabKomponens,
  submissionWindows,
  customLogoUrl,
  onUpdateSubmissionWindow,
  onAddRabKomponen,
  onDeleteRabKomponen,
  onAddRab,
  onUpdateRab,
  onDeleteRab,
}: RabViewProps) {
  const [filterEmployee, setFilterEmployee] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [showFullPrintView, setShowFullPrintView] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const rabRuntime = getWindowRuntimeStatus(submissionWindows.rab, nowMs);
  const isRabOpenNow = rabRuntime.isOpenNow;

  // Admin: Komponen Manager Modal
  const [komponenModalOpen, setKomponenModalOpen] = useState(false);
  const [newKomponenName, setNewKomponenName] = useState('');

  // Create / Edit RAB Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRab, setEditingRab] = useState<RabItem | null>(null);
  const [rabForm, setRabForm] = useState({
    judulRab: '',
    kategoriAnggaran: KATEGORI_OPTIONS[0],
    prokerId: '',
    catatanPegawai: '',
    catatanAdmin: '',
    rincianItems: [] as RabLineItem[],
  });
  const [formError, setFormError] = useState('');

  // Admin Decision Modal (ACC / Tolak)
  const [decisionTarget, setDecisionTarget] = useState<{
    rab: RabItem;
    action: 'Disetujui' | 'Ditolak';
  } | null>(null);
  const [decisionNote, setDecisionNote] = useState('');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<RabItem | null>(null);

  const periodRabs = useMemo(
    () => rabs.filter((r) => r.periode === periode),
    [rabs, periode],
  );

  // Admin employee-by-employee RAB check status
  const employeeCheckSummaries = useMemo(() => {
    return employees.map((emp) => {
      const empRabs = periodRabs.filter((r) => r.employeeId === emp.id);
      const hasPending = empRabs.some(
        (r) => r.status === 'Diajukan' || r.status === 'Draft',
      );
      const hasAny = empRabs.length > 0;
      const isChecked = hasAny && !hasPending;
      const approvedTotal = empRabs
        .filter((r) => r.status === 'Disetujui')
        .reduce((sum, r) => sum + computeRabTotal(r.rincianItems), 0);
      const allRejected =
        isChecked && empRabs.every((r) => r.status === 'Ditolak');

      let summaryLabel = 'Belum Mengisi';
      if (hasPending) summaryLabel = 'Menunggu Cek';
      else if (allRejected) summaryLabel = 'Ditolak';
      else if (isChecked) summaryLabel = 'Disetujui';

      return {
        emp,
        empRabs,
        isChecked,
        approvedTotal,
        summaryLabel,
      };
    });
  }, [employees, periodRabs]);

  const checkedCount = employeeCheckSummaries.filter((s) => s.isChecked).length;
  const allEmployeesChecked =
    employees.length > 0 && checkedCount === employees.length;
  const uncheckedNames = employeeCheckSummaries
    .filter((s) => !s.isChecked)
    .map((s) => `${s.emp.nama} (${s.summaryLabel})`);

  const visibleRabs = useMemo(() => {
    return periodRabs.filter((r) => {
      if (role === 'Pegawai' && r.employeeId !== activeEmployee.id) {
        return false;
      }
      if (
        role === 'Admin' &&
        filterEmployee !== 'Semua' &&
        r.employeeId !== filterEmployee
      ) {
        return false;
      }
      if (filterStatus !== 'Semua' && r.status !== filterStatus) {
        return false;
      }
      return true;
    });
  }, [periodRabs, role, activeEmployee.id, filterEmployee, filterStatus]);

  const targetOwnerId = editingRab ? editingRab.employeeId : activeEmployee.id;
  const ownerProkers = prokers.filter(
    (p) => p.employeeId === targetOwnerId && p.periode === periode,
  );

  const defaultKomponen = rabKomponens[0] ?? 'Perlengkapan';

  const openCreateModal = () => {
    setEditingRab(null);
    setRabForm({
      judulRab: '',
      kategoriAnggaran: KATEGORI_OPTIONS[0],
      prokerId: '',
      catatanPegawai: '',
      catatanAdmin: '',
      rincianItems: [
        {
          id: generateId('rli'),
          komponen: defaultKomponen,
          uraian: '',
          volume: 1,
          satuan: 'paket',
          hargaSatuan: 0,
        },
      ],
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (rab: RabItem) => {
    setEditingRab(rab);
    setRabForm({
      judulRab: rab.judulRab,
      kategoriAnggaran: rab.kategoriAnggaran,
      prokerId: rab.prokerId ?? '',
      catatanPegawai: rab.catatanPegawai,
      catatanAdmin: rab.catatanAdmin,
      rincianItems: rab.rincianItems.map((i) => ({
        ...i,
        komponen: i.komponen || defaultKomponen,
      })),
    });
    setFormError('');
    setModalOpen(true);
  };

  const addLineItem = () => {
    setRabForm((prev) => ({
      ...prev,
      rincianItems: [
        ...prev.rincianItems,
        {
          id: generateId('rli'),
          komponen: defaultKomponen,
          uraian: '',
          volume: 1,
          satuan: 'buah',
          hargaSatuan: 0,
        },
      ],
    }));
  };

  const updateLineItem = (
    lineId: string,
    patch: Partial<Omit<RabLineItem, 'id'>>,
  ) => {
    setRabForm((prev) => ({
      ...prev,
      rincianItems: prev.rincianItems.map((item) =>
        item.id === lineId ? { ...item, ...patch } : item,
      ),
    }));
  };

  const removeLineItem = (lineId: string) => {
    setRabForm((prev) => ({
      ...prev,
      rincianItems: prev.rincianItems.filter((item) => item.id !== lineId),
    }));
  };

  const handleSaveRab = (e: React.FormEvent, nextStatus?: RabStatus) => {
    e.preventDefault();
    if (!rabForm.judulRab.trim()) {
      setFormError('Judul RAB wajib diisi.');
      return;
    }
    const validItems = rabForm.rincianItems.filter(
      (i) => i.uraian.trim() !== '' && Number(i.volume) > 0,
    );
    if (validItems.length === 0) {
      setFormError(
        'Masukkan minimal 1 rincian kebutuhan dengan uraian dan volume > 0.',
      );
      return;
    }

    if (editingRab) {
      onUpdateRab(editingRab.id, {
        judulRab: rabForm.judulRab.trim(),
        kategoriAnggaran: rabForm.kategoriAnggaran,
        prokerId: rabForm.prokerId || undefined,
        rincianItems: validItems,
        catatanPegawai: rabForm.catatanPegawai.trim(),
        catatanAdmin:
          role === 'Admin'
            ? rabForm.catatanAdmin.trim()
            : editingRab.catatanAdmin,
        status: nextStatus ?? editingRab.status,
      });
    } else {
      onAddRab({
        employeeId: activeEmployee.id,
        prokerId: rabForm.prokerId || undefined,
        periode,
        judulRab: rabForm.judulRab.trim(),
        kategoriAnggaran: rabForm.kategoriAnggaran,
        rincianItems: validItems,
        catatanPegawai: rabForm.catatanPegawai.trim(),
        status: nextStatus ?? 'Diajukan',
        catatanAdmin: '',
      });
    }

    setModalOpen(false);
  };

  const openDecisionModal = (rab: RabItem, action: 'Disetujui' | 'Ditolak') => {
    setDecisionTarget({ rab, action });
    setDecisionNote(rab.catatanAdmin || '');
  };

  const handleSubmitDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTarget) return;
    onUpdateRab(decisionTarget.rab.id, {
      status: decisionTarget.action,
      catatanAdmin: decisionNote.trim(),
    });
    setDecisionTarget(null);
  };

  const handleAddKomponenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKomponenName.trim()) return;
    onAddRabKomponen(newKomponenName);
    setNewKomponenName('');
  };

  // Unified Full Collective RAB Print Sheet (Admin)
  if (role === 'Admin' && showFullPrintView) {
    const approvedRabs = periodRabs.filter((r) => r.status === 'Disetujui');
    const grandTotalApproved = approvedRabs.reduce(
      (sum, r) => sum + computeRabTotal(r.rincianItems),
      0,
    );

    return (
      <div className="space-y-6">
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
          <button
            type="button"
            onClick={() => setShowFullPrintView(false)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Manajemen RAB
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Cetak / Export PDF RAB Full
          </button>
        </div>

        <div className="print-only-container bg-white border border-slate-200 rounded-xl p-6 sm:p-10 max-w-5xl mx-auto">
          {/* Official Header */}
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
                  Rekapitulasi RAB Kolektif Ma'had An-Nama'
                </h1>
                <p className="text-xs text-slate-500">
                  Dokumen Gabungan Rencana Anggaran Biaya Seluruh Pegawai ·{' '}
                  {periode}
                </p>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-slate-500">Total Anggaran Disetujui</p>
              <p className="mt-0.5 text-xl font-bold text-blue-900 font-mono tabular-nums">
                {formatRupiah(grandTotalApproved)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {checkedCount}/{employees.length} Pegawai Terverifikasi
              </p>
            </div>
          </div>

          {/* Summary Table Per Employee */}
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              A. Ringkasan Anggaran per Pegawai
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3 text-center w-10">No</th>
                    <th className="py-2.5 px-3">Nama Pegawai & NIY</th>
                    <th className="py-2.5 px-3">Jabatan</th>
                    <th className="py-2.5 px-3 text-center">Jumlah RAB</th>
                    <th className="py-2.5 px-3">Status Akhir</th>
                    <th className="py-2.5 px-3 text-right">
                      Anggaran Disetujui
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {employeeCheckSummaries.map((item, idx) => (
                    <tr key={item.emp.id}>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-semibold text-slate-900">
                          {item.emp.nama}
                        </p>
                        <p className="text-xs font-mono text-slate-500">
                          {item.emp.niy || '-'}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-700">
                        {item.emp.jabatan}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {item.empRabs.length}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusText status={item.summaryLabel} />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(item.approvedTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-900">
                    <td colSpan={5} className="py-3 px-4 text-right text-xs">
                      Grand Total Anggaran Disetujui ({periode})
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-base text-blue-900 tabular-nums">
                      {formatRupiah(grandTotalApproved)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Full Itemized Breakdown Collected Together */}
          <div className="mt-8 space-y-6">
            <h2 className="text-sm font-semibold text-slate-900">
              B. Rincian Lengkap RAB Seluruh Pegawai (Disetujui)
            </h2>

            {approvedRabs.length === 0 ? (
              <div className="p-6 border border-slate-200 rounded-lg text-center text-sm text-slate-500">
                Tidak ada RAB berstatus Disetujui pada periode ini.
              </div>
            ) : (
              approvedRabs.map((rab, rIdx) => {
                const owner = employees.find((e) => e.id === rab.employeeId);
                const rabTotal = computeRabTotal(rab.rincianItems);
                return (
                  <div
                    key={rab.id}
                    className="border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid"
                  >
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-blue-800">
                          {rIdx + 1}. {owner?.nama} ({owner?.jabatan}
                          {owner?.niy ? ` · ${owner.niy}` : ''})
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          {rab.judulRab}
                        </p>
                        <p className="text-xs text-slate-500">
                          Kategori: {rab.kategoriAnggaran}
                        </p>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xs text-slate-500">Subtotal RAB</p>
                        <p className="text-sm font-bold font-mono text-slate-900 tabular-nums">
                          {formatRupiah(rabTotal)}
                        </p>
                      </div>
                    </div>

                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 bg-white">
                          <th className="py-2 px-3 w-10 text-center">No</th>
                          <th className="py-2 px-3">Komponen</th>
                          <th className="py-2 px-3">Uraian Kebutuhan</th>
                          <th className="py-2 px-3 text-right">Volume</th>
                          <th className="py-2 px-3">Satuan</th>
                          <th className="py-2 px-3 text-right">Harga Satuan</th>
                          <th className="py-2 px-3 text-right">Jumlah</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rab.rincianItems.map((line, lIdx) => (
                          <tr key={line.id}>
                            <td className="py-2 px-3 text-center font-mono text-slate-400">
                              {lIdx + 1}
                            </td>
                            <td className="py-2 px-3 font-medium text-blue-900 whitespace-nowrap">
                              {line.komponen}
                            </td>
                            <td className="py-2 px-3 text-slate-800">
                              {line.uraian}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              {line.volume}
                            </td>
                            <td className="py-2 px-3 text-slate-600">
                              {line.satuan}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              {formatRupiah(line.hargaSatuan)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-medium text-slate-900 tabular-nums">
                              {formatRupiah(line.volume * line.hargaSatuan)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })
            )}
          </div>

          {/* Signature Block */}
          <div className="mt-10 pt-4 grid grid-cols-2 gap-8 text-center text-xs sm:text-sm print-break-inside-avoid">
            <div>
              <p className="text-slate-500">Disusun & Diverifikasi Oleh,</p>
              <p className="text-slate-600">Administrator / Keuangan Ma'had</p>
              <div className="h-16" />
              <p className="font-semibold text-slate-900 underline underline-offset-4">
                Admin Ma'had An-Nama'
              </p>
            </div>
            <div>
              <p className="text-slate-500">
                Malang, {formatTanggalIndo(new Date().toISOString())}
              </p>
              <p className="text-slate-600">Mengetahui, Mudir Ma'had An-Nama'</p>
              <div className="h-16" />
              <p className="font-semibold text-slate-900 underline underline-offset-4">
                Nanang Farhani, Lc., S.S., MA.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {role === 'Admin'
              ? 'Persetujuan & Rekap RAB Pegawai'
              : 'Rencana Anggaran Biaya (RAB) Saya'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {role === 'Admin'
              ? `Kelola daftar komponen RAB, tinjau, edit, ACC/Tolak RAB pegawai, lalu cetak kolektif · ${periode}`
              : `Ajukan rincian anggaran kebutuhan dengan pilihan komponen yang tersedia · ${periode}`}
          </p>
        </div>

        {role === 'Pegawai' && (
          <button
            type="button"
            disabled={!isRabOpenNow}
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            Buat RAB Baru
          </button>
        )}

        {role === 'Admin' && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setKomponenModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Layers className="w-4 h-4 text-blue-800" />
              Kelola Komponen ({rabKomponens.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (isRabOpenNow) {
                  onUpdateSubmissionWindow('rab', { isOpen: false });
                } else {
                  const now = new Date();
                  const nextWeek = new Date(now.getTime() + 7 * 86400000);
                  const toLocal = (d: Date) =>
                    new Date(d.getTime() - d.getTimezoneOffset() * 60000)
                      .toISOString()
                      .slice(0, 16);
                  const endMs = new Date(submissionWindows.rab.endAt).getTime();
                  onUpdateSubmissionWindow('rab', {
                    isOpen: true,
                    startAt: toLocal(now),
                    endAt:
                      !Number.isNaN(endMs) && endMs > now.getTime()
                        ? submissionWindows.rab.endAt
                        : toLocal(nextWeek),
                  });
                }
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
            >
              {isRabOpenNow
                ? 'Tutup Pengisian RAB'
                : 'Buka Pengisian RAB'}
            </button>
            <button
              type="button"
              disabled={!allEmployeesChecked}
              onClick={() => setShowFullPrintView(true)}
              title={
                allEmployeesChecked
                  ? 'Cetak seluruh RAB pegawai dalam 1 dokumen kolektif'
                  : 'Semua pegawai harus memiliki RAB yang sudah dicek (Disetujui/Ditolak) sebelum dicetak penuh'
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              <Printer className="w-4 h-4" />
              Cetak RAB Full ({checkedCount}/{employees.length})
            </button>
          </div>
        )}
      </div>

      {/* Admin Checklist & Status Progress Banner */}
      {role === 'Admin' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {allEmployeesChecked ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {allEmployeesChecked
                    ? 'Seluruh RAB pegawai sudah dicek! Anda siap mencetak RAB Full Kolektif.'
                    : `Progres Pengecekan RAB: ${checkedCount} dari ${employees.length} pegawai sudah dicek`}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {allEmployeesChecked
                    ? 'Klik tombol "Cetak RAB Full" di kanan atas untuk menggabungkan seluruh RAB menjadi 1 dokumen siap cetak.'
                    : `Belum selesai dicek: ${uncheckedNames.join(', ')}.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <span className="text-xs font-semibold text-slate-700">
                Periode Pengisian:
              </span>
              {isRabOpenNow ? (
                <WindowStatusBadge>
                  Sedang Dibuka · Kurang{' '}
                  {formatHoursCountdown(rabRuntime.msToClose)} lagi ditutup
                </WindowStatusBadge>
              ) : rabRuntime.state === 'upcoming' ? (
                <WindowStatusBadge>
                  Menunggu Dibuka · Kurang{' '}
                  {formatHoursCountdown(rabRuntime.msToOpen)} lagi dibuka
                </WindowStatusBadge>
              ) : (
                <WindowStatusBadge>{rabRuntime.badgeLabel}</WindowStatusBadge>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
            {employeeCheckSummaries.map((item) => (
              <button
                key={item.emp.id}
                type="button"
                onClick={() => setFilterEmployee(item.emp.id)}
                className={`text-left p-3 rounded-lg border transition-colors ${
                  filterEmployee === item.emp.id
                    ? 'border-blue-700 bg-sky-50/70'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                }`}
              >
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {item.emp.nama}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <StatusText status={item.summaryLabel} />
                  <span className="text-xs font-mono font-medium text-slate-700 tabular-nums">
                    {formatRupiah(item.approvedTotal)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Policy / Window Notice for Pegawai */}
      {role === 'Pegawai' && (
        isRabOpenNow ? (
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-2.5">
              <WindowStatusBadge>Sedang Dibuka</WindowStatusBadge>
              <span>
                Periode pengisian RAB dibuka:{' '}
                <strong>{formatDateTimeIndo(submissionWindows.rab.startAt)}</strong>{' '}
                s/d{' '}
                <strong>{formatDateTimeIndo(submissionWindows.rab.endAt)}</strong>
              </span>
            </div>
            <WindowStatusBadge>
              Kurang {formatHoursCountdown(rabRuntime.msToClose)} lagi ditutup
            </WindowStatusBadge>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs font-medium text-amber-900">
            <Lock className="w-4 h-4 shrink-0" />
            <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
              {rabRuntime.state === 'upcoming' ? (
                <>
                  <WindowStatusBadge>Menunggu Dibuka</WindowStatusBadge>
                  <span>
                    Periode pengisian RAB dijadwalkan pada{' '}
                    <strong>
                      {formatDateTimeIndo(submissionWindows.rab.startAt)}
                    </strong>{' '}
                    s/d{' '}
                    <strong>
                      {formatDateTimeIndo(submissionWindows.rab.endAt)}
                    </strong>
                  </span>
                  <WindowStatusBadge>
                    Kurang {formatHoursCountdown(rabRuntime.msToOpen)} lagi
                    dibuka
                  </WindowStatusBadge>
                  <WindowStatusBadge>
                    Kurang {formatHoursCountdown(rabRuntime.msToClose)} lagi
                    ditutup
                  </WindowStatusBadge>
                </>
              ) : (
                <>
                  <WindowStatusBadge>{rabRuntime.badgeLabel}</WindowStatusBadge>
                  <span>
                    Periode pengisian RAB saat ini sedang ditutup.
                  </span>
                </>
              )}
            </div>
          </div>
        )
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {role === 'Admin' && (
            <select
              aria-label="Filter Pegawai"
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
            >
              <option value="Semua">Semua Pegawai</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.nama}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filter Status RAB"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
          >
            <option value="Semua">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Diajukan">Diajukan</option>
            <option value="Disetujui">Disetujui</option>
            <option value="Ditolak">Ditolak</option>
          </select>

          {role === 'Admin' && filterEmployee !== 'Semua' && (
            <button
              type="button"
              onClick={() => setFilterEmployee('Semua')}
              className="text-xs font-medium text-blue-800 hover:underline"
            >
              Tampilkan Semua Pegawai
            </button>
          )}
        </div>

        <p className="text-xs text-slate-500 tabular-nums">
          Menampilkan {visibleRabs.length} dokumen RAB · Total:{' '}
          <strong className="text-slate-800">
            {formatRupiah(
              visibleRabs.reduce(
                (s, r) => s + computeRabTotal(r.rincianItems),
                0,
              ),
            )}
          </strong>
        </p>
      </div>

      {/* RAB Cards */}
      {visibleRabs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada data RAB pada filter ini.
          </p>
          {role === 'Pegawai' && isRabOpenNow && (
            <p className="mt-1 text-xs text-slate-500">
              Klik "Buat RAB Baru" untuk mengisi rincian anggaran kegiatan Anda.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleRabs.map((rab) => {
            const owner = employees.find((e) => e.id === rab.employeeId);
            const linkedProker = prokers.find((p) => p.id === rab.prokerId);
            const rabTotal = computeRabTotal(rab.rincianItems);
            const canPegawaiModify =
              role === 'Pegawai' &&
              isRabOpenNow &&
              rab.employeeId === activeEmployee.id &&
              rab.status !== 'Disetujui';

            return (
              <div
                key={rab.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="p-6 pb-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {owner?.nama} · {owner?.jabatan} · {rab.kategoriAnggaran}{' '}
                      · Diperbarui {formatTanggalIndo(rab.updatedAt)}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-900">
                      {rab.judulRab}
                    </h2>
                    {linkedProker && (
                      <p className="mt-1 text-xs text-blue-800">
                        Terkait Program Kerja: {linkedProker.namaProgram}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-right mr-1">
                      <p className="text-[11px] text-slate-500">Total RAB</p>
                      <p className="text-base font-bold font-mono text-slate-900 tabular-nums">
                        {formatRupiah(rabTotal)}
                      </p>
                    </div>

                    <StatusText status={rab.status} />

                    {role === 'Admin' && (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(rab)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDecisionModal(rab, 'Disetujui')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          ACC
                        </button>
                        <button
                          type="button"
                          onClick={() => openDecisionModal(rab, 'Ditolak')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      </div>
                    )}

                    {canPegawaiModify && (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(rab)}
                          title="Edit RAB"
                          className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-slate-100 rounded-md"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rab)}
                          title="Hapus RAB"
                          className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Line Items Table with Komponen */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-5 w-10">No</th>
                        <th className="py-2.5 px-4">Komponen</th>
                        <th className="py-2.5 px-4">Uraian Kebutuhan</th>
                        <th className="py-2.5 px-4 text-right">Volume</th>
                        <th className="py-2.5 px-4">Satuan</th>
                        <th className="py-2.5 px-4 text-right">Harga Satuan</th>
                        <th className="py-2.5 px-5 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rab.rincianItems.map((line, idx) => (
                        <tr key={line.id}>
                          <td className="py-2.5 px-5 font-mono text-xs text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 text-xs font-semibold text-blue-900 whitespace-nowrap">
                            {line.komponen}
                          </td>
                          <td className="py-2.5 px-4 text-slate-800">
                            {line.uraian}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {line.volume}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">
                            {line.satuan}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {formatRupiah(line.hargaSatuan)}
                          </td>
                          <td className="py-2.5 px-5 text-right font-mono font-medium text-slate-900 tabular-nums">
                            {formatRupiah(line.volume * line.hargaSatuan)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {(rab.catatanPegawai || rab.catatanAdmin) && (
                  <div className="px-6 py-3.5 bg-slate-50/60 border-t border-slate-100 space-y-1 text-xs">
                    {rab.catatanPegawai && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-800">
                          Keterangan Pegawai:{' '}
                        </span>
                        {rab.catatanPegawai}
                      </p>
                    )}
                    {rab.catatanAdmin && (
                      <p className="text-slate-700">
                        <span className="font-semibold text-blue-800">
                          Catatan Admin:{' '}
                        </span>
                        {rab.catatanAdmin}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Kelola Komponen RAB (Admin) */}
      <Modal
        isOpen={komponenModalOpen}
        onClose={() => setKomponenModalOpen(false)}
        title="Kelola Daftar Komponen RAB"
        subtitle="Daftar komponen ini akan muncul sebagai pilihan dropdown saat pegawai mengisi RAB."
        size="md"
      >
        <div className="space-y-4">
          <form onSubmit={handleAddKomponenSubmit} className="flex gap-2">
            <input
              type="text"
              value={newKomponenName}
              onChange={(e) => setNewKomponenName(e.target.value)}
              placeholder="Contoh: Seragam, Peralatan, Sewa Tempat..."
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-800 rounded-lg hover:bg-blue-900 whitespace-nowrap"
            >
              Tambah
            </button>
          </form>

          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-64 overflow-y-auto">
            {rabKomponens.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">
                Belum ada komponen RAB.
              </p>
            ) : (
              rabKomponens.map((k) => (
                <div
                  key={k}
                  className="px-4 py-2.5 flex items-center justify-between text-sm"
                >
                  <span className="font-medium text-slate-800">{k}</span>
                  <button
                    type="button"
                    disabled={rabKomponens.length <= 1}
                    onClick={() => onDeleteRabKomponen(k)}
                    title="Hapus komponen"
                    className="p-1 text-slate-400 hover:text-rose-700 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setKomponenModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Tutup
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Create / Edit RAB */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingRab
            ? role === 'Admin'
              ? 'Edit Rincian RAB Pegawai'
              : 'Edit RAB Saya'
            : 'Buat Rencana Anggaran Biaya (RAB)'
        }
        subtitle={`Periode: ${periode}`}
        size="xl"
      >
        <form
          onSubmit={(e) =>
            handleSaveRab(
              e,
              role === 'Admin' ? editingRab?.status : 'Diajukan',
            )
          }
          className="space-y-4"
        >
          {formError && (
            <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Judul RAB <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={rabForm.judulRab}
                onChange={(e) =>
                  setRabForm({ ...rabForm, judulRab: e.target.value })
                }
                placeholder="Contoh: RAB Kegiatan Tasmi' Kubro Semester Ganjil"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kategori Anggaran
              </label>
              <select
                value={rabForm.kategoriAnggaran}
                onChange={(e) =>
                  setRabForm({ ...rabForm, kategoriAnggaran: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {KATEGORI_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Terkait Program Kerja (Opsional)
              </label>
              <select
                value={rabForm.prokerId}
                onChange={(e) =>
                  setRabForm({ ...rabForm, prokerId: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">-- Tidak terhubung Proker spesifik --</option>
                {ownerProkers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.namaProgram}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dynamic Rincian Items with Komponen dropdown */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800">
                Rincian Item Anggaran <span className="text-rose-600">*</span>
              </label>
              <button
                type="button"
                onClick={addLineItem}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 hover:text-blue-950"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris Item
              </button>
            </div>

            <div className="space-y-2">
              {rabForm.rincianItems.map((line) => (
                <div
                  key={line.id}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <div className="col-span-12 sm:col-span-3">
                    <select
                      aria-label="Pilih Komponen"
                      value={line.komponen}
                      onChange={(e) =>
                        updateLineItem(line.id, { komponen: e.target.value })
                      }
                      className="w-full px-2 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                    >
                      {!rabKomponens.includes(line.komponen) && (
                        <option value={line.komponen}>{line.komponen}</option>
                      )}
                      {rabKomponens.map((komp) => (
                        <option key={komp} value={komp}>
                          {komp}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-12 sm:col-span-4">
                    <input
                      type="text"
                      placeholder="Uraian barang/kebutuhan..."
                      value={line.uraian}
                      onChange={(e) =>
                        updateLineItem(line.id, { uraian: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-1">
                    <input
                      type="number"
                      min={1}
                      placeholder="Vol"
                      value={line.volume}
                      onChange={(e) =>
                        updateLineItem(line.id, {
                          volume: Number(e.target.value),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-1">
                    <input
                      type="text"
                      placeholder="Satuan"
                      value={line.satuan}
                      onChange={(e) =>
                        updateLineItem(line.id, { satuan: e.target.value })
                      }
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                    />
                  </div>
                  <div className="col-span-10 sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="Harga (Rp)"
                      value={line.hargaSatuan}
                      onChange={(e) =>
                        updateLineItem(line.id, {
                          hargaSatuan: Number(e.target.value),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-700"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 text-right">
                    <button
                      type="button"
                      disabled={rabForm.rincianItems.length <= 1}
                      onClick={() => removeLineItem(line.id)}
                      aria-label="Hapus baris"
                      className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 text-xs font-semibold text-slate-800">
              <span>Total Estimasi RAB</span>
              <span className="text-sm font-mono text-blue-900 tabular-nums">
                {formatRupiah(computeRabTotal(rabForm.rincianItems))}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Keterangan / Justifikasi Pegawai
            </label>
            <textarea
              rows={2}
              value={rabForm.catatanPegawai}
              onChange={(e) =>
                setRabForm({ ...rabForm, catatanPegawai: e.target.value })
              }
              disabled={role === 'Admin'}
              placeholder="Jelaskan urgensi atau detail penggunaan dana..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 disabled:bg-slate-50"
            />
          </div>

          {role === 'Admin' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Catatan Penyesuaian Admin
              </label>
              <textarea
                rows={2}
                value={rabForm.catatanAdmin}
                onChange={(e) =>
                  setRabForm({ ...rabForm, catatanAdmin: e.target.value })
                }
                placeholder="Catatan perubahan pagu / item dari Admin..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            {role === 'Pegawai' ? (
              <>
                <button
                  type="button"
                  onClick={(e) => handleSaveRab(e, 'Draft')}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                >
                  Simpan Draft
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
                >
                  Ajukan RAB ke Admin
                </button>
              </>
            ) : (
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
              >
                Simpan Perubahan RAB
              </button>
            )}
          </div>
        </form>
      </Modal>

      {/* Admin ACC / Tolak Decision Modal */}
      <Modal
        isOpen={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={
          decisionTarget?.action === 'Disetujui'
            ? 'Setujui (ACC) RAB Pegawai'
            : 'Tolak Pengajuan RAB Pegawai'
        }
        subtitle={decisionTarget?.rab.judulRab}
        size="md"
      >
        {decisionTarget && (
          <form onSubmit={handleSubmitDecision} className="space-y-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
              <p className="text-slate-600">
                Total Nilai RAB:{' '}
                <strong className="font-mono text-slate-900">
                  {formatRupiah(
                    computeRabTotal(decisionTarget.rab.rincianItems),
                  )}
                </strong>
              </p>
              <p className="text-slate-500">
                {decisionTarget.action === 'Disetujui'
                  ? 'RAB akan ditandai Disetujui dan masuk ke rekap Cetak RAB Full.'
                  : 'RAB akan ditandai Ditolak sehingga pegawai dapat memperbaiki pengajuannya.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Catatan Admin{' '}
                {decisionTarget.action === 'Ditolak' && (
                  <span className="text-rose-600">*</span>
                )}
              </label>
              <textarea
                rows={3}
                required={decisionTarget.action === 'Ditolak'}
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                placeholder={
                  decisionTarget.action === 'Disetujui'
                    ? 'Catatan persetujuan / pesan pencairan dana...'
                    : 'Tuliskan alasan penolakan atau item yang perlu direvisi...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDecisionTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${
                  decisionTarget.action === 'Disetujui'
                    ? 'bg-blue-800 hover:bg-blue-900'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {decisionTarget.action === 'Disetujui'
                  ? 'Konfirmasi ACC'
                  : 'Konfirmasi Tolak'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteRab(deleteTarget.id);
        }}
        title="Hapus Dokumen RAB?"
        message={`RAB "${deleteTarget?.judulRab}" akan dihapus secara permanen.`}
      />
    </div>
  );
}
