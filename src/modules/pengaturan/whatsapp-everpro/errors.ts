// Pemetaan data.code → teks Indonesia (spec backend §7)
const ERROR_MESSAGES: Record<string, string> = {
  EVERPRO_AUTH_FAILED:
    'Autentikasi ke Everpro gagal. Periksa API Key dan API Secret Key.',
  EVERPRO_ACCOUNT_IN_USE:
    'Akun masih dipakai workspace. Lepas device dari workspace terlebih dahulu.',
  ACTIVE_CHANNEL_CANNOT_BE_REMOVED:
    'Pindah ke Gateway dulu sebelum mengganti ke akun Everpro lain.',
  EVERPRO_DEVICE_NOT_FOUND: 'Device Everpro tidak ditemukan.',
  EVERPRO_DEVICE_INACTIVE: 'Device Everpro tidak aktif.',
  EVERPRO_ACCOUNT_DISCONNECTED: 'Akun Everpro sedang terputus.',
  EVERPRO_ERROR: 'Gagal menghubungi Everpro. Coba lagi beberapa saat.',
  EVERPRO_MISCONFIGURED: 'Konfigurasi modul Everpro belum lengkap di server.',
  FORBIDDEN: 'Anda tidak memiliki izin untuk tindakan ini.',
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
  TARGET_CHANNEL_NOT_READY:
    'Pasang nomor Everpro di workspace ini terlebih dahulu.',
  MAPPING_IN_USE:
    'Pemetaan masih dipakai Template Binding Follow-up. Ganti template binding terlebih dahulu.',
  TEMPLATE_MAPPING_NOT_SET: 'Variabel template belum di-setup.',
  ORDER_REQUIRED_FOR_TEMPLATE:
    'Template ini butuh order aktif pada percakapan ini.',
  TEMPLATE_VARIABLE_EMPTY: 'Ada variabel template yang nilainya kosong.',
  BLAST_NOT_SUPPORTED_FOR_PROVIDER: 'Blast belum tersedia untuk provider ini.',
};

export const everproErrorCode = (err: any): string | undefined =>
  err?.response?.data?.data?.code ?? err?.response?.data?.code;

/**
 * Info tambahan error backend (`variables`, `templateId`, `purposes`).
 * Amplop nyata: `data` objek FLAT (kunci `code` dibuang); fallback
 * data.data.extra lalu data.extra.
 */
export const everproErrorExtra = (err: any): Record<string, any> => {
  const body = err?.response?.data;
  const flat = body?.data;
  if (flat && typeof flat === 'object' && !Array.isArray(flat)) {
    const { code: _code, extra: nested, ...rest } = flat;
    if (Object.keys(rest).length) return rest;
    if (nested && typeof nested === 'object') return nested;
  }
  return body?.extra ?? {};
};

export const everproErrorMessage = (err: any): string => {
  const code = everproErrorCode(err);
  if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  return err?.response?.data?.message || 'Jaringan Bermasalah';
};

export const STATUS_REASON_LABEL: Record<string, string> = {
  AUTH_FAILED: 'Autentikasi gagal',
  WEBHOOK_NOT_VERIFIED: 'Webhook belum terverifikasi',
};
