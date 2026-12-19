// Logika murni menu Template Official. Tanpa impor Vue/Pinia supaya bisa
// diuji dengan `node --test` (tests/everpro-r5a*.test.mjs).

export interface WorkspaceLike {
  everproChannelAttached?: boolean | null;
  whatsappProvider?: string | null;
}

/** K-OT1: aktif bila nomor Everpro terpasang, apa pun provider-nya. */
export const isOfficialMenuActive = (ws?: WorkspaceLike | null): boolean =>
  ws?.everproChannelAttached === true;

/** Banner info §3.1: provider masih GOWA padahal nomor Everpro terpasang. */
export const showGowaBanner = (ws?: WorkspaceLike | null): boolean =>
  isOfficialMenuActive(ws) && ws?.whatsappProvider === 'GOWA';

/** K-OT2: hanya OWNER/ADMIN yang boleh mengatur & sinkron. */
export const canManageOfficial = (role?: string | null): boolean =>
  role === 'OWNER' || role === 'ADMIN';

export const OFFICIAL_MENU_HINT =
  'Aktif setelah nomor Everpro dipasang di workspace ini';

export const OFFICIAL_ROLE_PERMISSION = ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE'];

/** Status disetujui Meta + bukan AUTHENTICATION (sama dengan `canConfigure` backend). */
export const isConfigurable = (t: {
  status?: string | null;
  category?: string | null;
  canConfigure?: boolean;
}): boolean => {
  if (typeof t.canConfigure === 'boolean') return t.canConfigure;
  return (
    (t.status || '').toUpperCase() === 'APPROVED' &&
    (t.category || '').toUpperCase() !== 'AUTHENTICATION'
  );
};

/** Alasan tombol Atur Variabel nonaktif; null bila boleh di-setup. */
export const disabledReason = (t: {
  status?: string | null;
  category?: string | null;
  canConfigure?: boolean;
}): string | null => {
  if ((t.status || '').toUpperCase() !== 'APPROVED')
    return 'Belum disetujui Meta';
  if ((t.category || '').toUpperCase() === 'AUTHENTICATION')
    return 'Kategori Authentication tidak dapat dikirim';
  if (t.canConfigure === false) return 'Template ini tidak dapat di-setup';
  return null;
};

export const SETUP_LABEL: Record<string, string> = {
  READY: 'Siap',
  NOT_CONFIGURED: 'Belum di-setup',
  OUTDATED: 'Perlu diperbarui',
};
export const SETUP_BADGE_VARIANT: Record<string, string> = {
  READY: 'paid',
  NOT_CONFIGURED: 'delete',
  OUTDATED: 'pending',
};

/**
 * Teks/variasi kolom Setup. Template yang tidak bisa di-setup tidak punya
 * status setup bermakna → null (UI menampilkan strip).
 */
export const setupStatusOf = (t: {
  status?: string | null;
  category?: string | null;
  canConfigure?: boolean;
  setupStatus?: string | null;
}): { label: string; variant: string } | null => {
  if (!isConfigurable(t)) return null;
  const s = t.setupStatus || 'NOT_CONFIGURED';
  return {
    label: SETUP_LABEL[s] ?? s,
    variant: SETUP_BADGE_VARIANT[s] ?? 'delete',
  };
};

export const STATUS_OPTIONS = [
  { name: 'Semua status', value: '' },
  { name: 'APPROVED', value: 'APPROVED' },
  { name: 'PENDING', value: 'PENDING' },
  { name: 'REJECTED', value: 'REJECTED' },
];
export const CATEGORY_OPTIONS = [
  { name: 'Semua kategori', value: '' },
  { name: 'UTILITY', value: 'UTILITY' },
  { name: 'MARKETING', value: 'MARKETING' },
  { name: 'AUTHENTICATION', value: 'AUTHENTICATION' },
];

/** Sinkron satu template: kosong = sinkron semua; selain itu min 3 karakter. */
export const SYNC_NAME_MIN = 3;
export const validateSyncName = (
  raw: string | null | undefined
): { ok: boolean; name?: string; message?: string } => {
  const name = (raw ?? '').trim();
  if (!name) return { ok: false, message: 'Isi nama template' };
  if (name.length < SYNC_NAME_MIN)
    return { ok: false, message: `Nama template minimal ${SYNC_NAME_MIN} karakter` };
  return { ok: true, name };
};

export const describeSyncResult = (r?: {
  total?: number;
  created?: number;
  updated?: number;
  removed?: number;
} | null): string => {
  const n = (v?: number) => v ?? 0;
  return `Total ${n(r?.total)} · Baru ${n(r?.created)} · Diperbarui ${n(r?.updated)} · Dihapus ${n(r?.removed)}`;
};

// ---- Modal Atur Variabel ------------------------------------------------

export interface VariableLike {
  key: string;
  label?: string;
  source?: string | null;
}

export const variableGroups = (variables: VariableLike[]) => {
  const contact = variables.filter((v) => v.source === 'CONTACT');
  // variabel tanpa `source` dianggap dari order (semua variabel lama)
  const order = variables.filter((v) => v.source !== 'CONTACT');
  return { order, contact };
};

export const isOrderVariable = (
  variables: VariableLike[],
  key: string
): boolean => {
  const v = variables.find((x) => x.key === key);
  return !!v && v.source !== 'CONTACT';
};

export interface MappingDraft {
  header: string[];
  body: string[];
  buttons: { index: string; params: string[] }[];
}

const fill = (n: number, src?: string[]) =>
  Array.from({ length: Math.max(0, n) }, (_, i) => src?.[i] ?? '');

/** Draft kosong sebesar jumlah variabel template, diisi dari mapping lama bila ada. */
export const buildDraft = (
  t: {
    headerParamCount?: number;
    bodyParamCount?: number;
    buttons?: { index: string | number; count: number }[];
  } | null,
  existing?: {
    header?: string[];
    body?: string[];
    buttons?: { index: string | number; params?: string[] }[];
  } | null
): MappingDraft => ({
  header: fill(t?.headerParamCount ?? 0, existing?.header),
  body: fill(t?.bodyParamCount ?? 0, existing?.body),
  buttons: (t?.buttons ?? [])
    .filter((b) => (b.count ?? 0) > 0)
    .map((b) => ({
      index: String(b.index),
      params: fill(
        b.count,
        (existing?.buttons ?? []).find((x) => String(x.index) === String(b.index))
          ?.params
      ),
    })),
});

export const draftComplete = (d: MappingDraft): boolean =>
  [...d.header, ...d.body, ...d.buttons.flatMap((b) => b.params)].every(
    Boolean
  );

export const draftHasOrderVariable = (
  d: MappingDraft,
  variables: VariableLike[]
): boolean =>
  [...d.header, ...d.body, ...d.buttons.flatMap((b) => b.params)].some(
    (k) => !!k && isOrderVariable(variables, k)
  );

/** Pratinjau: `{{n}}` diganti `{key}` terpilih; belum dipilih tetap `{{n}}`. */
export const renderDraftPreview = (
  text: string,
  bodyKeys: string[]
): { text: string; variable: boolean }[] => {
  const out: { text: string; variable: boolean }[] = [];
  const re = /\{\{\s*([^}]+?)\s*\}\}/g;
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), variable: false });
    const key = bodyKeys[i++];
    out.push({ text: key ? `{${key}}` : m[0], variable: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), variable: false });
  return out;
};

/** Ringkasan kolom Variabel: jumlah {{n}} di Header, Isi (body), dan Tombol. */
export interface VariableSummaryInput {
  headerParamCount?: number | null;
  bodyParamCount?: number | null;
  buttons?: { count?: number | null }[] | null;
}
export interface VariableSummaryPart {
  label: string;
  count: number;
  text: string;
}
export interface VariableSummary {
  empty: boolean;
  parts: VariableSummaryPart[];
  text: string;
}
export const VARIABLE_SUMMARY_EMPTY = 'Tanpa variabel';
export const VARIABLE_SUMMARY_TOOLTIP =
  'Jumlah variabel {{n}} di Header, Isi pesan, dan Tombol template ini';

export const variableSummaryOf = (t: VariableSummaryInput): VariableSummary => {
  const buttons = (t.buttons ?? []).reduce((n, b) => n + (b?.count || 0), 0);
  const raw: [string, number][] = [
    ['Header', t.headerParamCount || 0],
    ['Isi', t.bodyParamCount || 0],
    ['Tombol', buttons],
  ];
  const parts = raw.map(([label, count]) => ({
    label,
    count,
    text: `${label} ${count}`,
  }));
  const empty = parts.every((p) => p.count === 0);
  return {
    empty,
    parts,
    text: empty ? VARIABLE_SUMMARY_EMPTY : parts.map((p) => p.text).join(' · '),
  };
};
