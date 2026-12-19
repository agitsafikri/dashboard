// Logika murni ModalSendTemplate (spec official-template §3.6, §5.3).
// Tanpa impor Vue/Pinia supaya bisa diuji dengan `node --test`.

export const ORDER_REQUIRED_TEXT =
  'Template ini butuh order aktif pada percakapan ini';

export interface SendPreview {
  renderedBody?: string | null;
  requiresOrder?: boolean;
  hasActiveOrder?: boolean;
}

/** Template yang butuh order tetapi percakapan tanpa order aktif. */
export const isOrderMissing = (p?: SendPreview | null): boolean =>
  !!p && p.requiresOrder === true && p.hasActiveOrder !== true;

/** Pesan di bawah pratinjau; null bila tidak ada hambatan. */
export const previewNotice = (p?: SendPreview | null): string | null =>
  isOrderMissing(p) ? ORDER_REQUIRED_TEXT : null;

/**
 * Tombol Kirim aktif hanya bila: template dipilih & siap (setup READY),
 * pratinjau sudah dimuat tanpa error, order tersedia bila dibutuhkan,
 * dan tidak sedang memuat/mengirim.
 */
export const canSendTemplate = (s: {
  setupStatus?: string | null;
  hasTemplate: boolean;
  preview?: SendPreview | null;
  previewLoading?: boolean;
  previewError?: string | null;
  sending?: boolean;
}): boolean =>
  s.hasTemplate &&
  s.setupStatus === 'READY' &&
  !!s.preview &&
  !s.previewLoading &&
  !s.previewError &&
  !s.sending &&
  !isOrderMissing(s.preview);

/**
 * Teks error kirim/pratinjau. `message` sudah dipetakan dari data.code oleh
 * everproErrorMessage; di sini hanya ditambah daftar variabel (`extra`).
 */
export const VARIABLE_LABEL: Record<string, string> = {
  nama_customer: 'Nama customer',
  kode_order: 'Kode order',
  nama_produk: 'Nama produk',
  harga_produk: 'Harga produk',
  telepon_customer: 'Telepon customer',
  nama_kontak: 'Nama kontak',
  nomor_kontak: 'Nomor kontak',
};

export const describeSendError = (
  code: string | undefined,
  message: string,
  extra?: { variables?: unknown } | null
): string => {
  if (code === 'TEMPLATE_VARIABLE_EMPTY' || code === 'ORDER_REQUIRED_FOR_TEMPLATE') {
    const vars = Array.isArray(extra?.variables)
      ? (extra!.variables as unknown[]).map(String)
      : [];
    if (vars.length)
      return `${message.replace(/[.\s]+$/, '')} (${vars.map((v) => VARIABLE_LABEL[v] ?? v).join(', ')})`;
  }
  return message;
};

/** Error yang berarti template belum siap → arahkan ke Template Official. */
export const needsSetupLink = (code?: string): boolean =>
  code === 'TEMPLATE_MAPPING_NOT_SET';

/** Hanya OWNER/ADMIN yang bisa membuka setup (spec K-OT2). */
export const canOpenSetup = (role?: string | null): boolean =>
  role === 'OWNER' || role === 'ADMIN';
