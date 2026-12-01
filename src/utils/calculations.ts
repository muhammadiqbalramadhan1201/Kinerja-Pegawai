import { AppSettings, KpiItem, SubmissionWindowSchedule } from '../types';

export const PERIODES_6_BULAN = [
  'Semester Ganjil 2026/2027',
  'Semester Genap 2025/2026',
  'Semester Ganjil 2025/2026',
  'Semester Genap 2024/2025',
  'Semester Genap 2023/2024',
] as const;

export const PERIODES_3_BULAN = [
  'Triwulan IV 2026 (Okt–Des 2026)',
  'Triwulan III 2026 (Jul–Sep 2026)',
  'Triwulan II 2026 (Apr–Jun 2026)',
  'Triwulan I 2026 (Jan–Mar 2026)',
  'Triwulan IV 2025 (Okt–Des 2025)',
  'Triwulan III 2025 (Jul–Sep 2025)',
  'Triwulan II 2025 (Apr–Jun 2025)',
  'Triwulan I 2025 (Jan–Mar 2025)',
] as const;

export const PERIODES = PERIODES_6_BULAN;

export function getPeriodesBySettings(
  appSettings: Pick<
    AppSettings,
    'periodeInterval' | 'customPeriodes3Bulan' | 'customPeriodes6Bulan'
  >,
): string[] {
  const interval = appSettings.periodeInterval ?? '6bulan';
  const defaults =
    interval === '3bulan' ? [...PERIODES_3_BULAN] : [...PERIODES_6_BULAN];
  const customs =
    interval === '3bulan'
      ? (appSettings.customPeriodes3Bulan ?? [])
      : (appSettings.customPeriodes6Bulan ?? []);
  return Array.from(new Set([...customs, ...defaults]));
}

export function extractAcademicYear(periode: string): string {
  const academicMatch = periode.match(/\d{4}\/\d{4}/);
  if (academicMatch) return academicMatch[0];
  const yearMatch = periode.match(/\b(20\d{2})\b/);
  return yearMatch ? yearMatch[1] : periode;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatRupiahCompact(amount: number): string {
  if (!amount) return 'Rp 0';
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')} jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)} rb`;
  }
  return formatRupiah(amount);
}

export function formatTanggalIndo(isoOrDate: string): string {
  if (!isoOrDate) return '-';
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeIndo(isoLocal: string): string {
  if (!isoLocal) return '-';
  const date = new Date(isoLocal);
  if (Number.isNaN(date.getTime())) return isoLocal;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatHoursCountdown(ms: number): string {
  if (ms <= 0) return '0 jam';
  const totalMinutes = Math.ceil(ms / 60000);
  if (totalMinutes < 60) {
    return `${totalMinutes} menit`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  if (totalHours < 24) {
    return remMinutes > 0
      ? `${totalHours} jam ${remMinutes} menit`
      : `${totalHours} jam`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return `${totalHours} jam (${days} hari ${remHours} jam)`;
}

export interface WindowRuntimeStatus {
  state: 'upcoming' | 'open' | 'closed';
  isOpenNow: boolean;
  msToOpen: number;
  msToClose: number;
  badgeLabel: string;
}

export function getWindowRuntimeStatus(
  schedule: SubmissionWindowSchedule,
  nowMs: number = Date.now(),
): WindowRuntimeStatus {
  if (!schedule.isOpen) {
    return {
      state: 'closed',
      isOpenNow: false,
      msToOpen: 0,
      msToClose: 0,
      badgeLabel: 'Ditutup Admin',
    };
  }

  const startMs = schedule.startAt ? new Date(schedule.startAt).getTime() : NaN;
  const endMs = schedule.endAt ? new Date(schedule.endAt).getTime() : NaN;

  if (!Number.isNaN(startMs) && nowMs < startMs) {
    return {
      state: 'upcoming',
      isOpenNow: false,
      msToOpen: startMs - nowMs,
      msToClose: !Number.isNaN(endMs) ? Math.max(0, endMs - nowMs) : 0,
      badgeLabel: 'Menunggu Dibuka',
    };
  }

  if (!Number.isNaN(endMs) && nowMs > endMs) {
    return {
      state: 'closed',
      isOpenNow: false,
      msToOpen: 0,
      msToClose: 0,
      badgeLabel: 'Periode Berakhir',
    };
  }

  return {
    state: 'open',
    isOpenNow: true,
    msToOpen: 0,
    msToClose: !Number.isNaN(endMs) ? Math.max(0, endMs - nowMs) : 0,
    badgeLabel: 'Sedang Dibuka',
  };
}

export function calculateWeightedScore(skor: number | null, bobot: number): number {
  if (skor === null || Number.isNaN(skor)) return 0;
  return Number(((skor * bobot) / 100).toFixed(2));
}

export function calculateEmployeeKpiMetrics(kpis: KpiItem[]) {
  const totalBobot = kpis.reduce((sum, item) => sum + Number(item.bobot || 0), 0);
  const scoredItems = kpis.filter((item) => item.skor !== null);
  const totalNilaiAkhir = kpis.reduce(
    (sum, item) => sum + calculateWeightedScore(item.skor, item.bobot),
    0,
  );
  const roundedTotal = Number(totalNilaiAkhir.toFixed(2));

  return {
    totalBobot,
    scoredCount: scoredItems.length,
    totalCount: kpis.length,
    totalNilaiAkhir: roundedTotal,
    predikat: getPredikatKinerja(roundedTotal, scoredItems.length > 0),
  };
}

export interface PredikatInfo {
  label: string;
  arab: string;
  tone: 'emerald' | 'teal' | 'amber' | 'rose' | 'slate';
  description: string;
}

export function getPredikatKinerja(
  score: number,
  hasScoredItems = true,
): PredikatInfo {
  if (!hasScoredItems) {
    return {
      label: 'Belum Dinilai',
      arab: '-',
      tone: 'slate',
      description: 'Menunggu proses penilaian oleh penilai.',
    };
  }
  if (score >= 90) {
    return {
      label: 'Sangat Baik',
      arab: 'Mumtaz',
      tone: 'emerald',
      description: 'Melampaui standar kinerja dan amanah kelembagaan.',
    };
  }
  if (score >= 80) {
    return {
      label: 'Baik',
      arab: 'Jayyid Jiddan',
      tone: 'teal',
      description: 'Memenuhi target utama dengan konsistensi kerja baik.',
    };
  }
  if (score >= 70) {
    return {
      label: 'Cukup',
      arab: 'Jayyid',
      tone: 'amber',
      description: 'Memenuhi standar minimal; perlu peningkatan pada aspek tertentu.',
    };
  }
  if (score >= 60) {
    return {
      label: 'Kurang',
      arab: 'Maqbul',
      tone: 'rose',
      description: 'Belum mencapai target indikator; memerlukan pendampingan.',
    };
  }
  return {
    label: 'Perlu Pembinaan',
    arab: "Dha'if",
    tone: 'rose',
    description: 'Diperlukan evaluasi intensif dan pembinaan kinerja.',
  };
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}
