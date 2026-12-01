import { useEffect, useState } from 'react';
import { INITIAL_MAHAD_DATA } from '../data/seedData';
import {
  AppSettings,
  Employee,
  EvaluationSummary,
  JenisPegawai,
  KpiItem,
  LpjItem,
  MahadDatabase,
  ProkerItem,
  RabItem,
  SubmissionWindowSchedule,
  SubmissionWindows,
} from '../types';
import { generateId } from '../utils/calculations';

const LEGACY_STORAGE_KEY = 'mahad_annama_kinerja_db_v1';
const STORAGE_KEY = 'mahad_annama_kinerja_db_v2';

function normalizeJenisPegawai(
  rawJenis?: string,
  legacyStatus?: string,
): JenisPegawai {
  const candidate = (rawJenis || legacyStatus || '').trim();
  const lower = candidate.toLowerCase();
  if (lower === 'pegawai tetap yayasan' || lower === 'tetap') {
    return 'Pegawai Tetap Yayasan';
  }
  if (lower === 'pegawai kontrak 1') {
    return 'Pegawai Kontrak 1';
  }
  if (lower === 'pegawai kontrak 2' || lower === 'kontrak') {
    return 'Pegawai Kontrak 2';
  }
  if (lower === 'freelance' || lower === 'magang / honorer') {
    return 'Freelance';
  }
  return 'Pegawai Tetap Yayasan';
}

function loadDatabase(): MahadDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Carry over custom logo / windows / RAB komponen from v1 if the user already customized them
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        try {
          const legacyParsed = JSON.parse(legacyRaw) as Partial<MahadDatabase>;
          return {
            ...INITIAL_MAHAD_DATA,
            rabKomponens:
              legacyParsed.rabKomponens ?? INITIAL_MAHAD_DATA.rabKomponens,
            appSettings: {
              ...INITIAL_MAHAD_DATA.appSettings,
              customLogoUrl:
                legacyParsed.appSettings?.customLogoUrl ??
                INITIAL_MAHAD_DATA.appSettings.customLogoUrl,
            },
          };
        } catch {
          return INITIAL_MAHAD_DATA;
        }
      }
      return INITIAL_MAHAD_DATA;
    }

    const parsed = JSON.parse(raw) as Partial<MahadDatabase>;
    if (!parsed || !Array.isArray(parsed.employees)) {
      return INITIAL_MAHAD_DATA;
    }

    const rawWin = parsed.submissionWindows as
      | (Partial<SubmissionWindows> & {
          prokerOpen?: boolean;
          lpjOpen?: boolean;
          rabOpen?: boolean;
        })
      | undefined;

    const submissionWindows: SubmissionWindows = {
      kpiRealisasi:
        rawWin?.kpiRealisasi ?? INITIAL_MAHAD_DATA.submissionWindows.kpiRealisasi,
      penilaian:
        rawWin?.penilaian ?? INITIAL_MAHAD_DATA.submissionWindows.penilaian,
      proker:
        rawWin?.proker ??
        ({
          ...INITIAL_MAHAD_DATA.submissionWindows.proker,
          isOpen:
            typeof rawWin?.prokerOpen === 'boolean'
              ? rawWin.prokerOpen
              : INITIAL_MAHAD_DATA.submissionWindows.proker.isOpen,
        }),
      lpj:
        rawWin?.lpj ??
        ({
          ...INITIAL_MAHAD_DATA.submissionWindows.lpj,
          isOpen:
            typeof rawWin?.lpjOpen === 'boolean'
              ? rawWin.lpjOpen
              : INITIAL_MAHAD_DATA.submissionWindows.lpj.isOpen,
        }),
      rab:
        rawWin?.rab ??
        ({
          ...INITIAL_MAHAD_DATA.submissionWindows.rab,
          isOpen:
            typeof rawWin?.rabOpen === 'boolean'
              ? rawWin.rabOpen
              : INITIAL_MAHAD_DATA.submissionWindows.rab.isOpen,
        }),
    };

    const rawEmployees = parsed.employees ?? INITIAL_MAHAD_DATA.employees;

    return {
      employees: rawEmployees.map((emp) => {
        const legacyEmp = emp as Employee & { statusPegawai?: string };
        const seedMatch = INITIAL_MAHAD_DATA.employees.find(
          (s) => s.id === emp.id,
        );
        const resolvedPenilai =
          typeof emp.isPenilai === 'boolean' ? emp.isPenilai : false;
        const resolvedTargets = Array.isArray(emp.penilaiTargetIds)
          ? emp.penilaiTargetIds.filter((tid) => tid !== emp.id)
          : [];
        const resolvedJenis = normalizeJenisPegawai(
          legacyEmp.jenisPegawai,
          legacyEmp.statusPegawai,
        );

        const { statusPegawai: _removedStatus, ...cleanEmp } = legacyEmp;
        void _removedStatus;

        const cleanNiy = (emp.niy ?? '').trim();
        return {
          ...cleanEmp,
          niy: cleanNiy,
          jenisPegawai: resolvedJenis,
          isPenilai: resolvedPenilai,
          penilaiTargetIds: resolvedTargets,
          username:
            emp.username ||
            seedMatch?.username ||
            (cleanNiy
              ? cleanNiy.toLowerCase().replace(/[^a-z0-9]/g, '')
              : '') ||
            emp.nama.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) ||
            'pegawai',
          password: emp.password || seedMatch?.password || '123456',
        };
      }),
      kpis: parsed.kpis ?? INITIAL_MAHAD_DATA.kpis,
      summaries: parsed.summaries ?? INITIAL_MAHAD_DATA.summaries,
      prokers: parsed.prokers ?? INITIAL_MAHAD_DATA.prokers,
      lpjs: parsed.lpjs ?? INITIAL_MAHAD_DATA.lpjs,
      rabs: (parsed.rabs ?? INITIAL_MAHAD_DATA.rabs).map((r) => ({
        ...r,
        rincianItems: (r.rincianItems ?? []).map((item) => ({
          ...item,
          komponen: item.komponen || 'Perlengkapan',
        })),
      })),
      rabKomponens: parsed.rabKomponens ?? INITIAL_MAHAD_DATA.rabKomponens,
      submissionWindows,
      appSettings: {
        customLogoUrl:
          parsed.appSettings?.customLogoUrl ??
          INITIAL_MAHAD_DATA.appSettings.customLogoUrl,
        adminUsername:
          parsed.appSettings?.adminUsername ||
          INITIAL_MAHAD_DATA.appSettings.adminUsername,
        adminPassword:
          parsed.appSettings?.adminPassword ||
          INITIAL_MAHAD_DATA.appSettings.adminPassword,
        periodeInterval:
          parsed.appSettings?.periodeInterval === '3bulan'
            ? '3bulan'
            : '6bulan',
        activePeriode:
          parsed.appSettings?.activePeriode ||
          INITIAL_MAHAD_DATA.appSettings.activePeriode,
        customPeriodes3Bulan: Array.isArray(
          parsed.appSettings?.customPeriodes3Bulan,
        )
          ? parsed.appSettings.customPeriodes3Bulan
          : [],
        customPeriodes6Bulan: Array.isArray(
          parsed.appSettings?.customPeriodes6Bulan,
        )
          ? parsed.appSettings.customPeriodes6Bulan
          : [],
      },
    };
  } catch {
    return INITIAL_MAHAD_DATA;
  }
}

export function useMahadStore() {
  const [db, setDb] = useState<MahadDatabase>(() => loadDatabase());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [db]);

  // Employee CRUD
  const addEmployee = (data: Omit<Employee, 'id'>) => {
    const newEmployee: Employee = { ...data, id: generateId('emp') };
    setDb((prev) => ({
      ...prev,
      employees: [...prev.employees, newEmployee],
    }));
    return newEmployee;
  };

  const updateEmployee = (id: string, data: Partial<Omit<Employee, 'id'>>) => {
    setDb((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === id ? { ...e, ...data } : e)),
    }));
  };

  const deleteEmployee = (id: string) => {
    setDb((prev) => ({
      ...prev,
      employees: prev.employees
        .filter((e) => e.id !== id)
        .map((e) => ({
          ...e,
          penilaiTargetIds: (e.penilaiTargetIds ?? []).filter(
            (tid) => tid !== id,
          ),
        })),
      kpis: prev.kpis.filter((k) => k.employeeId !== id),
      summaries: prev.summaries.filter((s) => s.employeeId !== id),
      prokers: prev.prokers.filter((p) => p.employeeId !== id),
      lpjs: prev.lpjs.filter((l) => l.employeeId !== id),
      rabs: prev.rabs.filter((r) => r.employeeId !== id),
    }));
  };

  // KPI CRUD & Scoring
  const addKpi = (
    data: Omit<
      KpiItem,
      | 'id'
      | 'realisasi'
      | 'catatanPegawai'
      | 'skor'
      | 'catatanPenilai'
      | 'statusPenilaian'
      | 'updatedAt'
    > & {
      realisasi?: string;
      catatanPegawai?: string;
    },
    targetEmployeeIds?: string[],
  ) => {
    const ids =
      targetEmployeeIds && targetEmployeeIds.length > 0
        ? targetEmployeeIds
        : [data.employeeId];

    const newItems: KpiItem[] = ids.map((empId) => ({
      id: generateId('kpi'),
      employeeId: empId,
      periode: data.periode,
      kpi: data.kpi,
      sasaranIndikator: data.sasaranIndikator,
      jenis: data.jenis,
      target: data.target,
      bobot: Number(data.bobot),
      realisasi: data.realisasi ?? '',
      catatanPegawai: data.catatanPegawai ?? '',
      tautanDokumentasi: data.tautanDokumentasi ?? '',
      skor: null,
      catatanPenilai: '',
      statusPenilaian: 'Draft',
      updatedAt: new Date().toISOString(),
    }));

    setDb((prev) => ({
      ...prev,
      kpis: [...prev.kpis, ...newItems],
    }));
  };

  const copyKpisBatch = (
    items: Omit<
      KpiItem,
      | 'id'
      | 'realisasi'
      | 'catatanPegawai'
      | 'tautanDokumentasi'
      | 'skor'
      | 'catatanPenilai'
      | 'statusPenilaian'
      | 'updatedAt'
    >[],
  ) => {
    if (items.length === 0) return;
    const nowIso = new Date().toISOString();
    const created: KpiItem[] = items.map((item, idx) => ({
      id: `${generateId('kpi')}-${idx}`,
      employeeId: item.employeeId,
      periode: item.periode,
      kpi: item.kpi,
      sasaranIndikator: item.sasaranIndikator,
      jenis: item.jenis,
      target: item.target,
      bobot: Number(item.bobot),
      realisasi: '',
      catatanPegawai: '',
      tautanDokumentasi: '',
      skor: null,
      catatanPenilai: '',
      statusPenilaian: 'Draft',
      updatedAt: nowIso,
    }));
    setDb((prev) => ({
      ...prev,
      kpis: [...prev.kpis, ...created],
    }));
  };

  const updateKpi = (id: string, data: Partial<Omit<KpiItem, 'id'>>) => {
    setDb((prev) => ({
      ...prev,
      kpis: prev.kpis.map((k) =>
        k.id === id
          ? { ...k, ...data, updatedAt: new Date().toISOString() }
          : k,
      ),
    }));
  };

  const deleteKpi = (id: string) => {
    setDb((prev) => ({
      ...prev,
      kpis: prev.kpis.filter((k) => k.id !== id),
    }));
  };

  // Evaluation Summary (Rapot notes & finalization)
  const upsertEvaluationSummary = (
    employeeId: string,
    periode: string,
    data: Partial<Omit<EvaluationSummary, 'id' | 'employeeId' | 'periode'>>,
  ) => {
    setDb((prev) => {
      const existing = prev.summaries.find(
        (s) => s.employeeId === employeeId && s.periode === periode,
      );
      if (existing) {
        return {
          ...prev,
          summaries: prev.summaries.map((s) =>
            s.id === existing.id ? { ...s, ...data } : s,
          ),
        };
      }
      const created: EvaluationSummary = {
        id: generateId('sum'),
        employeeId,
        periode,
        rekomendasi: data.rekomendasi ?? '',
        namaPenilai: data.namaPenilai ?? 'Ust. Ahmad Fauzan, Lc., M.Pd.',
        jabatanPenilai: data.jabatanPenilai ?? "Mudir Ma'had",
        statusFinal: data.statusFinal ?? 'Draft',
        tanggalFinalisasi:
          data.tanggalFinalisasi ?? new Date().toISOString().slice(0, 10),
      };
      return {
        ...prev,
        summaries: [...prev.summaries, created],
      };
    });
  };

  // Program Kerja CRUD
  const addProker = (data: Omit<ProkerItem, 'id' | 'createdAt'>) => {
    const newItem: ProkerItem = {
      ...data,
      id: generateId('prok'),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({
      ...prev,
      prokers: [newItem, ...prev.prokers],
    }));
  };

  const updateProker = (id: string, data: Partial<Omit<ProkerItem, 'id'>>) => {
    setDb((prev) => ({
      ...prev,
      prokers: prev.prokers.map((p) => (p.id === id ? { ...p, ...data } : p)),
    }));
  };

  const deleteProker = (id: string) => {
    setDb((prev) => ({
      ...prev,
      prokers: prev.prokers.filter((p) => p.id !== id),
    }));
  };

  // LPJ CRUD
  const addLpj = (data: Omit<LpjItem, 'id' | 'submittedAt'>) => {
    const newItem: LpjItem = {
      ...data,
      id: generateId('lpj'),
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({
      ...prev,
      lpjs: [newItem, ...prev.lpjs],
    }));
  };

  const updateLpj = (id: string, data: Partial<Omit<LpjItem, 'id'>>) => {
    setDb((prev) => ({
      ...prev,
      lpjs: prev.lpjs.map((l) => (l.id === id ? { ...l, ...data } : l)),
    }));
  };

  const deleteLpj = (id: string) => {
    setDb((prev) => ({
      ...prev,
      lpjs: prev.lpjs.filter((l) => l.id !== id),
    }));
  };

  // RAB CRUD
  const addRab = (data: Omit<RabItem, 'id' | 'updatedAt'>) => {
    const newItem: RabItem = {
      ...data,
      id: generateId('rab'),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({
      ...prev,
      rabs: [newItem, ...prev.rabs],
    }));
  };

  const updateRab = (id: string, data: Partial<Omit<RabItem, 'id'>>) => {
    setDb((prev) => ({
      ...prev,
      rabs: prev.rabs.map((r) =>
        r.id === id
          ? { ...r, ...data, updatedAt: new Date().toISOString().slice(0, 10) }
          : r,
      ),
    }));
  };

  const deleteRab = (id: string) => {
    setDb((prev) => ({
      ...prev,
      rabs: prev.rabs.filter((r) => r.id !== id),
    }));
  };

  // RAB Komponen Management (Admin)
  const addRabKomponen = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setDb((prev) => {
      if (
        prev.rabKomponens.some((k) => k.toLowerCase() === clean.toLowerCase())
      ) {
        return prev;
      }
      return {
        ...prev,
        rabKomponens: [...prev.rabKomponens, clean],
      };
    });
  };

  const deleteRabKomponen = (name: string) => {
    setDb((prev) => ({
      ...prev,
      rabKomponens: prev.rabKomponens.filter((k) => k !== name),
    }));
  };

  // Submission Windows (Open/Close Proker, LPJ, RAB with date/time schedules)
  const updateSubmissionWindow = (
    key: keyof SubmissionWindows,
    patch: Partial<SubmissionWindowSchedule>,
  ) => {
    setDb((prev) => ({
      ...prev,
      submissionWindows: {
        ...prev.submissionWindows,
        [key]: {
          ...prev.submissionWindows[key],
          ...patch,
        },
      },
    }));
  };

  // App Settings (Logo upload / reset)
  const updateAppSettings = (patch: Partial<AppSettings>) => {
    setDb((prev) => ({
      ...prev,
      appSettings: { ...prev.appSettings, ...patch },
    }));
  };

  return {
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
  };
}
