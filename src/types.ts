export type UserRole = 'Admin' | 'Pegawai';

export type NavSection =
  | 'dashboard'
  | 'pegawai'
  | 'kpi'
  | 'proker'
  | 'lpj'
  | 'rab'
  | 'penilaian'
  | 'rapot'
  | 'pengaturan';

export type JenisPegawai =
  | 'Pegawai Tetap Yayasan'
  | 'Pegawai Kontrak 1'
  | 'Pegawai Kontrak 2'
  | 'Freelance';

export interface Employee {
  id: string;
  nama: string;
  tempatTanggalLahir: string;
  alamat: string;
  email: string;
  jenisPegawai: JenisPegawai;
  niy: string;
  jabatan: string;
  isPenilai: boolean;
  penilaiTargetIds?: string[];
  username: string;
  password: string;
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
  tautanDokumentasi?: string;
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
  kendalaSolusi: string;
  tautanDokumentasi: string;
  status: LpjStatus;
  skorLpj: number | null;
  catatanReview: string;
  submittedAt: string;
}

export type RabStatus = 'Draft' | 'Diajukan' | 'Disetujui' | 'Ditolak';

export interface RabLineItem {
  id: string;
  komponen: string;
  uraian: string;
  volume: number;
  satuan: string;
  hargaSatuan: number;
}

export interface RabItem {
  id: string;
  employeeId: string;
  prokerId?: string;
  periode: string;
  judulRab: string;
  kategoriAnggaran: string;
  rincianItems: RabLineItem[];
  catatanPegawai: string;
  status: RabStatus;
  catatanAdmin: string;
  updatedAt: string;
}

export interface SubmissionWindowSchedule {
  isOpen: boolean;
  startAt: string;
  endAt: string;
}

export interface SubmissionWindows {
  kpiRealisasi: SubmissionWindowSchedule;
  penilaian: SubmissionWindowSchedule;
  proker: SubmissionWindowSchedule;
  lpj: SubmissionWindowSchedule;
  rab: SubmissionWindowSchedule;
}

export type PeriodeInterval = '3bulan' | '6bulan';

export interface AppSettings {
  customLogoUrl: string | null;
  adminUsername: string;
  adminPassword: string;
  periodeInterval: PeriodeInterval;
  activePeriode: string;
  customPeriodes3Bulan?: string[];
  customPeriodes6Bulan?: string[];
}

export interface MahadDatabase {
  employees: Employee[];
  kpis: KpiItem[];
  summaries: EvaluationSummary[];
  prokers: ProkerItem[];
  lpjs: LpjItem[];
  rabs: RabItem[];
  rabKomponens: string[];
  submissionWindows: SubmissionWindows;
  appSettings: AppSettings;
}
