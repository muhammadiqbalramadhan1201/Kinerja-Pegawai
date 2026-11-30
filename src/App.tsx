import React, { useMemo, useState } from 'react';
import {
  Award,
  ClipboardCheck,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Menu,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { MahadLogo } from './components/ui/MahadLogo';
import { DashboardView } from './components/views/DashboardView';
import { KpiView } from './components/views/KpiView';
import { PegawaiView } from './components/views/PegawaiView';
import { PenilaianView } from './components/views/PenilaianView';
import { ProkerLpjView } from './components/views/ProkerLpjView';
import { RapotView } from './components/views/RapotView';
import { useMahadStore } from './hooks/useMahadStore';
import { NavSection, UserRole } from './types';
import { PERIODES } from './utils/calculations';

const ROLES: UserRole[] = ['Admin', 'Penilai', 'Pegawai'];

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
    db.employees[1]?.id ?? db.employees[0]?.id ?? '',
  );
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [focusedEmployeeId, setFocusedEmployeeId] = useState<
    string | undefined
  >(undefined);
  const [periode, setPeriode] = useState<string>(PERIODES[0]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const activeEmployee = useMemo(
    () =>
      db.employees.find((e) => e.id === activeEmployeeId) ?? db.employees[0],
    [db.employees, activeEmployeeId],
  );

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
        label: role === 'Pegawai' ? 'KPI & Tugas Saya' : 'Penugasan KPI',
        icon: ListChecks,
      },
      {
        id: 'proker_lpj',
        label: 'Program Kerja & LPJ',
        icon: FolderKanban,
      },
    ];

    if (role !== 'Pegawai') {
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
  }, [role]);

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    if (nextRole === 'Pegawai' && activeSection === 'penilaian') {
      setActiveSection('dashboard');
    }
  };

  const handleNavigate = (section: NavSection, employeeId?: string) => {
    if (employeeId) {
      setFocusedEmployeeId(employeeId);
    }
    setActiveSection(section);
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

        {/* Sidebar Bottom Controls: Periode & Reset */}
        <div className="p-4 border-t border-slate-200 space-y-3">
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
        {/* Top Bar with Breadcrumb & Role/User Switcher */}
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

          {/* Role & Employee Profile Switcher */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className="flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
              role="group"
              aria-label="Pengalih Peran Pengguna"
            >
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRoleChange(r)}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    role === r
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {role === 'Pegawai' && activeEmployee && (
              <select
                aria-label="Pilih Profil Pegawai Aktif"
                value={activeEmployee.id}
                onChange={(e) => setActiveEmployeeId(e.target.value)}
                className="max-w-[170px] sm:max-w-[230px] px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600 truncate"
              >
                {db.employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nama} ({emp.jabatan})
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

          {activeSection === 'penilaian' && role !== 'Pegawai' && (
            <PenilaianView
              role={role}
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

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetToDefault();
          setActiveEmployeeId('emp-2');
          setFocusedEmployeeId(undefined);
        }}
        title="Reset ke Data Contoh Awal?"
        message="Seluruh perubahan yang tersimpan di browser akan dikembalikan ke data awal Ma'had An-Nama'."
        confirmLabel="Reset Data"
        tone="primary"
      />
    </div>
  );
}
