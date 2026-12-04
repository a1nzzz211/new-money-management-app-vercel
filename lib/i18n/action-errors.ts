import type { AppLocale } from "@/lib/types";

/**
 * Server actions and Zod schemas return Indonesian messages. Rather than
 * threading a locale through every action, translate the known messages at the
 * point they are shown to the user.
 */
const EN: Record<string, string> = {
  "Anggaran tidak ditemukan": "Budget not found",
  "Aturan tabungan tidak ditemukan": "Savings rule not found",
  "Aturan tabungan sedang dijeda": "The savings rule is paused",
  "Anggaran untuk kategori ini sudah ada di bulan tersebut":
    "A budget for this category already exists in that month",
  "Bahasa tidak valid": "Invalid language",
  "Buat rekening tabungan terlebih dahulu sebelum mengisi Goals":
    "Create a savings account before contributing to a goal",
  "Bulan harus berformat YYYY-MM": "Month must be in YYYY-MM format",
  "Bulan selesai tidak boleh sebelum bulan mulai":
    "The end month cannot be before the start month",
  "Bulan tidak valid": "Invalid month",
  "Data Target tidak valid": "Invalid goal data",
  "Data anggaran tidak valid": "Invalid budget data",
  "Data hutang/piutang tidak valid": "Invalid debt/receivable data",
  "Data kategori tidak valid": "Invalid category data",
  "Data pemasukan tidak valid": "Invalid income data",
  "Data pembayaran tidak valid": "Invalid payment data",
  "Data profil tidak valid": "Invalid profile data",
  "Data rekening tidak valid": "Invalid account data",
  "Data setoran tidak valid": "Invalid deposit data",
  "Data aturan tabungan tidak valid": "Invalid savings rule data",
  "Data transaksi tidak valid": "Invalid transaction data",
  "Email konfirmasi tidak cocok": "Confirmation email does not match",
  "File foto kosong": "The photo file is empty",
  "File harus berupa gambar JPG, PNG, atau WebP yang valid":
    "The file must be a valid JPG, PNG, or WebP image",
  "Fitur hapus akun sedang dinonaktifkan sementara.":
    "Account deletion is temporarily disabled.",
  "Format email tidak valid": "Invalid email format",
  "Fitur tidak dikenal": "Unknown feature",
  "Fitur tidak bisa diubah": "This feature cannot be changed",
  "Fitur tidak valid": "Invalid feature",
  "Gagal menyimpan fitur": "Failed to save the feature",
  "Gagal menyimpan masukan": "Failed to save your feedback",
  "Jenis masukan tidak valid": "Invalid feedback type",
  "Masukan tidak valid": "Invalid feedback",
  "Nilai fitur tidak valid": "Invalid feature value",
  "Catatan terlalu panjang": "The note is too long",
  "Fitur belum aktif": "This feature is not enabled",
  "Gagal menyimpan widget": "Failed to save dashboard widgets",
  "Terlalu banyak widget": "Too many widgets",
  "Widget dasbor duplikat": "Duplicate dashboard widget",
  "Widget dasbor tidak dikenal": "Unknown dashboard widget",
  "Widget dasbor tidak valid": "Invalid dashboard widget",
  "Gagal membuka kembali hutang/piutang":
    "Failed to reopen the debt/receivable",
  "Gagal membuka panduan": "Failed to open the guide",
  "Gagal memeriksa pemakaian rekening": "Failed to check account usage",
  "Gagal memindahkan transaksi ke kategori pengganti. Kategori belum dihapus.":
    "Failed to move transactions to the replacement category. The category was not deleted.",
  "Gagal memindahkan jadwal berulang ke kategori pengganti. Kategori belum dihapus.":
    "Failed to move recurring schedules to the replacement category. The category was not deleted.",
  "Gagal memperbarui aturan tabungan": "Failed to update the savings rule",
  "Gagal memperbarui notifikasi": "Failed to update the notification",
  "Gagal memperbarui rekening": "Failed to update the savings account",
  "Gagal memposting pemasukan": "Failed to post the income",
  "Gagal memproses pembayaran": "Failed to process the payment",
  "Gagal memuat anggaran": "Failed to load budgets",
  "Gagal memuat aturan tabungan": "Failed to load savings rules",
  "Gagal menyimpan aturan tabungan": "Failed to save the savings rule",
  "Gagal memuat hutang/piutang": "Failed to load debts/receivables",
  "Gagal memuat kategori pengganti": "Failed to load the replacement category",
  "Gagal memuat kategori": "Failed to load categories",
  "Gagal memuat profil": "Failed to load the profile",
  "Gagal memuat rekening": "Failed to load accounts",
  "Gagal memuat status Target": "Failed to load the goal status",
  "Gagal memverifikasi Target": "Failed to verify the goal",
  "Gagal memverifikasi kategori": "Failed to verify the category",
  "Gagal memverifikasi rekening tabungan":
    "Failed to verify the savings account",
  "Gagal mencatat setoran": "Failed to record the deposit",
  "Gagal menghapus Target": "Failed to delete the goal",
  "Gagal menghapus akun. Silakan coba lagi.":
    "Failed to delete the account. Please try again.",
  "Gagal menghapus anggaran": "Failed to delete the budget",
  "Gagal menghapus aturan tabungan": "Failed to delete the savings rule",
  "Gagal menghapus data keuangan. Coba lagi.":
    "Failed to delete financial data. Try again.",
  "Gagal menghapus foto profil": "Failed to delete the profile photo",
  "Gagal menghapus hutang/piutang":
    "Failed to delete the debt/receivable",
  "Gagal menghapus kategori": "Failed to delete the category",
  "Gagal menghapus pembayaran": "Failed to delete the payment",
  "Gagal menghapus pemasukan": "Failed to delete the income",
  "Gagal menghapus rekening": "Failed to delete the savings account",
  "Gagal menghapus transaksi": "Failed to delete the transaction",
  "Gagal mengunggah foto": "Failed to upload the photo",
  "Gagal mengunggah foto. Pastikan bucket avatars sudah dibuat.":
    "Failed to upload the photo. Make sure the avatars bucket exists.",
  "Gagal menyimpan Target": "Failed to save the goal",
  "Gagal menyimpan anggaran": "Failed to save the budget",
  "Gagal menyimpan checklist": "Failed to save the checklist",
  "Gagal menyimpan foto profil": "Failed to save the profile photo",
  "Gagal menyimpan hutang/piutang":
    "Failed to save the debt/receivable",
  "Gagal menyimpan jenis piutang": "Failed to save the receivable type",
  "Gagal menyimpan kategori": "Failed to save the category",
  "Gagal menyimpan mode anggaran": "Failed to save the budget mode",
  "Gagal menyimpan pemasukan": "Failed to save the income",
  "Gagal menyimpan preferensi bahasa":
    "Failed to save the language preference",
  "Gagal menyimpan preferensi notifikasi":
    "Failed to save notification preferences",
  "Gagal menyimpan preferensi": "Failed to save preferences",
  "Gagal menyimpan profil": "Failed to save the profile",
  "Gagal menyimpan rekening": "Failed to save the savings account",
  "Gagal menyimpan status panduan": "Failed to save the guide status",
  "Gagal menyimpan tema": "Failed to save the theme",
  "Gagal menyimpan transaksi": "Failed to save the transaction",
  "Gagal menyimpan transaksi tabungan": "Failed to save the savings entry",
  "Goals tidak ditemukan": "Goal not found",
  "Hutang sudah lunas": "The debt is already paid",
  "Hutang tidak ditemukan": "Debt not found",
  "Hutang/Piutang tidak ditemukan": "Debt/receivable not found",
  "Hutang/Tagihan sudah memiliki pembayaran. Batalkan pembayaran terlebih dahulu sebelum menghapus hutang/tagihan.":
    "The debt/receivable already has payments. Cancel the payments before deleting it.",
  "Hutang/Tagihan tidak ditemukan": "Debt/receivable not found",
  "Hutang/tagihan sudah lunas": "The debt/receivable is already paid",
  "Hutang/tagihan tidak ditemukan": "Debt/receivable not found",
  "Jenis kategori default tidak dapat diubah":
    "Default category types cannot be changed",
  "Jenis kategori tidak dapat diubah karena sudah dipakai pada transaksi atau anggaran":
    "The category type cannot be changed because it is already used in transactions or budgets",
  "Jenis kategori tidak valid": "Invalid category type",
  "Jenis rekening tidak valid": "Invalid account type",
  "Jenis transaksi tabungan tidak valid": "Invalid savings transaction type",
  "Jenis transaksi tidak valid": "Invalid transaction type",
  "Jumlah hutang harus lebih dari 0": "The debt amount must be greater than 0",
  "Jumlah hutang/tagihan harus lebih dari 0":
    "The debt/receivable amount must be greater than 0",
  "Jumlah hutang/piutang tidak boleh lebih kecil dari total pembayaran yang sudah tercatat":
    "The debt/receivable amount cannot be lower than the total recorded payments",
  "Kata sandi terlalu panjang": "Password is too long",
  "Kategori default tidak dapat dihapus": "Default categories cannot be deleted",
  "Kategori dengan nama ini sudah ada untuk jenis tersebut":
    "A category with this name already exists for that type",
  "Kategori tabungan dengan nama tersebut sudah ada":
    "A savings category with that name already exists",
  "Kategori tabungan dibuat otomatis dari rekening di halaman Tabungan.":
    "Savings categories are created automatically from accounts on the Savings page.",
  "Kategori tabungan dikelola melalui rekening di halaman Tabungan.":
    "Savings categories are managed through accounts on the Savings page.",
  "Kategori tabungan tidak dapat dihapus di sini. Hapus atau arsipkan rekening di halaman Tabungan.":
    "Savings categories cannot be deleted here. Delete or archive the account on the Savings page.",
  "Kategori tidak ditemukan atau bukan milik Anda":
    "Category not found or not owned by you",
  "Kategori tidak ditemukan": "Category not found",
  "Kategori tidak sesuai dengan jenis yang dipilih":
    "The category does not match the selected type",
  "Ketik email Anda": "Type your email",
  "Ketik email akun Anda untuk mengonfirmasi":
    "Type your account email to confirm",
  "Ketik kata sandi Anda": "Type your password",
  "Kode konfirmasi salah.": "Incorrect confirmation code.",
  "Kode konfirmasi sudah kedaluwarsa. Buat kode baru.":
    "The confirmation code has expired. Create a new code.",
  "Kode konfirmasi tidak valid": "Invalid confirmation code",
  "Maksimal 120 karakter": "Maximum 120 characters",
  "Maksimal 200 karakter": "Maximum 200 characters",
  "Maksimal 50 karakter": "Maximum 50 characters",
  "Maksimal 500 karakter": "Maximum 500 characters",
  "Maksimal 80 karakter": "Maximum 80 characters",
  "Mata uang tidak valid": "Invalid currency",
  "Mode anggaran tidak valid": "Invalid budget mode",
  "Nama Target wajib diisi": "Goal name is required",
  "Nama kategori default tidak dapat diubah, tetapi warnanya bisa":
    "Default category names cannot be changed, but the color can",
  "Nama kategori wajib diisi": "Category name is required",
  "Nama pemasukan wajib diisi": "Income name is required",
  "Nama pihak wajib diisi": "The party name is required",
  "Nama rekening wajib diisi": "Account name is required",
  "Nama tampilan wajib diisi": "Display name is required",
  "Nominal anggaran harus lebih dari 0":
    "Budget amount must be greater than 0",
  "Nominal anggaran tidak valid": "Invalid budget amount",
  "Nominal harus angka": "Amount must be a number",
  "Nominal harus lebih dari 0": "Amount must be greater than 0",
  "Nominal pembayaran harus lebih dari 0":
    "The payment amount must be greater than 0",
  "Nominal pembayaran melebihi sisa hutang":
    "The payment exceeds the remaining debt",
  "Nominal pembayaran melebihi sisa hutang/tagihan":
    "The payment exceeds the remaining debt/receivable",
  "Nominal penarikan melebihi saldo rekening":
    "The withdrawal exceeds the account balance",
  "Nominal penarikan melebihi saldo rekening tabungan":
    "The withdrawal amount exceeds the savings account balance",
  "Nominal terlalu besar": "Amount is too large",
  "Notifikasi tidak ditemukan": "Notification not found",
  "Pembayaran tidak ditemukan": "Payment not found",
  "Pemasukan bulanan tidak ditemukan": "Monthly income not found",
  "Pemasukan rutin dikelola dari halaman Pemasukan agar tidak diposting ulang otomatis.":
    "Recurring income is managed on the Income page to avoid being posted again automatically.",
  "Penarikan ini tercatat dari transaksi pengeluaran. Edit transaksi pengeluarannya, bukan penarikan ini.":
    "This withdrawal belongs to an expense. Edit the expense instead.",
  "Penarikan ini terhubung ke transaksi pengeluaran. Hapus transaksi pengeluarannya.":
    "This withdrawal is linked to an expense. Delete the expense instead.",
  "Penghapusan akun belum dikonfigurasi di server. Hubungi administrator.":
    "Account deletion is not configured on the server. Contact the administrator.",
  "Persentase anggaran harus lebih dari 0":
    "Budget percentage must be greater than 0",
  "Persentase harus angka": "Percentage must be a number",
  "Persentase harus lebih dari 0": "Percentage must be greater than 0",
  "Persentase maksimal 100": "Percentage must be at most 100",
  "Perubahan status Target tidak diizinkan":
    "Changing the goal status is not allowed",
  "Pilih Target": "Choose a goal",
  "Pilih foto terlebih dahulu": "Choose a photo first",
  "Pilih hutang/piutang": "Choose a debt or receivable",
  "Pilih kategori pemasukan": "Choose an income category",
  "Pilih kategori": "Choose a category",
  "Pilih rekening tabungan": "Choose a savings account",
  "Preferensi notifikasi tidak valid": "Invalid notification preferences",
  "Preferensi tidak valid": "Invalid preferences",
  "Profil tidak ditemukan": "Profile not found",
  "Rekening atau kategori dengan nama tersebut sudah ada":
    "An account or category with that name already exists",
  "Rekening sudah memiliki aturan tabungan":
    "This account already has a savings rule",
  "Rekening sudah dipakai untuk setoran Target dan tidak dapat dihapus.":
    "The account is already used for Goal deposits and cannot be deleted.",
  "Rekening sudah memiliki transaksi. Arsipkan rekening agar riwayat tetap tersimpan.":
    "The account already has transactions. Archive it so the history is preserved.",
  "Rekening tabungan diarsipkan": "The savings account is archived",
  "Rekening tabungan tidak ditemukan": "Savings account not found",
  "Rekening tabungan untuk kategori ini tidak ditemukan. Buat rekening di halaman Tabungan.":
    "The savings account for this category was not found. Create an account on the Savings page.",
  "Saldo awal harus angka": "Opening balance must be a number",
  "Saldo awal tidak boleh negatif": "Opening balance cannot be negative",
  "Sesi tidak ditemukan, silakan masuk kembali":
    "Session not found, please sign in again",
  "Setoran hanya dapat dilakukan pada Goals yang masih aktif":
    "Deposits can only be made to active goals",
  "Setoran hanya dapat dilakukan pada Target yang masih aktif":
    "Deposits can only be made to active goals",
  "Status Target tidak valid": "Invalid goal status",
  "Status aturan tidak valid": "Invalid rule status",
  "Status hutang/piutang tidak valid": "Invalid debt/receivable status",
  "Sumber dana tabungan hanya berlaku untuk pengeluaran":
    "Savings as a money source only applies to expenses",
  "Tanggal dan jenis pemasukan rutin tidak dapat diubah. Koreksi nominal, kategori, atau catatan di sini; ubah jadwal di halaman Pemasukan.":
    "Recurring income dates and types cannot be changed. Correct the amount, category, or notes here; change the schedule on the Income page.",
  "Tanggal harus angka": "Date must be a number",
  "Tanggal harus berformat YYYY-MM-DD": "Date must be in YYYY-MM-DD format",
  "Tanggal harus bilangan bulat": "Date must be a whole number",
  "Tanggal jatuh tempo tidak valid": "Invalid due date",
  "Tanggal maksimal 31": "Day must be at most 31",
  "Tanggal minimal 1": "Day must be at least 1",
  "Tanggal pembayaran tidak valid": "Invalid payment date",
  "Tanggal setoran di luar bulan yang dipilih":
    "The deposit date is outside the selected month",
  "Target sudah mencapai nominal, setoran tidak dapat ditambahkan":
    "This goal has already reached its target, deposits cannot be added",
  "Target tabungan tidak ditemukan": "Savings goal not found",
  "Target tidak ditemukan": "Goal not found",
  "Target yang sudah tercapai tidak dapat diaktifkan kembali":
    "Achieved goals cannot be reactivated",
  "Tema tidak valid": "Invalid theme",
  "Tidak terautentikasi": "Not authenticated",
  "Total anggaran dan tabungan tidak boleh lebih dari 100%":
    "Budgets and savings cannot exceed 100%",
  "Terlalu banyak percobaan. Coba lagi nanti.":
    "Too many attempts. Try again later.",
  "Terlalu banyak permintaan. Coba lagi nanti.":
    "Too many requests. Try again later.",
  "Terlalu banyak unggahan foto. Coba lagi nanti.":
    "Too many photo uploads. Try again later.",
  "Transaksi hutang/piutang dikelola dari halaman Hutang & Piutang agar sisa hutang tetap akurat.":
    "Debt and receivable transactions are managed on the Debts & Receivables page so the remaining balance stays accurate.",
  "Transaksi ini memakai dana tabungan. Jenisnya tidak dapat diubah.":
    "This expense is funded from savings. Its type cannot be changed.",
  "Transaksi tidak ditemukan": "Transaction not found",
  "Ukuran foto maksimal 2 MB": "Photo size must be at most 2 MB",
  "Warna tidak valid": "Invalid color",
};

export function isKnownActionMessage(message: string): boolean {
  return Object.prototype.hasOwnProperty.call(EN, message);
}

const REPLACEMENT_CATEGORY =
  /^Kategori pengganti "(.+)" tidak ditemukan\. Buat kategori tersebut terlebih dahulu sebelum menghapus kategori ini\.$/;

export function localizeActionError(
  message: string,
  locale: AppLocale,
): string {
  if (locale !== "en") return message;
  const match = REPLACEMENT_CATEGORY.exec(message);
  if (match) {
    return `Replacement category "${match[1]}" was not found. Create it before deleting this category.`;
  }
  return EN[message] ?? message;
}
