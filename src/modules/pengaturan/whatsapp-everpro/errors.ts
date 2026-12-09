// Pemetaan data.code → teks Indonesia (spec backend §7)
const ERROR_MESSAGES: Record<string, string> = {
  EVERPRO_AUTH_FAILED:
    'Autentikasi ke Everpro gagal. Periksa Client Key dan Client Secret.',
  EVERPRO_ACCOUNT_IN_USE:
    'Akun masih dipakai workspace. Lepas device dari workspace terlebih dahulu.',
  ACTIVE_CHANNEL_CANNOT_BE_REMOVED:
    'Pindah ke Gateway dulu sebelum mengganti ke akun Everpro lain.',
  EVERPRO_DEVICE_NOT_FOUND: 'Device Everpro tidak ditemukan.',
  EVERPRO_DEVICE_INACTIVE: 'Device Everpro tidak aktif.',
  EVERPRO_ACCOUNT_DISCONNECTED: 'Akun Everpro sedang terputus.',
  EVERPRO_ERROR: 'Gagal menghubungi Everpro. Coba lagi beberapa saat.',
  EVERPRO_MISCONFIGURED: 'Konfigurasi modul Everpro belum lengkap di server.',
  FORBIDDEN: 'Hanya OWNER yang dapat mengelola akun Everpro.',
  VALIDATION_ERROR: 'Data yang diisi belum lengkap.',
  WINDOW_CLOSED: 'Sesi 24 jam dengan customer sudah berakhir.',
  INSUFFICIENT_CREDIT: 'Saldo Everpro tidak cukup.',
  TEMPLATE_PARAM_MISMATCH: 'Jumlah variabel template tidak sesuai.',
  TEMPLATE_NOT_APPROVED: 'Template belum disetujui.',
  TEMPLATE_NOT_FOUND: 'Template tidak ditemukan.',
  TEMPLATE_NOT_SUPPORTED: 'Template belum tersedia untuk provider ini.',
  TEMPLATE_CATEGORY_NOT_ALLOWED:
    'Kategori template ini tidak boleh dipakai (Authentication ditolak).',
  SWITCH_BLOCKED: 'Belum bisa pindah provider. Lengkapi persyaratan.',
  EVERPRO_AUTOREPLY_NOT_CONFIRMED:
    'Konfirmasi dulu bahwa auto-reply Everpro sudah dimatikan.',
  BLAST_NOT_SUPPORTED_FOR_PROVIDER: 'Blast belum tersedia untuk provider ini.',
};

export const everproErrorCode = (err: any): string | undefined =>
  err?.response?.data?.data?.code ?? err?.response?.data?.code;

export const everproErrorMessage = (err: any): string => {
  const code = everproErrorCode(err);
  if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  return err?.response?.data?.message || 'Jaringan Bermasalah';
};

export const STATUS_REASON_LABEL: Record<string, string> = {
  AUTH_FAILED: 'Autentikasi gagal',
  WEBHOOK_NOT_VERIFIED: 'Webhook belum terverifikasi',
};
