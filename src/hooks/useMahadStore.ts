import { useEffect, useState } from 'react';
import { INITIAL_MAHAD_DATA } from '../data/seedData';
import {
  Employee,
  EvaluationSummary,
  KpiItem,
  LpjItem,
  MahadDatabase,
  ProkerItem,
  RabItem,
} from '../types';
import { generateId } from '../utils/calculations';

const STORAGE_KEY = 'mahad_annama_kinerja_db_v1';

function loadDatabase(): MahadDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_MAHAD_DATA;
    const parsed = JSON.parse(raw) as Partial<MahadDatabase>;
    if (!parsed || !Array.isArray(parsed.employees)) {
      return INITIAL_MAHAD_DATA;
    }
    return {
      employees: (parsed.employees ?? INITIAL_MAHAD_DATA.employees).map(
        (emp) => {
          const seedMatch = INITIAL_MAHAD_DATA.employees.find(
            (s) => s.id === emp.id,
          );
          return {
            ...emp,
            isPenilai:
              typeof emp.isPenilai === 'boolean'
                ? emp.isPenilai
                : emp.id === 'emp-1',
            username:
              emp.username ||
              seedMatch?.username ||
              emp.niy.toLowerCase().replace(/[^a-z0-9]/g, ''),
            password: emp.password || seedMatch?.password || '123456',
          };
        },
      ),
      kpis: parsed.kpis ?? INITIAL_MAHAD_DATA.kpis,
      summaries: parsed.summaries ?? INITIAL_MAHAD_DATA.summaries,
      prokers: parsed.prokers ?? INITIAL_MAHAD_DATA.prokers,
      lpjs: parsed.lpjs ?? INITIAL_MAHAD_DATA.lpjs,
      rabs: parsed.rabs ?? INITIAL_MAHAD_DATA.rabs,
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

  const resetToDefault = () => {
    setDb(INITIAL_MAHAD_DATA);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MAHAD_DATA));
  };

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
      employees: prev.employees.filter((e) => e.id !== id),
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

  return {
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
    addRab,
    updateRab,
    deleteRab,
  };
}
