// Logika murni blast Everpro (Template Official). Tanpa impor Vue/Pinia supaya
// bisa diuji dengan `node --test` (tests/everpro-blast.test.mjs).

export const OFFICIAL_TEMPLATE_PATH = '/template-chat/official';
export const NO_CHANNEL_HINT = 'Belum ada kanal WhatsApp';
export const GOWA_UNSUPPORTED_HINT = 'Blast belum tersedia untuk provider ini';
export const EVERPRO_HELP_TEXT = 'Blast Everpro hanya memakai template Official.';
export const COST_ACK_LABEL =
  'Saya paham setiap penerima dapat dikenai biaya template dari saldo Everpro';
export const EMPTY_TEMPLATES_TEXT =
  'Belum ada template Official yang layak dipakai untuk blast.';
export const AMBIGUOUS_PREFIX = 'AMBIGUOUS:';
export const AMBIGUOUS_CONFIRM_TEXT =
  'Pesan mungkin sudah terkirim; kirim ulang dapat berbiaya ganda';

export interface WorkspaceLike {
  whatsappProvider?: string | null;
  everproChannelAttached?: boolean | null;
}

export const isEverpro = (provider?: string | null): boolean =>
  provider === 'EVERPRO';

/**
 * Tombol Buat Campaign. EVERPRO: aktif bila punya kanal; nonaktif + tooltip
 * "Belum ada kanal WhatsApp" bila belum. Provider lain (bukan GOWA/kosong):
 * nonaktif seperti sebelumnya. GOWA tidak berubah.
 */
export const createButtonState = (
  ws?: WorkspaceLike | null
): { disabled: boolean; hint?: string } => {
  const p = ws?.whatsappProvider;
  if (p === 'EVERPRO') {
    return ws?.everproChannelAttached === true
      ? { disabled: false }
      : { disabled: true, hint: NO_CHANNEL_HINT };
  }
  if (p && p !== 'GOWA') return { disabled: true, hint: GOWA_UNSUPPORTED_HINT };
  return { disabled: false };
};

export const CATEGORY_LABEL: Record<string, string> = {
  MARKETING: 'Marketing',
  UTILITY: 'Utility',
  AUTHENTICATION: 'Authentication',
};

export const categoryBadgeOf = (
  category?: string | null
): { text: string; type: 'info' | 'warning' | 'success' } | null => {
  if (!category) return null;
  const c = category.toUpperCase();
  const text = CATEGORY_LABEL[c] ?? category;
  return { text, type: c === 'MARKETING' ? 'warning' : c === 'UTILITY' ? 'success' : 'info' };
};

/** Kolom Template di daftar: hanya campaign Everpro. */
export const listTemplateInfo = (row: {
  provider?: string | null;
  templateName?: string | null;
  templateCategory?: string | null;
}): { providerText: string; templateName: string | null; category: ReturnType<typeof categoryBadgeOf> } | null => {
  if (!isEverpro(row.provider)) return null;
  return {
    providerText: 'Everpro',
    templateName: row.templateName || null,
    category: categoryBadgeOf(row.templateCategory),
  };
};

export const REASON_TEXT: Record<string, string> = {
  MAPPING_NOT_READY: 'Atur Variabel dulu di Template Official',
  ORDER_VARIABLE_NOT_ALLOWED: 'Template memakai variabel order',
  NOT_APPROVED: 'Template belum disetujui',
  CATEGORY_NOT_ALLOWED: 'Kategori Authentication tidak boleh dipakai',
  NOT_FOUND: 'Template tidak ditemukan',
};

export const reasonText = (code: string): string => REASON_TEXT[code] ?? code;

/** Tautan ke halaman Template Official hanya untuk alasan yang bisa diperbaiki di sana. */
export const reasonHasLink = (code: string): boolean => code === 'MAPPING_NOT_READY';

export interface OfficialTemplate {
  id: string;
  name: string;
  language?: string | null;
  category?: string | null;
  bodyText?: string | null;
  variables?: { key: string; label: string }[] | null;
  eligible: boolean;
  reasons?: string[] | null;
}

export const templateOptionsOf = (list: OfficialTemplate[] | null | undefined) =>
  (list ?? []).map((t) => {
    const reasons = t.eligible ? [] : (t.reasons ?? []);
    const why = reasons.map(reasonText).join('; ');
    return {
      name: t.eligible ? t.name : `${t.name} — ${why || 'tidak layak'}`,
      value: t.id,
      disabled: !t.eligible,
      reason: why || null,
    };
  });

export const hasEligibleTemplate = (list: OfficialTemplate[] | null | undefined): boolean =>
  (list ?? []).some((t) => t.eligible);

export const showMappingLink = (list: OfficialTemplate[] | null | undefined): boolean =>
  !hasEligibleTemplate(list) ||
  (list ?? []).some((t) => !t.eligible && (t.reasons ?? []).some(reasonHasLink));

/** Wizard Pesan EVERPRO: yang disembunyikan & yang ditampilkan. */
export const stepPesanLayout = (provider?: string | null) =>
  isEverpro(provider)
    ? { sourceToggle: false, editor: false, media: false, placeholders: false, officialPicker: true }
    : { sourceToggle: true, editor: true, media: true, placeholders: true, officialPicker: false };

export const canNextPesan = (
  provider: string | null | undefined,
  draft: { name: string; messageSource: string; templateId?: string | null; content: string; everproTemplateId?: string | null },
  list?: OfficialTemplate[] | null
): boolean => {
  if (!draft.name.trim()) return false;
  if (isEverpro(provider)) {
    const t = (list ?? []).find((x) => x.id === draft.everproTemplateId);
    return !!t && t.eligible;
  }
  if (draft.messageSource === 'TEMPLATE') return !!draft.templateId;
  return draft.content.trim().length > 0;
};

/** Pratinjau badan template: {{n}} diisi contoh sesuai urutan variabel. */
export const SAMPLE_VALUE: Record<string, string> = {
  nama_kontak: 'Nama Contoh',
  nomor_kontak: '08123456789',
};

export const renderTemplatePreview = (t?: OfficialTemplate | null): string => {
  if (!t) return '';
  const vars = t.variables ?? [];
  return (t.bodyText ?? '').replace(/\{\{\s*(\d+)\s*\}\}/g, (m, n) => {
    const v = vars[Number(n) - 1];
    return v ? (SAMPLE_VALUE[v.key] ?? `[${v.label}]`) : m;
  });
};

export const variableLabelsOf = (t?: OfficialTemplate | null): string[] =>
  (t?.variables ?? []).map((v) => v.label);

/** Payload buat campaign. EVERPRO: OFFICIAL tanpa content/mediaLink/templateId. */
export const buildCreatePayload = (
  provider: string | null | undefined,
  draft: {
    importId: number | null;
    name: string;
    targetType: string;
    messageSource: string;
    templateId?: string | null;
    content: string;
    mediaLink?: string | null;
    everproTemplateId?: string | null;
  },
  acknowledgeCost: boolean
): Record<string, any> => {
  if (isEverpro(provider)) {
    return {
      importId: draft.importId,
      name: draft.name,
      targetType: draft.targetType,
      messageSource: 'OFFICIAL',
      everproTemplateId: draft.everproTemplateId,
      acknowledgeCost: acknowledgeCost === true,
      deviceId: null,
      config: null,
    };
  }
  return {
    importId: draft.importId,
    name: draft.name,
    targetType: draft.targetType,
    messageSource: draft.messageSource,
    templateId: draft.messageSource === 'TEMPLATE' ? draft.templateId : null,
    content: draft.messageSource === 'CUSTOM' ? draft.content : null,
    mediaLink: draft.mediaLink,
    deviceId: null,
    config: null,
  };
};

/** Tombol Buat/Start di Review: EVERPRO wajib kotak biaya dicentang. */
export const canSubmitReview = (
  provider: string | null | undefined,
  costAck: boolean,
  submitting: boolean
): boolean => !submitting && (!isEverpro(provider) || costAck === true);

/** Perkiraan durasi: Everpro dari maxPerMinute (bila ada), selain itu 1,5 dtk/pesan. */
export const estimateDurationText = (
  recipients: number,
  maxPerMinute?: number | null,
  fallbackMsPerMessage = 1500
): string => {
  const totalSec =
    maxPerMinute && maxPerMinute > 0
      ? Math.ceil((recipients / maxPerMinute) * 60)
      : Math.ceil((recipients * fallbackMsPerMessage) / 1000);
  if (totalSec < 60) return `± ${totalSec} detik`;
  const minutes = Math.ceil(totalSec / 60);
  if (minutes < 60) return `± ${minutes} menit`;
  return `± ${(minutes / 60).toFixed(1)} jam`;
};

const BLAST_ERRORS: Record<string, string> = {
  BLAST_OFFICIAL_TEMPLATE_ONLY: 'Blast Everpro hanya memakai template Official.',
  BLAST_TEMPLATE_NOT_ELIGIBLE:
    'Template tidak layak dipakai. Periksa pengaturan variabel di Template Official.',
  BLAST_COST_NOT_ACKNOWLEDGED:
    'Centang persetujuan biaya template terlebih dahulu.',
  BLAST_CAMPAIGN_ACTIVE_EXISTS:
    'Masih ada campaign Everpro yang aktif. Selesaikan atau batalkan dulu sebelum membuat yang baru.',
  BLAST_CHANNEL_NOT_READY:
    'Kanal WhatsApp Everpro belum siap. Pasang nomor Everpro di workspace ini terlebih dahulu.',
  BLAST_NOT_SUPPORTED_FOR_PROVIDER: 'Blast belum tersedia untuk provider ini.',
};

/** Pesan error BLAST_* berbahasa Indonesia; null bila bukan kode BLAST. */
export const blastErrorText = (
  code?: string | null,
  extra?: Record<string, any> | null
): string | null => {
  if (!code) return null;
  if (code === 'BLAST_RECIPIENT_LIMIT_EXCEEDED') {
    const max = extra?.max;
    return max != null
      ? `Jumlah penerima melebihi batas. Maksimal ${max} penerima per campaign.`
      : 'Jumlah penerima melebihi batas maksimal per campaign.';
  }
  if (code === 'BLAST_TEMPLATE_NOT_ELIGIBLE') {
    const reasons: string[] = Array.isArray(extra?.reasons) ? extra!.reasons : [];
    const why = reasons.map(reasonText).join('; ');
    return why
      ? `Template tidak layak dipakai: ${why}.`
      : BLAST_ERRORS[code];
  }
  return BLAST_ERRORS[code] ?? null;
};

export const PAUSE_BANNERS: Record<string, { text: string; link?: boolean; type: 'warning' | 'danger' }> = {
  INSUFFICIENT_CREDIT: { text: 'Saldo Everpro habis, tambah saldo lalu Lanjutkan', type: 'danger' },
  CHANNEL_UNAVAILABLE: {
    text: 'Kanal WhatsApp Everpro tidak tersedia. Periksa device/akun Everpro, lalu Lanjutkan',
    type: 'danger',
  },
  TEMPLATE_UNAVAILABLE: {
    text: 'Template Official tidak lagi tersedia atau tidak disetujui. Periksa di Template Official, lalu Lanjutkan',
    link: true,
    type: 'danger',
  },
  PROVIDER_CHANGED: {
    text: 'Provider WhatsApp workspace berubah. Campaign Everpro dijeda dan tidak dapat dilanjutkan sebelum provider dikembalikan ke Everpro',
    type: 'warning',
  },
};

/** Banner di detail: hanya PAUSED + pauseReason dikenal. */
export const pauseBannerOf = (
  status?: string | null,
  pauseReason?: string | null
): { text: string; link: boolean; type: 'warning' | 'danger' } | null => {
  if (status !== 'PAUSED' || !pauseReason) return null;
  const b = PAUSE_BANNERS[pauseReason];
  return b ? { text: b.text, link: !!b.link, type: b.type } : null;
};

export const isAmbiguousError = (lastError?: string | null): boolean =>
  !!lastError && lastError.startsWith(AMBIGUOUS_PREFIX);

/** Teks alasan di daftar penerima (gagal/dilewati). */
export const recipientReasonText = (
  status?: string | null,
  lastError?: string | null
): string | null => {
  if (!lastError) return null;
  if (isAmbiguousError(lastError)) {
    const rest = lastError.slice(AMBIGUOUS_PREFIX.length).trim();
    return `Status tidak pasti, pesan mungkin sudah terkirim${rest ? ` (${rest})` : ''}`;
  }
  if (lastError.startsWith('VARIABLE_EMPTY')) {
    const key = lastError.split(':')[1]?.trim();
    const label =
      key === 'nama_kontak' ? 'nama kontak' : key === 'nomor_kontak' ? 'nomor kontak' : key;
    return label
      ? `Dilewati: ${label} kosong sehingga variabel template tidak terisi`
      : 'Dilewati: variabel template kosong';
  }
  return status === 'FAILED' || status === 'SKIPPED' ? lastError : null;
};

/**
 * Retry gagal pada campaign Everpro selalu meminta konfirmasi biaya ganda:
 * daftar penerima berhalaman, jadi pesan AMBIGUOUS bisa belum termuat.
 */
export const retryNeedsAmbiguousConfirm = (
  provider: string | null | undefined
): boolean => isEverpro(provider);
