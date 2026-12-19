import type {
  BindingPurpose,
  WorkspaceTemplate,
} from './types';

export const PURPOSES: BindingPurpose[] = [
  'FOLLOWUP-COD',
  'FOLLOWUP-TRANSFER',
];

export const PURPOSE_LABEL: Record<string, string> = {
  'FOLLOWUP-COD': 'Follow-up COD',
  'FOLLOWUP-TRANSFER': 'Follow-up Transfer',
};

export const PROVIDER_LABEL: Record<string, string> = {
  GOWA: 'WhatsApp Gateway',
  EVERPRO: 'Everpro',
};

/** Variabel order → label ramah bila backend tidak mengirim label. */
export const VARIABLE_FALLBACK_LABEL: Record<string, string> = {
  nama_customer: 'Nama customer',
  kode_order: 'Kode order',
  nama_produk: 'Nama produk',
  harga_produk: 'Harga produk',
  telepon_customer: 'Telepon customer',
};

const SAMPLE: Record<string, string> = {
  nama_customer: 'Budi Santoso',
  kode_order: 'ORD-2026-001',
  telepon_customer: '081234567890',
  nama_produk: 'Produk Contoh',
  harga_produk: 'Rp 150.000',
};
export const sampleValue = (key: string, label?: string) =>
  SAMPLE[key] ?? `[${label || key}]`;

export const OFFICIAL_TEMPLATE_PATH = '/template-chat/official';

export const WEBHOOK_BLOCKER_TEXT =
  'Isi Callback Key dan Encryption Key akun Everpro (Pengaturan -> Whatsapp Everpro -> detail akun)';

/**
 * Konfirmasi dikirim sebagai teks biasa (tanpa template Meta). Backend lama
 * masih bisa mengirim FOLLOWUP_TEMPLATE_NOT_SET:CONFIRMATION-*; abaikan.
 */
export const isIgnoredBlocker = (code: string) =>
  code.startsWith('FOLLOWUP_TEMPLATE_NOT_SET:CONFIRMATION-');

export const filterBlockers = (codes: string[] | null | undefined) =>
  (codes ?? []).filter((c) => !isIgnoredBlocker(c));

/**
 * switchBlockers dari backend → kalimat Indonesia.
 * `section` = bagian halaman yang bisa memperbaikinya (untuk tautan).
 */
export const describeBlocker = (
  code: string
): {
  text: string;
  section: 'channel' | 'binding';
  href?: string;
  linkLabel?: string;
} => {
  if (code.startsWith('FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:')) {
    const purpose = code.split(':')[1];
    return {
      text: `Variabel template ${PURPOSE_LABEL[purpose] ?? purpose} belum di-setup`,
      section: 'binding',
      href: OFFICIAL_TEMPLATE_PATH,
      linkLabel: 'Atur variabel',
    };
  }
  if (code.startsWith('FOLLOWUP_TEMPLATE_NOT_SET:')) {
    const purpose = code.split(':')[1];
    return {
      text: `Template ${PURPOSE_LABEL[purpose] ?? purpose} belum diatur atau tidak lagi disetujui`,
      section: 'binding',
    };
  }
  switch (code) {
    case 'TARGET_CHANNEL_NOT_READY':
      return {
        text: 'Nomor Everpro belum terpasang atau belum siap dipakai',
        section: 'channel',
      };
    case 'EVERPRO_ACCOUNT_DISCONNECTED':
      return { text: 'Akun Everpro sedang terputus', section: 'channel' };
    case 'EVERPRO_DEVICE_INACTIVE':
      return { text: 'Device Everpro tidak aktif', section: 'channel' };
    case 'EVERPRO_DEVICE_NOT_FOUND':
      return { text: 'Device Everpro tidak ditemukan', section: 'channel' };
    case 'EVERPRO_AUTOREPLY_NOT_CONFIRMED':
      return {
        text: 'Konfirmasi bahwa auto-reply/AI agent Everpro sudah dimatikan belum dicentang',
        section: 'channel',
      };
    case 'EVERPRO_WEBHOOK_NOT_CONFIGURED':
      return {
        text: WEBHOOK_BLOCKER_TEXT,
        section: 'channel',
        href: '/pengaturan/whatsapp-everpro',
      };
    default:
      return { text: code, section: 'channel' };
  }
};

/** warnings[] dari PUT template-bindings → teks. */
export const describeWarning = (code: string) => {
  if (code.startsWith('TEMPLATE_MARKETING:')) {
    const purpose = code.split(':')[1];
    return `Template ${PURPOSE_LABEL[purpose] ?? purpose} berkategori Marketing. Biayanya lebih tinggi dari Utility.`;
  }
  return code;
};

/** templateWarnings[] (GET whatsapp-setting) → teks banner non-blocking. */
export const describeTemplateWarning = (code: string): string => {
  if (code.startsWith('FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:')) {
    const purpose = code.split(':')[1];
    return `Variabel template ${PURPOSE_LABEL[purpose] ?? purpose} belum di-setup atau perlu diperbarui. Follow-up akan gagal sampai variabel diatur.`;
  }
  return code;
};

/** Template yang boleh dipilih di dropdown binding / modal kirim (APPROVED, bukan AUTHENTICATION). */
export const isSelectableTemplate = (t: {
  status?: string | null;
  category?: string | null;
  canConfigure?: boolean;
}): boolean => {
  if (typeof t.canConfigure === 'boolean') return t.canConfigure;
  return (
    (t.status ?? 'APPROVED').toUpperCase() === 'APPROVED' &&
    (t.category || '').toUpperCase() !== 'AUTHENTICATION'
  );
};

export const NOT_SETUP_REASON = 'Belum di-setup';

/** Alasan template nonaktif di dropdown; null = boleh dipilih. */
export const templateDisabledReason = (t: {
  setupStatus?: string | null;
}): string | null => (t.setupStatus === 'READY' ? null : NOT_SETUP_REASON);

/** Opsi dropdown template: nonaktif + alasan bila setupStatus != READY. */
export const buildTemplateOptions = (
  templates: {
    id: string;
    name: string;
    language: string;
    category?: string;
    status?: string | null;
    canConfigure?: boolean;
    setupStatus?: string | null;
  }[],
  withCategory = false
) =>
  templates.filter(isSelectableTemplate).map((t) => {
    const reason = templateDisabledReason(t);
    const base = `${t.name} (${t.language})${withCategory && t.category ? ` · ${t.category}` : ''}`;
    return {
      name: reason ? `${base} — ${reason}` : base,
      value: t.id,
      disabled: !!reason,
      reason,
    };
  });

export const isMarketing = (category?: string | null) =>
  (category || '').toUpperCase() === 'MARKETING';

export const buttonParamEntries = (t?: WorkspaceTemplate | null) =>
  (t?.buttonParams ?? [])
    .filter((b) => (b.paramCount ?? 0) > 0)
    .map((b) => ({ index: String(b.index), count: b.paramCount }));

export const templateParamTotal = (t?: WorkspaceTemplate | null) =>
  t
    ? (t.headerParamCount || 0) +
      (t.bodyParamCount || 0) +
      buttonParamEntries(t).reduce((n, b) => n + b.count, 0)
    : 0;

export interface TextPart {
  text: string;
  variable: boolean;
}

/** Pecah teks template menjadi potongan biasa dan placeholder `{{n}}`. */
export const splitTemplateText = (text: string): TextPart[] => {
  const out: TextPart[] = [];
  const re = /\{\{\s*([^}]+?)\s*\}\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last)
      out.push({ text: text.slice(last, m.index), variable: false });
    out.push({ text: m[0], variable: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), variable: false });
  return out;
};

/** Ganti placeholder urut ke-i dengan values[i] bila terisi. */
export const renderTemplateText = (
  text: string,
  values: string[]
): TextPart[] => {
  let i = 0;
  return splitTemplateText(text).map((p) => {
    if (!p.variable) return p;
    const v = values[i++];
    return v ? { text: v, variable: false } : p;
  });
};

/** Radio provider selalu mengikuti provider aktif dari store, bukan state native browser. */
export const isProviderChecked = (
  activeProvider: string | null | undefined,
  provider: string
): boolean => activeProvider === provider;
