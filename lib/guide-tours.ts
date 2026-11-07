import type { LucideIcon } from "lucide-react";
import type { AppLocale } from "@/lib/types";
import {
  GUIDE_TOURS_EN,
  MAIN_GUIDE_STEPS_EN,
} from "@/lib/guide-tours-en";
import {
  ArrowLeftRightIcon,
  BanknoteIcon,
  BarChart3Icon,
  CompassIcon,
  HandCoinsIcon,
  HistoryIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  PiggyBankIcon,
  SettingsIcon,
  SparklesIcon,
  TagsIcon,
  TargetIcon,
} from "lucide-react";

export const MAIN_STEP_KEY = "money-tracker-guide-step";
export const TOUR_PROGRESS_KEY = "money-tracker-guide-tours-v2";
export const ACTIVE_TOUR_KEY = "money-tracker-guide-active-tour";

export type GuideTourId =
  | "dashboard"
  | "transaksi"
  | "pemasukan"
  | "anggaran"
  | "hutang"
  | "tabungan"
  | "goals"
  | "laporan"
  | "histori"
  | "kategori"
  | "pengaturan"
  | "navigasi";

export interface GuideStep {
  target?: string;
  title: string;
  description: string;
  /** Show the explanation even when the target is not rendered yet. */
  optional?: boolean;
}

export interface GuideTour {
  id: GuideTourId;
  /** `null` keeps the tour available on every dashboard page. */
  route: string | null;
  label: string;
  description: string;
  icon: LucideIcon;
  steps: GuideStep[];
}

export interface MainGuideStep {
  title: string;
  description: string;
  tourId?: GuideTourId;
  cta?: string;
  icon: LucideIcon;
}

export interface TourProgressEntry {
  step: number;
  completed: boolean;
}

export type TourProgress = Partial<Record<GuideTourId, TourProgressEntry>>;

export const MAIN_GUIDE_STEPS: MainGuideStep[] = [
  {
    title: "Selamat datang di Ainzz's Planner",
    description:
      "Kelola pemasukan, pengeluaran, tabungan, Target, dan hutang/tagihan dalam satu tempat. Mulai dari alur singkat, atau pilih fitur mana pun untuk melihat tur halamannya.",
    icon: SparklesIcon,
  },
  {
    title: "1. Atur pemasukan bulanan",
    description:
      "Masukkan gaji atau pemasukan rutin. Sistem menambahkannya otomatis setiap bulan dan memakainya sebagai dasar anggaran persentase.",
    tourId: "pemasukan",
    cta: "Buka Pemasukan & mulai tur",
    icon: BanknoteIcon,
  },
  {
    title: "2. Buat rekening tabungan",
    description:
      "Catat rekening bank, deposito, atau investasi. Setiap rekening punya kategori sendiri sehingga transaksi tabungan tetap sinkron.",
    tourId: "tabungan",
    cta: "Buka Tabungan & mulai tur",
    icon: LandmarkIcon,
  },
  {
    title: "3. Tentukan Target",
    description:
      "Target adalah rencana. Target tidak dihitung sebagai pengeluaran sampai Anda benar-benar menyetor dana ke rekening tabungan.",
    tourId: "goals",
    cta: "Buka Target & mulai tur",
    icon: TargetIcon,
  },
  {
    title: "4. Atur anggaran",
    description:
      "Pilih batas nominal atau persentase dari pemasukan. Mode Fleksibel memberi peringatan, sedangkan mode Ketat menolak transaksi yang melebihi batas.",
    tourId: "anggaran",
    cta: "Buka Anggaran & mulai tur",
    icon: TargetIcon,
  },
  {
    title: "5. Catat transaksi & hutang/tagihan",
    description:
      "Gunakan tab Transaksi untuk pengeluaran, pemasukan, tabungan, Target, atau hutang/tagihan. Pembayaran hutang/tagihan bisa dicicil dan progresnya terlacak.",
    tourId: "transaksi",
    cta: "Buka Transaksi & mulai tur",
    icon: ArrowLeftRightIcon,
  },
  {
    title: "6. Pantau laporan",
    description:
      "Halaman Laporan merangkum tren, distribusi kategori, dan perilaku belanja. Gunakan pemilih 1, 3, 6, atau 12 bulan untuk melihat pola keuangan Anda.",
    tourId: "laporan",
    cta: "Buka Laporan & mulai tur",
    icon: BarChart3Icon,
  },
  {
    title: "7. Rapikan kategori",
    description:
      "Kelola kategori pemasukan dan pengeluaran agar laporan lebih rapi. Pengaturan profil, bahasa, tema, dan mata uang tersedia di tab Semua fitur.",
    tourId: "kategori",
    cta: "Buka Kategori & mulai tur",
    icon: TagsIcon,
  },
  {
    title: "8. Pantau lewat Dashboard",
    description:
      "Dashboard merangkum arus kas, saldo tabungan, status anggaran, Target, dan hutang/tagihan terdekat. Anda bisa membuka panduan ini lagi dari menu profil atau ikon bantuan.",
    tourId: "dashboard",
    cta: "Buka Dashboard & mulai tur",
    icon: LayoutDashboardIcon,
  },
];

export const GUIDE_TOURS: GuideTour[] = [
  {
    id: "dashboard",
    route: "/dashboard",
    label: "Dashboard",
    description: "Ringkasan arus kas, anggaran, Target, dan tabungan.",
    icon: LayoutDashboardIcon,
    steps: [
      {
        target: '[data-tour="dashboard-header"]',
        title: "Ringkasan bulan berjalan",
        description:
          "Bagian atas menampilkan bulan yang sedang diringkas. Semua angka di bawah mengikuti bulan ini.",
      },
      {
        target: '[data-tour="dashboard-actions"]',
        title: "Aksi cepat",
        description:
          "Gunakan Catat Transaksi untuk membuka form transaksi, atau Lihat Laporan untuk masuk ke halaman analisis.",
      },
      {
        target: '[data-tour="dashboard-metrics"]',
        title: "Empat angka utama",
        description:
          "Saldo bersih, total pemasukan, total pengeluaran, dan tabungan bulan ini. Warna hijau berarti pemasukan, merah pengeluaran, biru tabungan.",
      },
      {
        target: '[data-tour="dashboard-getting-started"]',
        title: "Checklist langkah awal",
        description:
          "Checklist ini menunjukkan langkah yang belum selesai. Sembunyikan jika tidak diperlukan. Panduan lengkap tetap bisa dibuka dari menu profil.",
        optional: true,
      },
      {
        target: '[data-tour="dashboard-trend"]',
        title: "Tren arus kas 6 bulan",
        description:
          "Bandingkan pemasukan dan pengeluaran enam bulan terakhir untuk melihat arah keuangan Anda.",
      },
      {
        target: '[data-tour="dashboard-categories"]',
        title: "Kategori pengeluaran",
        description:
          "Lihat kategori yang paling banyak memakai uang bulan ini. Klik Laporan untuk analisis yang lebih lengkap.",
      },
      {
        target: '[data-tour="dashboard-recent"]',
        title: "Transaksi terkini",
        description:
          "Lima transaksi terakhir ditampilkan di sini. Klik Lihat Semua untuk membuka seluruh riwayat transaksi.",
      },
      {
        target: '[data-tour="dashboard-debt"]',
        title: "Pengingat hutang/tagihan",
        description:
          "Hutang/tagihan terdekat jatuh tempo muncul di sini. Klik Kelola untuk membayar, melunasi, atau melihat riwayat pembayaran.",
      },
      {
        target: '[data-tour="dashboard-budget"]',
        title: "Status anggaran",
        description:
          "Pantau kategori yang masih aman, mendekati batas, atau sudah melewati anggaran bulan ini.",
      },
      {
        target: '[data-tour="dashboard-goals"]',
        title: "Progres Target",
        description:
          "Target finansial dan capaiannya diringkas di sini. Setoran Target tetap tercatat sebagai transaksi tabungan.",
      },
      {
        target: '[data-tour="dashboard-savings"]',
        title: "Saldo tabungan",
        description:
          "Total saldo rekening bank, deposito, dan investasi. Klik Kelola untuk menambah rekening atau mencatat setoran.",
      },
    ],
  },
  {
    id: "transaksi",
    route: "/transaksi",
    label: "Transaksi",
    description: "Catat, filter, edit, dan hapus semua arus kas.",
    icon: ArrowLeftRightIcon,
    steps: [
      {
        target: '[data-tour="transaksi-header"]',
        title: "Pusat arus kas",
        description:
          "Halaman ini menampung pengeluaran, pemasukan, tabungan, Target, dan hutang/tagihan dalam satu daftar.",
      },
      {
        target: '[data-tour="transaksi-stats"]',
        title: "Ringkasan yang mengikuti filter",
        description:
          "Angka ringkasan berubah mengikuti filter aktif. Jika filter kosong, angkanya adalah total seluruh periode yang dipilih.",
      },
      {
        target: '[data-tour="transaksi-filters"]',
        title: "Cari dan filter",
        description:
          "Cari berdasarkan keterangan, pilih bulan, jenis transaksi, atau kategori. Tombol Reset Filter mengembalikan semua filter.",
      },
      {
        target: '[data-tour="transaksi-add"]',
        title: "Catat transaksi",
        description:
          "Form memiliki tab Pengeluaran, Pemasukan, Tabungan, Target, dan Hutang/Tagihan. Isi tanggal, kategori, nominal, dan keterangan. Tab tabungan dan Target memakai rekening atau target yang sudah dibuat.",
      },
      {
        target: '[data-tour="transaksi-table"]',
        title: "Daftar transaksi",
        description:
          "Setiap baris menampilkan tanggal, keterangan, kategori, jenis, dan nominal. Transaksi pemasukan bertanda positif, pengeluaran negatif.",
      },
      {
        target: '[data-tour="transaksi-row-actions"]',
        title: "Edit dan hapus",
        description:
          "Gunakan ikon pensil untuk mengoreksi transaksi dan ikon tempat sampah untuk menghapus. Transaksi hutang/tagihan diarahkan ke halaman Hutang/Tagihan.",
      },
      {
        target: '[data-tour="transaksi-pagination"]',
        title: "Navigasi halaman",
        description:
          "Jika transaksi lebih dari 20, gunakan tombol Sebelumnya dan Selanjutnya. Filter baru selalu kembali ke halaman pertama.",
        optional: true,
      },
    ],
  },
  {
    id: "pemasukan",
    route: "/pemasukan",
    label: "Pemasukan",
    description: "Atur pemasukan rutin yang tercatat otomatis.",
    icon: BanknoteIcon,
    steps: [
      {
        target: '[data-tour="pemasukan-header"]',
        title: "Pemasukan rutin",
        description:
          "Pemasukan di halaman ini adalah jadwal, bukan transaksi biasa. Sistem memakainya sebagai dasar anggaran persentase.",
      },
      {
        target: '[data-tour="pemasukan-stats"]',
        title: "Rencana vs realisasi",
        description:
          "Bandingkan pemasukan yang direncanakan, yang sudah tercatat bulan ini, jumlah jadwal aktif, dan jadwal otomatis.",
      },
      {
        target: '[data-tour="pemasukan-add"]',
        title: "Tambah jadwal",
        description:
          "Tentukan nama, kategori, nominal, tanggal posting, periode berlaku, dan apakah pemasukan diposting otomatis setiap bulan.",
      },
      {
        target: '[data-tour="pemasukan-post"]',
        title: "Posting manual",
        description:
          "Tombol ini memposting jadwal yang belum tercatat bulan ini. Jadwal yang tanggalnya belum tiba tetap menunggu.",
      },
      {
        target: '[data-tour="pemasukan-list"]',
        title: "Kartu pemasukan",
        description:
          "Setiap kartu menunjukkan status Aktif/Dijeda, Otomatis, status posting, nominal, tanggal, periode, dan catatan. Ikon pensil dan tempat sampah untuk mengubah atau menghapus jadwal.",
      },
    ],
  },
  {
    id: "anggaran",
    route: "/anggaran",
    label: "Anggaran",
    description: "Batas pengeluaran bulanan per kategori.",
    icon: TargetIcon,
    steps: [
      {
        target: '[data-tour="anggaran-header"]',
        title: "Anggaran per bulan",
        description:
          "Pilih bulan dengan pemilih bulan. Total anggaran tidak boleh melebihi dasar pemasukan bulan tersebut.",
      },
      {
        target: '[data-tour="anggaran-mode"]',
        title: "Mode Fleksibel atau Ketat",
        description:
          "Fleksibel hanya memberi peringatan saat melewati batas. Ketat menolak transaksi yang melebihi batas. Setiap anggaran juga bisa memakai pengaturan sendiri.",
      },
      {
        target: '[data-tour="anggaran-stats"]',
        title: "Ringkasan anggaran",
        description:
          "Lihat total anggaran, total terpakai, sisa anggaran, dan jumlah kategori yang melewati batas. Persentase alokasi dihitung dari pemasukan.",
      },
      {
        target: '[data-tour="anggaran-add"]',
        title: "Tambah anggaran",
        description:
          "Pilih kategori pengeluaran lalu tentukan batas nominal atau persentase dari pemasukan. Anggaran yang sudah ada bisa diedit atau dihapus.",
      },
      {
        target: '[data-tour="anggaran-list"]',
        title: "Kartu anggaran",
        description:
          "Setiap kartu menunjukkan batas, terpakai, sisa, dan progres. Pembayaran hutang/tagihan dihitung ke kategori Hutang/Tagihan.",
      },
    ],
  },
  {
    id: "hutang",
    route: "/hutang",
    label: "Hutang/Tagihan",
    description: "Pantau jatuh tempo dan pembayaran cicilan.",
    icon: HandCoinsIcon,
    steps: [
      {
        target: '[data-tour="hutang-header"]',
        title: "Hutang dan tagihan",
        description:
          "Catat pinjaman atau tagihan yang harus dibayar. Jatuh tempo dan sisa pembayaran terlacak di sini.",
      },
      {
        target: '[data-tour="hutang-stats"]',
        title: "Kesehatan hutang",
        description:
          "Lihat total hutang/tagihan aktif, yang jatuh tempo dalam tujuh hari, yang terlambat, dan jumlah pemberi hutang/tagihan.",
      },
      {
        target: '[data-tour="hutang-tabs"]',
        title: "Filter status",
        description:
          "Pindah antara Belum Lunas, Lunas, dan Semua. Angka di samping tab menunjukkan jumlah data pada masing-masing status.",
      },
      {
        target: '[data-tour="hutang-add"]',
        title: "Tambah hutang/tagihan",
        description:
          "Isi pihak pemberi, nominal, jatuh tempo, dan catatan. Pinjaman yang masuk bisa langsung tercatat sebagai transaksi.",
      },
      {
        target: '[data-tour="hutang-list"]',
        title: "Kartu hutang/tagihan",
        description:
          "Gunakan Bayar untuk mencicil, Lunasi untuk menandai selesai, atau ikon riwayat untuk melihat pembayaran. Ikon pensil dan tempat sampah untuk edit atau hapus.",
      },
    ],
  },
  {
    id: "tabungan",
    route: "/tabungan",
    label: "Tabungan",
    description: "Kelola rekening bank, deposito, dan investasi.",
    icon: PiggyBankIcon,
    steps: [
      {
        target: '[data-tour="tabungan-header"]',
        title: "Rekening dan batas setoran",
        description:
          "Batas setoran bulan ini mengikuti arus kas bersih. Setoran tidak boleh melebihi dana yang tersedia.",
      },
      {
        target: '[data-tour="tabungan-stats"]',
        title: "Ringkasan tabungan",
        description:
          "Lihat total saldo, jumlah rekening aktif, setoran bulan ini, dan penarikan bulan ini.",
      },
      {
        target: '[data-tour="tabungan-tabs"]',
        title: "Aktif dan diarsipkan",
        description:
          "Rekening aktif bisa menerima transaksi baru. Rekening yang diarsipkan tetap menyimpan saldo dan riwayat.",
      },
      {
        target: '[data-tour="tabungan-add"]',
        title: "Tambah rekening",
        description:
          "Pilih jenis rekening, isi nama, saldo awal, warna, dan catatan. Kategori tabungan dibuat otomatis dari rekening ini.",
      },
      {
        target: '[data-tour="tabungan-list"]',
        title: "Kartu rekening",
        description:
          "Setor menambah saldo, Tarik menguranginya. Ikon pensil untuk edit, ikon arsip untuk menyembunyikan rekening, dan ikon tempat sampah untuk menghapus rekening yang belum punya transaksi.",
      },
    ],
  },
  {
    id: "goals",
    route: "/goals",
    label: "Target",
    description: "Rencanakan target finansial dan catat setoran.",
    icon: TargetIcon,
    steps: [
      {
        target: '[data-tour="goals-header"]',
        title: "Target finansial",
        description:
          "Target adalah rencana dana. Uang baru dihitung sebagai tabungan setelah Anda mencatat setoran ke rekening.",
      },
      {
        target: '[data-tour="goals-stats"]',
        title: "Capaian Target",
        description:
          "Lihat total dana terkumpul, total target aktif, dan rata-rata capaian semua Target.",
      },
      {
        target: '[data-tour="goals-tabs"]',
        title: "Status Target",
        description:
          "Pisahkan Target Aktif, Tercapai, dan Diarsipkan. Target yang sudah mencapai nominal otomatis dianggap tercapai.",
      },
      {
        target: '[data-tour="goals-add"]',
        title: "Buat Target",
        description:
          "Tentukan nama, nominal target, batas waktu, dan rekening sumber. Target tanpa rekening sumber tetap bisa dicatat, tetapi tidak membuat transaksi tabungan.",
      },
      {
        target: '[data-tour="goals-list"]',
        title: "Kartu Target",
        description:
          "Kartu menunjukkan progres, sisa, estimasi sisihkan per bulan, dan status. Gunakan Tambah Setoran untuk mencatat dana. Setoran tetap memakai batas arus kas bulan ini.",
      },
    ],
  },
  {
    id: "laporan",
    route: "/analisis",
    label: "Laporan",
    description: "Tren, distribusi kategori, dan perilaku belanja.",
    icon: BarChart3Icon,
    steps: [
      {
        target: '[data-tour="analisis-header"]',
        title: "Pilih rentang laporan",
        description:
          "Gunakan pemilih 1, 3, 6, atau 12 bulan. Semua angka dan grafik mengikuti rentang yang dipilih.",
      },
      {
        target: '[data-tour="analisis-stats"]',
        title: "Angka utama",
        description:
          "Ringkasan pemasukan, pengeluaran, tabungan, pembayaran hutang/tagihan, dan saldo bersih pada rentang tersebut.",
      },
      {
        target: '[data-tour="analisis-trend"]',
        title: "Tren arus kas",
        description:
          "Grafik menunjukkan pemasukan, pengeluaran, tabungan, dan saldo bersih per bulan atau per hari untuk rentang pendek.",
      },
      {
        target: '[data-tour="analisis-category"]',
        title: "Distribusi pengeluaran",
        description:
          "Lihat porsi pengeluaran per kategori. Gunakan ini untuk menemukan kategori yang paling membebani anggaran.",
      },
      {
        target: '[data-tour="analisis-behavior"]',
        title: "Perilaku belanja",
        description:
          "Bagian ini menyoroti pengeluaran terbesar, rata-rata harian, rasio tabungan, dan kepatuhan terhadap anggaran.",
      },
    ],
  },
  {
    id: "histori",
    route: "/histori",
    label: "Histori",
    description: "Telusuri semua transaksi dan ekspor data.",
    icon: HistoryIcon,
    steps: [
      {
        target: '[data-tour="histori-header"]',
        title: "Riwayat lengkap",
        description:
          "Histori menampilkan semua transaksi tanpa filter bulan, cocok untuk audit dan ekspor.",
      },
      {
        target: '[data-tour="histori-export"]',
        title: "Ekspor CSV atau XLSX",
        description:
          "Ekspor mengikuti rentang tanggal aktif. File menyertakan mata uang tampilan, kurs, dan nilai dasar IDR.",
      },
      {
        target: '[data-tour="histori-filter"]',
        title: "Filter tanggal",
        description:
          "Pilih tanggal awal dan akhir. Urutan tanggal otomatis dibalik jika awal lebih besar dari akhir. Reset menghapus rentang.",
      },
      {
        target: '[data-tour="histori-table"]',
        title: "Tabel transaksi",
        description:
          "Klik judul kolom untuk mengurutkan berdasarkan tanggal atau nominal. Gunakan ikon panah untuk mengubah arah urutan.",
      },
      {
        target: '[data-tour="histori-pagination"]',
        title: "Halaman histori",
        description:
          "Daftar dibagi 25 transaksi per halaman. Filter dan pengurutan baru kembali ke halaman pertama.",
        optional: true,
      },
    ],
  },
  {
    id: "kategori",
    route: "/kategori",
    label: "Kategori",
    description: "Kelola kategori pemasukan dan pengeluaran.",
    icon: TagsIcon,
    steps: [
      {
        target: '[data-tour="kategori-header"]',
        title: "Kategori transaksi",
        description:
          "Kategori membantu laporan dan anggaran. Kategori tabungan dibuat otomatis dari rekening di halaman Tabungan.",
      },
      {
        target: '[data-tour="kategori-add"]',
        title: "Tambah kategori",
        description:
          "Tentukan nama, jenis, dan warna. Kategori default dilindungi dan tidak bisa dihapus atau diganti namanya.",
      },
      {
        target: '[data-tour="kategori-groups"]',
        title: "Kelompok kategori",
        description:
          "Kategori dikelompokkan menjadi pemasukan, pengeluaran, dan tabungan. Setiap kelompok menampilkan jumlah kategori.",
      },
      {
        target: '[data-tour="kategori-row-actions"]',
        title: "Edit dan hapus",
        description:
          "Gunakan ikon pensil untuk mengganti nama atau warna. Kategori yang masih dipakai transaksi akan dijelaskan sebelum dihapus.",
      },
    ],
  },
  {
    id: "pengaturan",
    route: "/pengaturan",
    label: "Pengaturan",
    description: "Profil, avatar, bahasa, tema, dan mata uang.",
    icon: SettingsIcon,
    steps: [
      {
        target: '[data-tour="pengaturan-header"]',
        title: "Pengaturan akun",
        description:
          "Atur identitas dan preferensi tampilan. Perubahan disimpan ke profil Anda.",
      },
      {
        target: '[data-tour="pengaturan-guide"]',
        title: "Buka panduan lagi",
        description:
          "Kartu ini menampilkan panduan utama. Gunakan Tampilkan Panduan untuk kembali ke alur awal atau membuka tur fitur lain.",
      },
      {
        target: '[data-tour="pengaturan-profile"]',
        title: "Profil dan avatar",
        description:
          "Ganti nama tampilan dan unggah avatar. Email dan tanggal bergabung ditampilkan sebagai informasi akun.",
      },
      {
        target: '[data-tour="pengaturan-preferences"]',
        title: "Preferensi tampilan",
        description:
          "Pilih bahasa aplikasi, tema terang/gelap/sistem, dan mata uang tampilan. Data tetap disimpan dalam IDR.",
      },
    ],
  },
  {
    id: "navigasi",
    route: null,
    label: "Navigasi & akun",
    description: "Kenali menu samping, menu profil, dan tombol bantuan.",
    icon: CompassIcon,
    steps: [
      {
        target: '[data-tour="nav-sidebar"], [data-tour="nav-mobile"]',
        title: "Navigasi utama",
        description:
          "Menu samping menghubungkan semua fitur. Di layar kecil, gunakan tombol menu di kiri atas untuk membuka navigasi yang sama.",
      },
      {
        target: '[data-tour="nav-profile"]',
        title: "Menu profil",
        description:
          "Dari sini Anda bisa mengganti bahasa atau tema, membuka panduan, masuk ke Pengaturan, atau keluar dari akun.",
      },
      {
        target: '[data-tour="topbar-guide"]',
        title: "Bantuan kapan saja",
        description:
          "Ikon buku di kanan atas membuka panduan utama dari halaman mana pun tanpa kehilangan progres tur.",
        optional: true,
      },
    ],
  },
];

export const GUIDE_TOUR_MAP = Object.fromEntries(
  GUIDE_TOURS.map((tour) => [tour.id, tour]),
) as Record<GuideTourId, GuideTour>;

const GUIDE_TOUR_MAP_EN = Object.fromEntries(
  GUIDE_TOURS_EN.map((tour) => [tour.id, tour]),
) as Record<GuideTourId, GuideTour>;

export function getMainGuideSteps(locale: AppLocale): MainGuideStep[] {
  return locale === "en" ? MAIN_GUIDE_STEPS_EN : MAIN_GUIDE_STEPS;
}

export function getGuideTours(locale: AppLocale): GuideTour[] {
  return locale === "en" ? GUIDE_TOURS_EN : GUIDE_TOURS;
}

export function getGuideTourMap(
  locale: AppLocale,
): Record<GuideTourId, GuideTour> {
  return locale === "en" ? GUIDE_TOUR_MAP_EN : GUIDE_TOUR_MAP;
}

export function clampTourStep(tourId: GuideTourId, step: number): number {
  const total = GUIDE_TOUR_MAP[tourId]?.steps.length ?? 1;
  if (!Number.isInteger(step) || step < 0) return 0;
  return Math.min(step, total - 1);
}

export function readMainStep(): number {
  if (typeof window === "undefined") return 0;

  try {
    const raw = window.localStorage.getItem(MAIN_STEP_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isInteger(parsed) && parsed >= 0 && parsed < MAIN_GUIDE_STEPS.length
      ? parsed
      : 0;
  } catch {
    return 0;
  }
}

export function storeMainStep(step: number): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(MAIN_STEP_KEY, String(step));
  } catch {
    // Storage can be unavailable in private mode; the guide still works.
  }
}

export function readTourProgress(): TourProgress {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(TOUR_PROGRESS_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};

    const progress: TourProgress = {};
    for (const tour of GUIDE_TOURS) {
      const value = (parsed as Record<string, unknown>)[tour.id];
      if (!value || typeof value !== "object") continue;

      const entry = value as { step?: unknown; completed?: unknown };
      const step = Number(entry.step);
      progress[tour.id] = {
        step: Number.isInteger(step) ? clampTourStep(tour.id, step) : 0,
        completed: entry.completed === true,
      };
    }
    return progress;
  } catch {
    return {};
  }
}

export function writeTourProgress(progress: TourProgress): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(TOUR_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage failures.
  }
}

export function readActiveTour(): GuideTourId | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(ACTIVE_TOUR_KEY);
    return raw && raw in GUIDE_TOUR_MAP ? (raw as GuideTourId) : null;
  } catch {
    return null;
  }
}

export function storeActiveTour(tourId: GuideTourId): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(ACTIVE_TOUR_KEY, tourId);
  } catch {
    // Ignore storage failures.
  }
}

export function clearActiveTour(): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(ACTIVE_TOUR_KEY);
  } catch {
    // Ignore storage failures.
  }
}
