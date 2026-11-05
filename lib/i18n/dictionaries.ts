import type { AppLocale } from "@/lib/types";

/**
 * Dictionaries for the profile menu and settings page only. Full app-wide i18n
 * is tracked separately in TASK.md 3.12.5.7; this keeps the language switcher
 * functional for the feature that ships with it.
 */
const id = {
  settings: "Pengaturan",
  profile: "Profil",
  logout: "Keluar",
  language: "Bahasa",
  indonesian: "Bahasa Indonesia",
  english: "English",
  guest: "Anda",
  openMenu: "Buka menu profil",
  settingsTitle: "Pengaturan",
  settingsDesc: "Kelola profil dan preferensi tampilan aplikasi Anda.",
  profileDesc: "Perbarui nama tampilan dan foto profil Anda.",
  account: "Akun",
  profileNotFound: "Profil tidak ditemukan. Coba muat ulang halaman.",
  displayName: "Nama tampilan",
  displayNameRequired: "Nama tampilan wajib diisi",
  email: "Email",
  memberSince: "Bergabung sejak",
  save: "Simpan",
  saving: "Menyimpan...",
  profileSaved: "Profil berhasil diperbarui",
  changePhoto: "Ganti foto",
  removePhoto: "Hapus foto",
  photoHint: "JPG, PNG, atau WebP. Maksimal 2 MB.",
  photoUpdated: "Foto profil diperbarui",
  photoRemoved: "Foto profil dihapus",
  uploadFailed: "Gagal mengunggah foto",
  invalidType: "Format foto harus JPG, PNG, atau WebP",
  tooLarge: "Ukuran foto maksimal 2 MB",
  preferences: "Preferensi",
  preferencesDesc: "Atur bahasa dan tema antarmuka.",
  languageDesc: "Bahasa untuk menu dan halaman pengaturan.",
  theme: "Tema",
  darkMode: "Mode gelap",
  themeDesc: "Pilih tampilan terang, gelap, atau ikuti sistem.",
  themeSystem: "Sistem",
  themeLight: "Terang",
  themeDark: "Gelap",
  currency: "Mata uang",
  currencyValue: "Rupiah Indonesia (IDR)",
  currencyComingSoon:
    "Dukungan multi-mata uang segera hadir. Semua nominal saat ini disimpan dalam Rupiah.",
  currencyDesc:
    "Mata uang untuk menampilkan dan memasukkan nominal. Data tetap disimpan dalam Rupiah.",
  rateInfo: "Kurs diperbarui",
  rateFallback: "Kurs sementara, diperbarui",
  preferencesSaved: "Preferensi disimpan",
  cancel: "Batal",
  dangerZone: "Zona Berbahaya",
  dangerZoneDesc: "Tindakan permanen yang memengaruhi akun Anda.",
  deleteAccount: "Hapus Akun",
  deleteAccountDesc:
    "Hapus akun beserta seluruh data keuangan Anda secara permanen.",
  deleteStepOneTitle: "Hapus Akun?",
  deleteStepOneDesc:
    "Seluruh data berikut akan dihapus permanen: profil, foto, kategori, transaksi, anggaran, target tabungan, setoran, dan hutang/tagihan.",
  deleteStepOneConfirm: "Lanjutkan",
  deleteStepTwoTitle: "Konfirmasi Akhir",
  deleteStepTwoDesc:
    "Ketik email akun Anda untuk mengonfirmasi. Akun yang sudah dihapus tidak dapat dipulihkan.",
  deleteConfirmLabel: "Email akun",
  deleteConfirmPlaceholder: "nama@email.com",
  deleteConfirmMismatch: "Email tidak cocok",
  deleteAcknowledge: "Saya memahami bahwa tindakan ini permanen",
  deleteFinalButton: "Hapus Akun Permanen",
  deletePending: "Menghapus...",
  logoutConfirmTitle: "Keluar dari akun?",
  logoutConfirmDesc:
    "Anda perlu masuk kembali dengan Google untuk mengakses data keuangan Anda.",
  logoutConfirmButton: "Keluar",
};

export type Dictionary = { [K in keyof typeof id]: string };

const en: Dictionary = {
  settings: "Settings",
  profile: "Profile",
  logout: "Log out",
  language: "Language",
  indonesian: "Indonesian",
  english: "English",
  guest: "You",
  openMenu: "Open profile menu",
  settingsTitle: "Settings",
  settingsDesc: "Manage your profile and display preferences.",
  profileDesc: "Update your display name and profile photo.",
  account: "Account",
  profileNotFound: "Profile not found. Try reloading the page.",
  displayName: "Display name",
  displayNameRequired: "Display name is required",
  email: "Email",
  memberSince: "Member since",
  save: "Save",
  saving: "Saving...",
  profileSaved: "Profile updated",
  changePhoto: "Change photo",
  removePhoto: "Remove photo",
  photoHint: "JPG, PNG, or WebP. Maximum 2 MB.",
  photoUpdated: "Profile photo updated",
  photoRemoved: "Profile photo removed",
  uploadFailed: "Failed to upload photo",
  invalidType: "Photo must be JPG, PNG, or WebP",
  tooLarge: "Photo must be 2 MB or smaller",
  preferences: "Preferences",
  preferencesDesc: "Set the interface language and theme.",
  languageDesc: "Language used by the menu and settings page.",
  theme: "Theme",
  darkMode: "Dark mode",
  themeDesc: "Choose light, dark, or follow the system.",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",
  currency: "Currency",
  currencyValue: "Indonesian Rupiah (IDR)",
  currencyComingSoon:
    "Multi-currency support is coming soon. Every amount is currently stored in Rupiah.",
  currencyDesc:
    "Currency used to display and enter amounts. Data is still stored in Rupiah.",
  rateInfo: "Exchange rate updated",
  rateFallback: "Temporary rate, updated",
  preferencesSaved: "Preferences saved",
  cancel: "Cancel",
  dangerZone: "Danger Zone",
  dangerZoneDesc: "Permanent actions that affect your account.",
  deleteAccount: "Delete Account",
  deleteAccountDesc:
    "Permanently delete your account and all of your financial data.",
  deleteStepOneTitle: "Delete Account?",
  deleteStepOneDesc:
    "All of the following will be permanently deleted: profile, photo, categories, transactions, budgets, savings goals, contributions, and debts.",
  deleteStepOneConfirm: "Continue",
  deleteStepTwoTitle: "Final Confirmation",
  deleteStepTwoDesc:
    "Type your account email to confirm. A deleted account cannot be recovered.",
  deleteConfirmLabel: "Account email",
  deleteConfirmPlaceholder: "name@email.com",
  deleteConfirmMismatch: "Email does not match",
  deleteAcknowledge: "I understand this action is permanent",
  deleteFinalButton: "Delete Account Permanently",
  deletePending: "Deleting...",
  logoutConfirmTitle: "Log out?",
  logoutConfirmDesc:
    "You will need to sign in again with Google to access your financial data.",
  logoutConfirmButton: "Log out",
};

export const dictionaries: Record<AppLocale, Dictionary> = { id, en };

export function getDictionary(
  locale: AppLocale | string | null | undefined,
): Dictionary {
  return locale === "en" ? dictionaries.en : dictionaries.id;
}
