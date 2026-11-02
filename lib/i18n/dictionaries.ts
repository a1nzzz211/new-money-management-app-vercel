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
  themeDesc: "Pilih tampilan terang, gelap, atau ikuti sistem.",
  themeSystem: "Sistem",
  themeLight: "Terang",
  themeDark: "Gelap",
  currency: "Mata uang",
  currencyValue: "Rupiah Indonesia (IDR)",
  currencyComingSoon:
    "Dukungan multi-mata uang segera hadir. Semua nominal saat ini disimpan dalam Rupiah.",
  preferencesSaved: "Preferensi disimpan",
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
  themeDesc: "Choose light, dark, or follow the system.",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",
  currency: "Currency",
  currencyValue: "Indonesian Rupiah (IDR)",
  currencyComingSoon:
    "Multi-currency support is coming soon. Every amount is currently stored in Rupiah.",
  preferencesSaved: "Preferences saved",
};

export const dictionaries: Record<AppLocale, Dictionary> = { id, en };

export function getDictionary(
  locale: AppLocale | string | null | undefined,
): Dictionary {
  return locale === "en" ? dictionaries.en : dictionaries.id;
}
