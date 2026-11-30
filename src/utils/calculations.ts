import { KpiItem } from '../types';

export const PERIODES = [
  'Semester Ganjil 2026/2027',
  'Semester Genap 2025/2026',
] as const;

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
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
