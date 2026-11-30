export type UserRole = 'Admin' | 'Pegawai';

export type NavSection =
  | 'dashboard'
  | 'pegawai'
  | 'kpi'
  | 'proker_lpj'
  | 'penilaian'
  | 'rapot';

export type StatusPegawai = 'Tetap' | 'Kontrak' | 'Magang / Honorer';
export type JenisPegawai =
  | 'Guru / Asatidz'
  | 'Tenaga Kependidikan / Staf'
  | 'Pengasuhan / Musyrif';

export interface Employee {
  id: string;
  nama: string;
  tempatTanggalLahir: string;
  alamat: string;
  email: string;
  statusPegawai: StatusPegawai;
  jenisPegawai: JenisPegawai;
  niy: string;
  jabatan: string;
  isPenilai: boolean;
}

export type KpiJenis =
  | 'Kuantitatif'
  | 'Kualitatif'
  | 'Kedisiplinan'
  | 'Programatik';

export type PenilaianStatus = 'Draft' | 'Terkirim' | 'Terverifikasi';

export interface KpiItem {
  id: string;
  employeeId: string;
  periode: string;
  kpi: string;
  sasaranIndikator: string;
  jenis: KpiJenis;
  target: string;
  bobot: number;
  realisasi: string;
  catatanPegawai: string;
  skor: number | null;
  catatanPenilai: string;
  statusPenilaian: PenilaianStatus;
  updatedAt: string;
}

export interface EvaluationSummary {
  id: string;
  employeeId: string;
  periode: string;
  rekomendasi: string;
  namaPenilai: string;
  jabatanPenilai: string;
  statusFinal: PenilaianStatus;
  tanggalFinalisasi: string;
}

export type ProkerStatus =
  | 'Draft'
  | 'Diajukan'
  | 'Disetujui'
  | 'Perlu Revisi';

export interface ProkerItem {
  id: string;
  employeeId: string;
  kpiId?: string;
  periode: string;
  namaProgram: string;
  tujuan: string;
  waktuPelaksanaan: string;
  anggaran: number;
  kebutuhan: string;
  targetOutput: string;
  status: ProkerStatus;
  catatanReview: string;
  createdAt: string;
}

export type LpjStatus =
  | 'Draft'
  | 'Diajukan'
  | 'Terverifikasi'
  | 'Perlu Revisi';

export interface LpjItem {
  id: string;
  prokerId?: string;
  employeeId: string;
  periode: string;
  namaKegiatan: string;
  ringkasanPelaksanaan: string;
  realisasiTarget: string;
  realisasiAnggaran: number;
  kendalaSolusi: string;
  tautanDokumentasi: string;
  status: LpjStatus;
  skorLpj: number | null;
  catatanReview: string;
  submittedAt: string;
}

export interface MahadDatabase {
  employees: Employee[];
  kpis: KpiItem[];
  summaries: EvaluationSummary[];
  prokers: ProkerItem[];
  lpjs: LpjItem[];
}
