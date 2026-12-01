import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import {
  Employee,
  JenisPegawai,
  StatusPegawai,
  UserRole,
} from '../../types';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';

interface PegawaiViewProps {
  role: UserRole;
  activeEmployee: Employee;
  employees: Employee[];
  onAddEmployee: (data: Omit<Employee, 'id'>) => void;
  onUpdateEmployee: (id: string, data: Partial<Omit<Employee, 'id'>>) => void;
  onDeleteEmployee: (id: string) => void;
}

const STATUS_OPTIONS: StatusPegawai[] = ['Tetap', 'Kontrak', 'Magang / Honorer'];
const JENIS_OPTIONS: JenisPegawai[] = [
  'Guru / Asatidz',
  'Tenaga Kependidikan / Staf',
  'Pengasuhan / Musyrif',
];

const EMPTY_FORM: Omit<Employee, 'id'> = {
  nama: '',
  tempatTanggalLahir: '',
  alamat: '',
  email: '',
  statusPegawai: 'Tetap',
  jenisPegawai: 'Guru / Asatidz',
  niy: '',
  jabatan: '',
  isPenilai: false,
  penilaiTargetIds: [],
  username: '',
  password: '',
};

export function PegawaiView({
  role,
  activeEmployee,
  employees,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
}: PegawaiViewProps) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [filterJenis, setFilterJenis] = useState<string>('Semua');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [form, setForm] = useState<Omit<Employee, 'id'>>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const [assignModalEmp, setAssignModalEmp] = useState<Employee | null>(null);
  const [assignDraftIds, setAssignDraftIds] = useState<string[]>([]);

  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      const matchQuery =
        !q ||
        e.nama.toLowerCase().includes(q) ||
        e.niy.toLowerCase().includes(q) ||
        e.jabatan.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.username.toLowerCase().includes(q);
      const matchStatus =
        filterStatus === 'Semua' || e.statusPegawai === filterStatus;
      const matchJenis =
        filterJenis === 'Semua' || e.jenisPegawai === filterJenis;
      return matchQuery && matchStatus && matchJenis;
    });
  }, [employees, search, filterStatus, filterJenis]);

  // Pegawai role sees personal profile view
  if (role === 'Pegawai') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-blue-800">
                Profil Kepegawaian Ma'had An-Nama'
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                {activeEmployee.nama}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {activeEmployee.jabatan} · {activeEmployee.jenisPegawai}
              </p>
            </div>
            <div className="flex flex-col sm:items-end gap-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <UserCheck className="w-4 h-4" />
                <span>Pegawai {activeEmployee.statusPegawai}</span>
              </div>
              {activeEmployee.isPenilai && (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Ditunjuk sebagai Penilai Kinerja</span>
                </div>
              )}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500">
                NIY (Nomor Induk Yayasan)
              </dt>
              <dd className="mt-1 font-mono font-medium text-slate-900">
                {activeEmployee.niy}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Username Akun
              </dt>
              <dd className="mt-1 font-mono text-slate-900">
                {activeEmployee.username}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Jabatan</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {activeEmployee.jabatan}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Tempat, Tanggal Lahir
              </dt>
              <dd className="mt-1 text-slate-800">
                {activeEmployee.tempatTanggalLahir}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Email</dt>
              <dd className="mt-1 text-slate-800">{activeEmployee.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Jenis & Status Pegawai
              </dt>
              <dd className="mt-1 text-slate-800">
                {activeEmployee.jenisPegawai} · {activeEmployee.statusPegawai}
              </dd>
            </div>
            <div className="md:col-span-2">
              <dt className="text-xs font-medium text-slate-500">
                Alamat Domisili
              </dt>
              <dd className="mt-1 text-slate-800">{activeEmployee.alamat}</dd>
            </div>
            {activeEmployee.isPenilai && (
              <div className="md:col-span-2 pt-3 border-t border-slate-100">
                <dt className="text-xs font-medium text-slate-500">
                  Daftar Pegawai yang Anda Nilai
                </dt>
                <dd className="mt-1.5 text-sm text-slate-800">
                  {(() => {
                    const targets = employees.filter(
                      (e) =>
                        e.id !== activeEmployee.id &&
                        (activeEmployee.penilaiTargetIds ?? []).includes(e.id),
                    );
                    if (targets.length === 0) {
                      return (
                        <span className="text-xs text-slate-500">
                          Belum ada pegawai yang ditugaskan untuk Anda nilai.
                        </span>
                      );
                    }
                    return (
                      <div className="flex flex-wrap gap-2">
                        {targets.map((t) => (
                          <span
                            key={t.id}
                            className="text-xs font-medium text-blue-900 bg-sky-50 border border-sky-200 rounded-md px-2.5 py-1"
                          >
                            {t.nama} ({t.jabatan})
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingEmployee(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setForm({
      nama: emp.nama,
      tempatTanggalLahir: emp.tempatTanggalLahir,
      alamat: emp.alamat,
      email: emp.email,
      statusPegawai: emp.statusPegawai,
      jenisPegawai: emp.jenisPegawai,
      niy: emp.niy,
      jabatan: emp.jabatan,
      isPenilai: emp.isPenilai,
      penilaiTargetIds: (emp.penilaiTargetIds ?? []).filter(
        (id) => id !== emp.id,
      ),
      username: emp.username,
      password: emp.password,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openAssignModal = (emp: Employee) => {
    setAssignModalEmp(emp);
    setAssignDraftIds(
      (emp.penilaiTargetIds ?? []).filter((id) => id !== emp.id),
    );
  };

  const handleTogglePenilaiInTable = (emp: Employee) => {
    const nextIsPenilai = !emp.isPenilai;
    const currentTargets = (emp.penilaiTargetIds ?? []).filter(
      (id) => id !== emp.id,
    );
    onUpdateEmployee(emp.id, {
      isPenilai: nextIsPenilai,
      penilaiTargetIds: currentTargets,
    });
    if (nextIsPenilai) {
      openAssignModal({
        ...emp,
        isPenilai: true,
        penilaiTargetIds: currentTargets,
      });
    }
  };

  const handleSaveAssignTargets = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalEmp) return;
    onUpdateEmployee(assignModalEmp.id, {
      isPenilai: true,
      penilaiTargetIds: assignDraftIds.filter(
        (id) => id !== assignModalEmp.id,
      ),
    });
    setAssignModalEmp(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.nama.trim() ||
      !form.niy.trim() ||
      !form.jabatan.trim() ||
      !form.email.trim() ||
      !form.tempatTanggalLahir.trim() ||
      !form.alamat.trim() ||
      !form.username.trim() ||
      !form.password.trim()
    ) {
      setFormError('Harap lengkapi seluruh kolom wajib termasuk username dan password.');
      return;
    }

    const duplicateNiy = employees.find(
      (item) =>
        item.niy.trim().toLowerCase() === form.niy.trim().toLowerCase() &&
        item.id !== editingEmployee?.id,
    );
    if (duplicateNiy) {
      setFormError(
        `NIY "${form.niy}" sudah terdaftar atas nama ${duplicateNiy.nama}.`,
      );
      return;
    }

    const duplicateUsername = employees.find(
      (item) =>
        item.username.trim().toLowerCase() ===
          form.username.trim().toLowerCase() &&
        item.id !== editingEmployee?.id,
    );
    if (duplicateUsername) {
      setFormError(
        `Username "${form.username}" sudah digunakan oleh ${duplicateUsername.nama}.`,
      );
      return;
    }

    const payload = {
      ...form,
      penilaiTargetIds: form.isPenilai
        ? (form.penilaiTargetIds ?? []).filter(
            (id) => id !== editingEmployee?.id,
          )
        : [],
      username: form.username.trim().toLowerCase(),
    };

    if (editingEmployee) {
      onUpdateEmployee(editingEmployee.id, payload);
    } else {
      onAddEmployee(payload);
    }
    setIsModalOpen(false);
  };

  const penilaiCount = employees.filter((e) => e.isPenilai).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Data Pegawai Ma'had An-Nama'
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola data induk pegawai serta tunjuk pegawai yang diberi amanah
            sebagai Penilai Kinerja ({penilaiCount} Penilai aktif).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Pegawai
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIY, jabatan, atau email..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-700"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter Status Pegawai"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
          >
            <option value="Semua">Semua Status</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Jenis Pegawai"
            value={filterJenis}
            onChange={(e) => setFilterJenis(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
          >
            <option value="Semua">Semua Jenis Pegawai</option>
            {JENIS_OPTIONS.map((jenis) => (
              <option key={jenis} value={jenis}>
                {jenis}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Employee Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredEmployees.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Tidak ada data pegawai yang sesuai dengan filter.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ubah kata kunci pencarian atau tambahkan pegawai baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">NIY</th>
                  <th className="py-3 px-4">Nama & Email</th>
                  <th className="py-3 px-4">Tempat, Tanggal Lahir</th>
                  <th className="py-3 px-4">Jabatan & Jenis</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Amanah Penilai</th>
                  <th className="py-3 px-4">Alamat</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-slate-50/70 transition-colors align-top"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <p className="font-mono text-xs font-medium text-slate-700">
                        {emp.niy}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        @{emp.username}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 min-w-[200px]">
                      <p className="font-semibold text-slate-900">{emp.nama}</p>
                      <p className="text-xs text-slate-500">{emp.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {emp.tempatTanggalLahir}
                    </td>
                    <td className="py-3.5 px-4 min-w-[170px]">
                      <p className="font-medium text-slate-800">
                        {emp.jabatan}
                      </p>
                      <p className="text-xs text-slate-500">
                        {emp.jenisPegawai}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium">
                      <span
                        className={
                          emp.statusPegawai === 'Tetap'
                            ? 'text-emerald-700'
                            : emp.statusPegawai === 'Kontrak'
                              ? 'text-blue-800'
                              : 'text-amber-700'
                        }
                      >
                        {emp.statusPegawai}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 min-w-[180px]">
                      <button
                        type="button"
                        onClick={() => handleTogglePenilaiInTable(emp)}
                        title="Klik untuk mengaktifkan atau menonaktifkan amanah Penilai"
                        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                          emp.isPenilai
                            ? 'text-blue-800 hover:text-blue-950'
                            : 'text-slate-400 hover:text-slate-700'
                        }`}
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>
                          {emp.isPenilai ? 'Penilai Aktif' : 'Pegawai Biasa'}
                        </span>
                      </button>

                      {emp.isPenilai && (() => {
                        const targetEmps = employees.filter(
                          (other) =>
                            other.id !== emp.id &&
                            (emp.penilaiTargetIds ?? []).includes(other.id),
                        );
                        return (
                          <div className="mt-1 space-y-1">
                            <p className="text-[11px] text-slate-500 leading-snug">
                              {targetEmps.length === 0
                                ? 'Belum ada pegawai dipilih'
                                : `Menilai ${targetEmps.length} pegawai: ${targetEmps
                                    .slice(0, 2)
                                    .map((t) => t.nama.split(',')[0])
                                    .join(', ')}${
                                    targetEmps.length > 2
                                      ? ` +${targetEmps.length - 2}`
                                      : ''
                                  }`}
                            </p>
                            <button
                              type="button"
                              onClick={() => openAssignModal(emp)}
                              className="text-[11px] font-semibold text-blue-800 hover:underline"
                            >
                              Atur Pegawai Dinilai
                            </button>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[220px]">
                      {emp.alamat}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(emp)}
                          title="Edit data pegawai"
                          className="p-1.5 text-slate-500 hover:text-blue-800 hover:bg-sky-50 rounded-md transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(emp)}
                          title="Hapus data pegawai"
                          disabled={employees.length <= 1}
                          className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEmployee ? 'Edit Data Pegawai' : 'Tambah Pegawai Baru'}
        subtitle="Pastikan seluruh identitas pegawai Ma'had An-Nama' diisi dengan benar."
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                placeholder="Contoh: Ust. Muhammad Rizky, S.Pd.I."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIY (Nomor Induk Yayasan) <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.niy}
                onChange={(e) => setForm({ ...form, niy: e.target.value })}
                placeholder="Contoh: AN-2026-051"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tempat, Tanggal Lahir <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.tempatTanggalLahir}
                onChange={(e) =>
                  setForm({ ...form, tempatTanggalLahir: e.target.value })
                }
                placeholder="Contoh: Bogor, 14 Mei 1994"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email <span className="text-rose-600">*</span>
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@mahadannama.sch.id"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.jabatan}
                onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                placeholder="Contoh: Guru Tahfidz / Staf Keuangan / Musyrif"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jenis Pegawai
              </label>
              <select
                value={form.jenisPegawai}
                onChange={(e) =>
                  setForm({
                    ...form,
                    jenisPegawai: e.target.value as JenisPegawai,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-700"
              >
                {JENIS_OPTIONS.map((jenis) => (
                  <option key={jenis} value={jenis}>
                    {jenis}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status Pegawai
              </label>
              <select
                value={form.statusPegawai}
                onChange={(e) =>
                  setForm({
                    ...form,
                    statusPegawai: e.target.value as StatusPegawai,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-700"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Username Login <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="Contoh: m.rizky"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password Login <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimal 6 karakter"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="sm:col-span-2 pt-1 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.isPenilai}
                  onChange={(e) =>
                    setForm({ ...form, isPenilai: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-blue-800 rounded border-slate-300"
                />
                <div>
                  <span className="block text-xs font-semibold text-slate-800">
                    Tunjuk sebagai Penilai Kinerja
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Pegawai ini dapat menilai KPI dan meninjau Proker/LPJ hanya
                    untuk nama pegawai yang dipilih di bawah ini.
                  </span>
                </div>
              </label>

              {form.isPenilai && (
                <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-xl space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-800">
                      Pilih Pegawai yang Dapat Dinilai (
                      {(form.penilaiTargetIds ?? []).length} dipilih)
                    </p>
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            penilaiTargetIds: employees
                              .filter((e) => e.id !== editingEmployee?.id)
                              .map((e) => e.id),
                          })
                        }
                        className="font-semibold text-blue-800 hover:underline"
                      >
                        Pilih Semua
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, penilaiTargetIds: [] })
                        }
                        className="font-medium text-slate-600 hover:underline"
                      >
                        Kosongkan
                      </button>
                    </div>
                  </div>

                  {employees.filter((e) => e.id !== editingEmployee?.id)
                    .length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Belum ada pegawai lain yang dapat dipilih.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                      {employees
                        .filter((e) => e.id !== editingEmployee?.id)
                        .map((candidate) => {
                          const checked = (
                            form.penilaiTargetIds ?? []
                          ).includes(candidate.id);
                          return (
                            <label
                              key={candidate.id}
                              className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-white border-blue-400 text-slate-900'
                                  : 'bg-white/70 border-slate-200 text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const prevIds = form.penilaiTargetIds ?? [];
                                  const nextIds = e.target.checked
                                    ? [...prevIds, candidate.id]
                                    : prevIds.filter(
                                        (id) => id !== candidate.id,
                                      );
                                  setForm({
                                    ...form,
                                    penilaiTargetIds: nextIds,
                                  });
                                }}
                                className="mt-0.5 w-3.5 h-3.5 accent-blue-800 rounded"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">
                                  {candidate.nama}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {candidate.jabatan} · {candidate.niy}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alamat Lengkap <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={2}
              required
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              placeholder="Alamat lengkap tempat tinggal pegawai..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
            >
              {editingEmployee ? 'Simpan Perubahan' : 'Simpan Pegawai'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteEmployee(deleteTarget.id);
        }}
        title="Hapus Data Pegawai?"
        message={`Data pegawai "${deleteTarget?.nama}" beserta seluruh KPI, Proker, LPJ, dan Rapot Kinerja terkait akan dihapus secara permanen dari penyimpanan lokal.`}
      />

      {/* Modal Atur Pegawai yang Dinilai oleh Penilai */}
      <Modal
        isOpen={Boolean(assignModalEmp)}
        onClose={() => setAssignModalEmp(null)}
        title="Pilih Pegawai yang Dapat Dinilai"
        subtitle={
          assignModalEmp
            ? `Penilai: ${assignModalEmp.nama} (${assignModalEmp.jabatan})`
            : ''
        }
      >
        {assignModalEmp && (
          <form onSubmit={handleSaveAssignTargets} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                Terpilih:{' '}
                <strong className="text-blue-900">
                  {assignDraftIds.length} pegawai
                </strong>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setAssignDraftIds(
                      employees
                        .filter((e) => e.id !== assignModalEmp.id)
                        .map((e) => e.id),
                    )
                  }
                  className="font-semibold text-blue-800 hover:underline"
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={() => setAssignDraftIds([])}
                  className="font-medium text-slate-600 hover:underline"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {employees
                .filter((e) => e.id !== assignModalEmp.id)
                .map((candidate) => {
                  const checked = assignDraftIds.includes(candidate.id);
                  return (
                    <label
                      key={candidate.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setAssignDraftIds((prev) =>
                              e.target.checked
                                ? [...prev, candidate.id]
                                : prev.filter((id) => id !== candidate.id),
                            );
                          }}
                          className="w-4 h-4 accent-blue-800 rounded"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {candidate.nama}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {candidate.jabatan} · {candidate.jenisPegawai}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-slate-400 shrink-0">
                        {candidate.niy}
                      </span>
                    </label>
                  );
                })}
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setAssignModalEmp(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
              >
                Simpan Daftar Pegawai Dinilai
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
