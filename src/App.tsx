import React, { useMemo, useState } from 'react';
import {
  Award,
  ClipboardCheck,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogIn,
  Menu,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { MahadLogo } from './components/ui/MahadLogo';
import { Modal } from './components/ui/Modal';
import { DashboardView } from './components/views/DashboardView';
import { KpiView } from './components/views/KpiView';
import { PegawaiView } from './components/views/PegawaiView';
import { PenilaianView } from './components/views/PenilaianView';
import { ProkerLpjView } from './components/views/ProkerLpjView';
import { RapotView } from './components/views/RapotView';
import { useMahadStore } from './hooks/useMahadStore';
import { NavSection, UserRole } from './types';
import { PERIODES } from './utils/calculations';

const LOGIN_MODES: UserRole[] = ['Admin', 'Pegawai'];

export default function App() {
  const {
    db,
    resetToDefault,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addKpi,
    updateKpi,
    deleteKpi,
    upsertEvaluationSummary,
    addProker,
    updateProker,
    deleteProker,
    addLpj,
    updateLpj,
    deleteLpj,
  } = useMahadStore();

  const [role, setRole] = useState<UserRole>('Admin');
  const [activeEmployeeId, setActiveEmployeeId] = useState<string>(
    db.employees[0]?.id ?? '',
  );
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [focusedEmployeeId, setFocusedEmployeeId] = useState<
    string | undefined
  >(undefined);
  const [periode, setPeriode] = useState<string>(PERIODES[0]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const activeEmployee = useMemo(
    () =>
      db.employees.find((e) => e.id === activeEmployeeId) ?? db.employees[0],
    [db.employees, activeEmployeeId],
  );

  const isPenilaiActive =
    role === 'Pegawai' && Boolean(activeEmployee?.isPenilai);

  const navItems = useMemo(() => {
    const items: {
      id: NavSection;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
    }[] = [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      {
        id: 'pegawai',
        label: role === 'Pegawai' ? 'Profil Saya' : 'Data Pegawai',
        icon: Users,
      },
      {
        id: 'kpi',
        label: role === 'Admin' ? 'Penugasan KPI' : 'KPI & Realisasi',
        icon: ListChecks,
      },
      {
        id: 'proker_lpj',
        label:
          role === 'Admin'
            ? 'Monitoring Proker & LPJ'
            : 'Program Kerja & LPJ',
        icon: FolderKanban,
      },
    ];

    if (isPenilaiActive) {
      items.push({
        id: 'penilaian',
        label: 'Penilaian Kinerja',
        icon: ClipboardCheck,
      });
    }

    items.push({
      id: 'rapot',
      label: 'Rapot Kinerja',
      icon: Award,
    });

    return items;
  }, [role, isPenilaiActive]);

  const handleLoginModeChange = (nextRole: UserRole, empId?: string) => {
    setRole(nextRole);
    if (empId) {
      setActiveEmployeeId(empId);
    }
    const targetEmp =
      db.employees.find((e) => e.id === (empId ?? activeEmployeeId)) ??
      db.employees[0];
    const nextIsPenilai =
      nextRole === 'Pegawai' && Boolean(targetEmp?.isPenilai);
    if (activeSection === 'penilaian' && !nextIsPenilai) {
      setActiveSection('dashboard');
    }
  };

  const handleEmployeeSwitch = (empId: string) => {
    setActiveEmployeeId(empId);
    const chosen = db.employees.find((e) => e.id === empId);
    if (activeSection === 'penilaian' && !chosen?.isPenilai) {
      setActiveSection('dashboard');
    }
  };

  const handleNavigate = (section: NavSection, employeeId?: string) => {
    if (employeeId) {
      setFocusedEmployeeId(employeeId);
    }
    if (section === 'penilaian' && !isPenilaiActive) {
      setActiveSection('dashboard');
    } else {
      setActiveSection(section);
    }
    setMobileMenuOpen(false);
  };

  const currentNavLabel =
    navItems.find((n) => n.id === activeSection)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-[264px] bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Institutional Brand */}
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <MahadLogo className="w-8 h-8 shrink-0" />
              <span className="font-display text-sm font-bold text-slate-900 tracking-tight truncate">
                Ma'had An-Nama'
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 lg:hidden"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Session Summary inside Sidebar */}
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
            <p className="text-[11px] font-medium text-slate-500">
              Sesi Login Aktif
            </p>
            {role === 'Admin' ? (
              <p className="mt-0.5 text-xs font-semibold text-slate-900">
                Administrator Lembaga
              </p>
            ) : (
              <div className="mt-0.5">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {activeEmployee?.nama}
                </p>
                <p className="text-[11px] text-teal-700 font-medium">
                  {activeEmployee?.isPenilai
                    ? 'Pegawai · Penilai Kinerja'
                    : `Pegawai · ${activeEmployee?.jabatan}`}
                </p>
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1" aria-label="Menu Utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom Controls: Periode, Login Modal, Reset */}
        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div>
            <label
              htmlFor="periode-select"
              className="block text-xs font-medium text-slate-500 mb-1"
            >
              Periode Penilaian
            </label>
            <select
              id="periode-select"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
            >
              {PERIODES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100/70 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            Ganti Akun / Login
          </button>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Data Contoh
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar with Breadcrumb & 2-Way Login Switcher */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
                Aplikasi Kinerja
              </span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          {/* 2-Way Login Mode Switcher + Pegawai Account Picker */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className="flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
              role="group"
              aria-label="Cara Login: Admin atau Pegawai"
            >
              {LOGIN_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleLoginModeChange(mode)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    role === mode
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Login {mode}
                </button>
              ))}
            </div>

            {role === 'Pegawai' && activeEmployee && (
              <select
                aria-label="Pilih Akun Pegawai"
                value={activeEmployee.id}
                onChange={(e) => handleEmployeeSwitch(e.target.value)}
                className="max-w-[180px] sm:max-w-[260px] px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600 truncate"
              >
                {db.employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nama} {emp.isPenilai ? '[Penilai]' : `(${emp.jabatan})`}
                  </option>
                ))}
              </select>
            )}
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {activeSection === 'dashboard' && activeEmployee && (
            <DashboardView
              role={role}
              activeEmployee={activeEmployee}
              periode={periode}
              employees={db.employees}
              kpis={db.kpis}
              summaries={db.summaries}
              prokers={db.prokers}
              lpjs={db.lpjs}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'pegawai' && activeEmployee && (
            <PegawaiView
              role={role}
              activeEmployee={activeEmployee}
              employees={db.employees}
              onAddEmployee={addEmployee}
              onUpdateEmployee={updateEmployee}
              onDeleteEmployee={deleteEmployee}
            />
          )}

          {activeSection === 'kpi' && activeEmployee && (
            <KpiView
              role={role}
              activeEmployee={activeEmployee}
              periode={periode}
              employees={db.employees}
              kpis={db.kpis}
              onAddKpi={addKpi}
              onUpdateKpi={updateKpi}
              onDeleteKpi={deleteKpi}
              onNavigateToPenilaian={(empId) =>
                handleNavigate('penilaian', empId)
              }
            />
          )}

          {activeSection === 'proker_lpj' && activeEmployee && (
            <ProkerLpjView
              role={role}
              activeEmployee={activeEmployee}
              periode={periode}
              employees={db.employees}
              kpis={db.kpis}
              prokers={db.prokers}
              lpjs={db.lpjs}
              onAddProker={addProker}
              onUpdateProker={updateProker}
              onDeleteProker={deleteProker}
              onAddLpj={addLpj}
              onUpdateLpj={updateLpj}
              onDeleteLpj={deleteLpj}
            />
          )}

          {activeSection === 'penilaian' && isPenilaiActive && activeEmployee && (
            <PenilaianView
              activeEmployee={activeEmployee}
              periode={periode}
              employees={db.employees}
              initialSelectedEmployeeId={focusedEmployeeId}
              kpis={db.kpis}
              summaries={db.summaries}
              prokers={db.prokers}
              lpjs={db.lpjs}
              onUpdateKpi={updateKpi}
              onUpsertSummary={upsertEvaluationSummary}
              onOpenRapot={(empId) => handleNavigate('rapot', empId)}
            />
          )}

          {activeSection === 'rapot' && activeEmployee && (
            <RapotView
              role={role}
              activeEmployee={activeEmployee}
              periode={periode}
              employees={db.employees}
              initialSelectedEmployeeId={focusedEmployeeId}
              kpis={db.kpis}
              summaries={db.summaries}
              prokers={db.prokers}
              lpjs={db.lpjs}
            />
          )}
        </main>
      </div>

      {/* 2-Mode Login Modal */}
      <Modal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        title="Pilih Cara Login"
        subtitle="Aplikasi Kinerja Ma'had An-Nama' menyediakan 2 jalur login: Admin dan Pegawai."
        size="lg"
      >
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              handleLoginModeChange('Admin');
              setActiveSection('dashboard');
              setLoginModalOpen(false);
            }}
            className={`w-full text-left p-4 border rounded-xl transition-colors flex items-start gap-3 ${
              role === 'Admin'
                ? 'border-teal-600 bg-teal-50/50'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="p-2 rounded-lg bg-teal-700 text-white shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                1. Login sebagai Admin
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Mengelola data pegawai, menunjuk pegawai sebagai Penilai,
                menugaskan KPI, serta memantau Proker, LPJ, dan Rapot Kinerja.
              </p>
            </div>
          </button>

          <div className="p-4 border border-slate-200 rounded-xl space-y-3 bg-white">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-slate-800 text-white shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  2. Login sebagai Pegawai
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Mengisi realisasi KPI, membuat & mengajukan Program Kerja
                  (Proker) serta LPJ. Pegawai yang ditunjuk sebagai{' '}
                  <strong>Penilai</strong> juga dapat menilai pegawai lain.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 divide-y divide-slate-100">
              {db.employees.map((emp) => {
                const isSelected =
                  role === 'Pegawai' && activeEmployee?.id === emp.id;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => {
                      handleLoginModeChange('Pegawai', emp.id);
                      setActiveSection('dashboard');
                      setLoginModalOpen(false);
                    }}
                    className={`w-full py-2.5 px-3 flex items-center justify-between gap-3 text-left rounded-lg transition-colors ${
                      isSelected
                        ? 'bg-teal-50 text-teal-900'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {emp.nama}
                      </p>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono">{emp.niy}</span> ·{' '}
                        {emp.jabatan}
                      </p>
                    </div>
                    {emp.isPenilai ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Penilai
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 shrink-0">
                        Pegawai
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetToDefault();
          setRole('Admin');
          setActiveEmployeeId('emp-1');
          setFocusedEmployeeId(undefined);
          setActiveSection('dashboard');
        }}
        title="Reset ke Data Contoh Awal?"
        message="Seluruh perubahan yang tersimpan di browser akan dikembalikan ke data awal Ma'had An-Nama'."
        confirmLabel="Reset Data"
        tone="primary"
      />
    </div>
  );
}
