// Helper tampilan status follow-up & pemetaan kode error (kontrak: everpro-provider.md §6.7, §7)
export const ERROR_MESSAGES: Record<string, string> = {
  FOLLOWUP_NOT_RESENDABLE:
    'Follow-up tidak dapat dikirim ulang pada status ini.',
  INSUFFICIENT_CREDIT: 'Saldo Everpro tidak cukup. Isi saldo lalu coba lagi.',
  WINDOW_CLOSED: 'Sesi 24 jam sudah tertutup.',
  TEMPLATE_NOT_APPROVED: 'Template belum disetujui.',
  TEMPLATE_PARAM_MISMATCH: 'Jumlah variabel template tidak sesuai.',
  TARGET_CHANNEL_NOT_READY: 'Nomor WhatsApp belum siap digunakan.',
  EVERPRO_ACCOUNT_DISCONNECTED: 'Akun Everpro terputus.',
  EVERPRO_ERROR: 'Gagal mengirim melalui Everpro.',
};

export const errorCodeOf = (err: any): string | undefined =>
  err?.response?.data?.code ?? err?.response?.data?.data?.code;

export const errorMessageOf = (err: any): string => {
  const code = errorCodeOf(err);
  if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  return err?.response?.data?.message || 'Jaringan Bermasalah';
};

const REASON_LABEL: Record<string, string> = {
  TEMPLATE_NOT_SET: 'template follow-up belum diatur',
  CHANNEL_DISCONNECTED: 'nomor WhatsApp terputus',
  INSUFFICIENT_CREDIT: 'saldo Everpro tidak cukup',
  CONFIRMED_VIA_CHAT: 'customer sudah konfirmasi via chat',
  ORDER_INACTIVE: 'order tidak aktif',
  CANCELLED: 'order dibatalkan',
};

export const reasonLabel = (reason?: string | null) =>
  reason ? REASON_LABEL[reason] || reason : '';

export const PROVIDER_LABEL: Record<string, string> = {
  GOWA: 'WhatsApp Gateway',
  EVERPRO: 'Everpro',
};

export interface FollowupView {
  text: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info';
}

/** Pemetaan status job → teks & warna chip. `fmt` memformat tanggal. */
export const followupView = (
  f: any,
  fmt: (v: any) => string
): FollowupView => {
  const reason = reasonLabel(f?.reason);
  switch (f?.status) {
    case 'PENDING':
      return { text: `Dijadwalkan · ${fmt(f.dueAt)}`, tone: 'neutral' };
    case 'SENT_FREE':
      return { text: `Terkirim (gratis) · ${fmt(f.sentAt)}`, tone: 'success' };
    case 'SENT_TEMPLATE':
      return {
        text: `Terkirim via template (berbayar) · ${fmt(f.sentAt)}`,
        tone: 'success',
      };
    case 'SKIPPED':
    case 'CANCELLED':
      return f.reason === 'CONFIRMED_VIA_CHAT'
        ? {
            text: 'Dibatalkan, customer sudah konfirmasi via chat',
            tone: 'info',
          }
        : { text: 'Dibatalkan', tone: 'neutral' };
    case 'FAILED':
      return { text: `Gagal${reason ? `: ${reason}` : ''}`, tone: 'danger' };
    case 'BLOCKED_BUDGET':
      return { text: 'Tidak terkirim, batas biaya tercapai', tone: 'danger' };
    default:
      return { text: f?.status || '-', tone: 'neutral' };
  }
};
