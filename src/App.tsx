import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  ClipboardCheck,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { MahadLogo } from './components/ui/MahadLogo';
import { OfflineIndicator } from './components/ui/OfflineIndicator';
import { PWAInstallButton } from './components/ui/PWAInstallButton';
import { DashboardView } from './components/views/DashboardView';
import { KpiView } from './components/views/KpiView';
import { LoginView } from './components/views/LoginView';
import { LpjView } from './components/views/LpjView';
import { PegawaiView } from './components/views/PegawaiView';
import { PengaturanView } from './components/views/PengaturanView';
import { PenilaianView } from './components/views/PenilaianView';
import { ProkerView } from './components/views/ProkerView';
import { RabView } from './components/views/RabView';
import { RapotView } from './components/views/RapotView';
import { useMahadStore } from './hooks/useMahadStore';
import { NavSection, UserRole } from './types';
import {
  getPeriodesBySettings,
  getWindowRuntimeStatus,
} from './utils/calculations';

const SESSION_STORAGE_KEY = 'mahad_annama_session_v1';

interface AuthSession {
  role: UserRole;
  employeeId?: string;
}

function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed.role === 'Admin' || parsed.role === 'Pegawai') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const {
    db,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addKpi,
    copyKpisBatch,
    updateKpi,
    deleteKpi,
    upsertEvaluationSummary,
    addProker,
    updateProker,
    deleteProker,
    addLpj,
    updateLpj,
    deleteLpj,
    addRab,
    updateRab,
    deleteRab,
    addRabKomponen,
    deleteRabKomponen,
    updateSubmissionWindow,
    updateAppSettings,
  } = useMahadStore();

  const [session, setSession] = useState<AuthSession | null>(() =>
    loadSession(),
  );
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [focusedEmployeeId, setFocusedEmployeeId] = useState<
    string | undefined
  >(undefined);
  const availablePeriodes = useMemo(
    () => getPeriodesBySettings(db.appSettings),
    [db.appSettings],
  );

  const [periode, setPeriode] = useState<string>(() => {
    const initialList = getPeriodesBySettings(db.appSettings);
    return initialList.includes(db.appSettings.activePeriode)
      ? db.appSettings.activePeriode
      : initialList[0];
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!availablePeriodes.includes(periode)) {
      setPeriode(
        availablePeriodes.includes(db.appSettings.activePeriode)
          ? db.appSettings.activePeriode
          : availablePeriodes[0],
      );
    }
  }, [availablePeriodes, periode, db.appSettings.activePeriode]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors cleanly
    }
  }, [session]);

  const role: UserRole = session?.role ?? 'Pegawai';

  const activeEmployee = useMemo(() => {
    if (session?.employeeId) {
      return (
        db.employees.find((e) => e.id === session.employeeId) ??
        db.employees[0]
      );
    }
    return db.employees[0];
  }, [db.employees, session?.employeeId]);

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
        id: 'proker',
        label: role === 'Admin' ? 'Monitoring Proker' : 'Program Kerja',
        icon: FolderKanban,
      },
      {
        id: 'lpj',
        label: role === 'Admin' ? 'Monitoring LPJ' : 'LPJ Kegiatan',
        icon: FileCheck2,
      },
      {
        id: 'rab',
        label: role === 'Admin' ? 'RAB Pegawai' : 'RAB Saya',
        icon: Wallet,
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

    if (role === 'Admin') {
      items.push({
        id: 'pengaturan',
        label: 'Pengaturan',
        icon: Settings,
      });
    }

    return items;
  }, [role, isPenilaiActive]);

  const handleLoginSuccess = (nextRole: UserRole, employeeId?: string) => {
    setSession({ role: nextRole, employeeId });
    setActiveSection('dashboard');
    setFocusedEmployeeId(undefined);
  };

  const handleLogout = () => {
    setSession(null);
    setActiveSection('dashboard');
    setFocusedEmployeeId(undefined);
    setMobileMenuOpen(false);
  };

  const handleNavigate = (section: NavSection, employeeId?: string) => {
    if (employeeId) {
      setFocusedEmployeeId(employeeId);
    }
    if (section === 'penilaian' && !isPenilaiActive) {
      setActiveSection('dashboard');
    } else if (section === 'pengaturan' && role !== 'Admin') {
      setActiveSection('dashboard');
    } else {
      setActiveSection(section);
    }
    setMobileMenuOpen(false);
  };

  if (!session) {
    return (
      <>
        <LoginView
          employees={db.employees}
          adminCredentials={{
            username: db.appSettings.adminUsername,
            password: db.appSettings.adminPassword,
          }}
          customLogoUrl={db.appSettings.customLogoUrl}
          onLoginSuccess={handleLoginSuccess}
          onChangeEmployeePassword={(empId, newPassword) =>
            updateEmployee(empId, { password: newPassword })
          }
        />
        <OfflineIndicator />
      </>
    );
  }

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

      {/* Sidebar (Light Blue) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-[276px] h-dvh bg-sky-100 border-r border-sky-200 flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="shrink-0">
          {/* Institutional Brand */}
          <div className="h-16 px-5 border-b border-sky-200 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <MahadLogo
                className="w-8 h-8 shrink-0"
                customLogoUrl={db.appSettings.customLogoUrl}
              />
              <span className="font-display text-sm font-bold text-slate-900 tracking-tight truncate">
                KinerjaMAN
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 text-slate-600 hover:text-slate-900 lg:hidden"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Session Summary inside Sidebar */}
          <div className="px-4 py-3 border-b border-sky-200 bg-sky-50/90">
            <p className="text-[11px] font-medium text-slate-500">
              Login Aktif
            </p>
            {role === 'Admin' ? (
              <div>
                <p className="mt-0.5 text-xs font-semibold text-slate-900">
                  Administrator Lembaga
                </p>
                <p className="text-[11px] font-mono text-slate-600">
                  @{db.appSettings.adminUsername}
                </p>
              </div>
            ) : (
              <div className="mt-0.5">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {activeEmployee?.nama}
                </p>
                <p className="text-[11px] text-blue-800 font-medium">
                  {activeEmployee?.isPenilai
                    ? 'Pegawai · Penilai Kinerja'
                    : `Pegawai · ${activeEmployee?.jabatan}`}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1"
          aria-label="Menu Utama"
        >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              const kpiIsOpen = getWindowRuntimeStatus(
                db.submissionWindows.kpiRealisasi,
                nowMs,
              ).isOpenNow;
              const penilaianIsOpen = getWindowRuntimeStatus(
                db.submissionWindows.penilaian,
                nowMs,
              ).isOpenNow;
              const prokerIsOpen = getWindowRuntimeStatus(
                db.submissionWindows.proker,
                nowMs,
              ).isOpenNow;
              const lpjIsOpen = getWindowRuntimeStatus(
                db.submissionWindows.lpj,
                nowMs,
              ).isOpenNow;
              const rabIsOpen = getWindowRuntimeStatus(
                db.submissionWindows.rab,
                nowMs,
              ).isOpenNow;
              const showRedNotif =
                role === 'Pegawai' &&
                ((item.id === 'kpi' && kpiIsOpen) ||
                  (item.id === 'proker' && prokerIsOpen) ||
                  (item.id === 'lpj' && lpjIsOpen) ||
                  (item.id === 'rab' && rabIsOpen) ||
                  (item.id === 'penilaian' &&
                    isPenilaiActive &&
                    penilaianIsOpen));

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-800 text-white shadow-sm'
                      : 'text-slate-800 hover:bg-sky-200/70 hover:text-slate-950'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-blue-800'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {showRedNotif && (
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded-full shrink-0">
                      Silahkan diisi
                    </span>
                  )}
                </button>
              );
            })}
        </nav>

        {/* Sidebar Bottom Controls (Locked at Bottom) */}
        <div className="shrink-0 p-4 border-t border-sky-200 space-y-2.5 bg-sky-50/95">
          <div>
            <label
              htmlFor="periode-select"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Periode Penilaian (
              {db.appSettings.periodeInterval === '3bulan'
                ? 'Per 3 Bulan'
                : 'Per 6 Bulan'}
              )
            </label>
            <select
              id="periode-select"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-sky-200 rounded-lg focus:outline-none focus:border-blue-700"
            >
              {availablePeriodes.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar / Ganti Akun
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar with Light Blue Background */}
        <header className="no-print sticky top-0 z-30 h-16 bg-sky-100 border-b border-sky-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="p-2 -ml-2 text-slate-700 hover:text-slate-950 hover:bg-sky-200/70 rounded-lg lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-600 whitespace-nowrap">
                KinerjaMAN
              </span>
              <span className="hidden sm:inline text-slate-400">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton variant="header" />
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-slate-900">
                {role === 'Admin' ? 'Administrator' : activeEmployee?.nama}
              </p>
              <p className="text-[11px] text-slate-600">
                {role === 'Admin'
                  ? 'Hak Akses Admin'
                  : activeEmployee?.isPenilai
                    ? 'Pegawai · Penilai Kinerja'
                    : `Pegawai · ${activeEmployee?.jabatan}`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {activeSection === 'dashboard' && activeEmployee && (
            <DashboardView
              role={role}
              activeEmployee={activeEmployee}
              periode={periode}
              availablePeriodes={availablePeriodes}
              employees={db.employees}
              kpis={db.kpis}
              summaries={db.summaries}
              prokers={db.prokers}
              lpjs={db.lpjs}
              rabs={db.rabs}
              submissionWindows={db.submissionWindows}
              onNavigate={handleNavigate}
              onUpdateEmployee={updateEmployee}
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
              availablePeriodes={availablePeriodes}
              employees={db.employees}
              kpis={db.kpis}
              submissionWindows={db.submissionWindows}
              onUpdateSubmissionWindow={updateSubmissionWindow}
              onAddKpi={addKpi}
              onCopyKpisBatch={copyKpisBatch}
              onUpdateKpi={updateKpi}
              onDeleteKpi={deleteKpi}
              onNavigateToPenilaian={(empId) =>
                handleNavigate('penilaian', empId)
              }
            />
          )}

          {activeSection === 'proker' && activeEmployee && (
            <ProkerView
              role={role}
              activeEmployee={activeEmployee}
              periode={periode}
              employees={db.employees}
              kpis={db.kpis}
              prokers={db.prokers}
              submissionWindows={db.submissionWindows}
              onUpdateSubmissionWindow={updateSubmissionWindow}
              onAddProker={addProker}
              onUpdateProker={updateProker}
              onDeleteProker={deleteProker}
            />
          )}

          {activeSection === 'lpj' && activeEmployee && (
            <LpjView
              role={role}
              activeEmployee={activeEmployee}
              periode={periode}
              employees={db.employees}
              prokers={db.prokers}
              lpjs={db.lpjs}
              submissionWindows={db.submissionWindows}
              onUpdateSubmissionWindow={updateSubmissionWindow}
              onAddLpj={addLpj}
              onUpdateLpj={updateLpj}
              onDeleteLpj={deleteLpj}
            />
          )}

          {activeSection === 'rab' && activeEmployee && (
            <RabView
              role={role}
              activeEmployee={activeEmployee}
              periode={periode}
              employees={db.employees}
              prokers={db.prokers}
              rabs={db.rabs}
              rabKomponens={db.rabKomponens}
              submissionWindows={db.submissionWindows}
              customLogoUrl={db.appSettings.customLogoUrl}
              onUpdateSubmissionWindow={updateSubmissionWindow}
              onAddRabKomponen={addRabKomponen}
              onDeleteRabKomponen={deleteRabKomponen}
              onAddRab={addRab}
              onUpdateRab={updateRab}
              onDeleteRab={deleteRab}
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
              submissionWindows={db.submissionWindows}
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
              customLogoUrl={db.appSettings.customLogoUrl}
            />
          )}

          {activeSection === 'pengaturan' && role === 'Admin' && (
            <PengaturanView
              submissionWindows={db.submissionWindows}
              appSettings={db.appSettings}
              onUpdateSubmissionWindow={updateSubmissionWindow}
              onUpdateAppSettings={updateAppSettings}
              onSelectPeriode={setPeriode}
            />
          )}
        </main>
      </div>
      <OfflineIndicator />
    </div>
  );
}
