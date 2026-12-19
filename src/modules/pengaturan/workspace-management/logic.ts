// Logika murni "Kanal WhatsApp" pada Tambah/Ubah Workspace (spec R6 §5).
// Tanpa Vue/Pinia supaya bisa diuji dengan `node --test` (tests/everpro-r6b.test.mjs).
// @ts-ignore  Node strip-types butuh ekstensi .ts (tes node); vue-tsc tidak
import { rawPhone } from './whatsapp/utils/deviceOptions.ts';
// @ts-ignore
import { describeBlocker, filterBlockers } from './whatsapp/labels.ts';

export type ChannelChoice = 'GOWA' | 'EVERPRO';

export const CHANNEL_LABEL = 'Kanal WhatsApp';
export const CHANNEL_HELP_TEXT =
  'Kanal lain dapat dipasang nanti di tab WhatsApp workspace.';
export const EVERPRO_EMPTY_TEXT =
  'Belum ada device Everpro yang tersedia. Tambahkan akun di Pengaturan > WhatsApp Everpro.';
export const ACCOUNT_DISCONNECTED_SUFFIX = '(akun terputus)';
export const GOWA_REQUIRED_TEXT = 'Pilih nomor GOWA';
export const EVERPRO_REQUIRED_TEXT = 'Pilih device Everpro';
export const GOWA_FIRST_HINT = 'Pasang nomor GOWA dulu';
export const SETUP_BANNER_TITLE = 'Setup Everpro belum lengkap';

/**
 * D-W4: radio Everpro hanya bila modul Everpro aktif (penanda menu Everpro:
 * `everproStore.enabled !== false`) DAN pengguna OWNER.
 */
export const canChooseEverpro = (
  everproEnabled: boolean | null | undefined,
  role: string | null | undefined
): boolean => everproEnabled !== false && role === 'OWNER';

export interface ChannelSelection {
  wabaId?: string | null;
  everproDeviceId?: string | null;
}

/** Pesan galat bila kanal terpilih belum diisi; null = valid. */
export const validateChannel = (
  channel: ChannelChoice,
  sel: ChannelSelection
): string | null => {
  if (channel === 'EVERPRO')
    return sel.everproDeviceId ? null : EVERPRO_REQUIRED_TEXT;
  return sel.wabaId ? null : GOWA_REQUIRED_TEXT;
};

/** Mengganti radio mengosongkan pilihan sebelumnya. */
export const clearedSelection = (): { wabaId: string; everproDeviceId: string } => ({
  wabaId: '',
  everproDeviceId: '',
});

/** Hanya satu kanal; kunci kanal lain tidak pernah ikut terkirim. */
export const buildChannelPayload = (
  channel: ChannelChoice,
  sel: ChannelSelection
): { wabaId: string } | { everproDeviceId: string } =>
  channel === 'EVERPRO'
    ? { everproDeviceId: String(sel.everproDeviceId ?? '') }
    : { wabaId: String(sel.wabaId ?? '') };

export const buildCreatePayload = (
  item: Record<string, any>,
  channel: ChannelChoice,
  sel: ChannelSelection
): Record<string, any> => {
  const { id, wabaId, everproDeviceId, ...rest } = item;
  return { ...rest, ...buildChannelPayload(channel, sel) };
};

/** Payload ubah workspace: wabaId kosong dikirim null (= tidak diubah). */
export const buildUpdatePayload = (
  item: Record<string, any>
): Record<string, any> => {
  const {
    gudang,
    users,
    provider,
    nomorKanal,
    everproDeviceId,
    wabaId,
    ...rest
  } = item;
  return { ...rest, wabaId: wabaId ? wabaId : null };
};

export interface DeviceInfo {
  id: string;
  phoneNumber: string;
  deviceName?: string | null;
  accountLabel?: string | null;
  accountStatus?: string | null;
}

/** `<nomor> · <deviceName> (<accountLabel>)`; akun tidak CONNECTED → nonaktif. */
export const deviceLabel = (d: DeviceInfo): string => {
  let text = rawPhone(d.phoneNumber) ?? '-';
  if (d.deviceName) text += ` · ${d.deviceName}`;
  if (d.accountLabel) text += ` (${d.accountLabel})`;
  return text;
};

export const buildCreateDeviceOptions = (devices: DeviceInfo[]) =>
  devices.map((d) => {
    const connected = d.accountStatus === 'CONNECTED';
    return {
      name: connected
        ? deviceLabel(d)
        : `${deviceLabel(d)} ${ACCOUNT_DISCONNECTED_SUFFIX}`,
      value: d.id,
      disabled: !connected,
    };
  });

/** Daftar workspace: nomor kanal, fallback nomorWaba. */
export const channelNumberOf = (row: {
  nomorKanal?: string | null;
  nomorWaba?: string | null;
}): string | null => row.nomorKanal || row.nomorWaba || null;

export const providerBadgeOf = (
  provider?: string | null
): { text: string; type: 'success' | 'info' } | null => {
  if (provider === 'EVERPRO') return { text: 'Everpro', type: 'info' };
  if (provider === 'GOWA') return { text: 'GOWA', type: 'success' };
  return null;
};

/** Ubah workspace: info read-only untuk workspace tanpa waba. */
export const channelInfoText = (item: {
  wabaId?: string | null;
  provider?: string | null;
  nomorKanal?: string | null;
}): string | null => {
  if (item.wabaId) return null;
  const number = item.nomorKanal ? rawPhone(item.nomorKanal) : '-';
  const name = item.provider === 'GOWA' ? 'GOWA' : 'Everpro';
  return `Kanal: ${name} - ${number}. Kelola di tab WhatsApp`;
};

/** Tab WhatsApp: opsi provider GOWA dinonaktifkan bila workspace tanpa waba (D-W6). */
export const gowaActivateHint = (wabaId?: string | null): string | null =>
  wabaId ? null : GOWA_FIRST_HINT;

export interface SetupBanner {
  title: string;
  items: { code: string; text: string; href?: string; linkLabel?: string }[];
}

/**
 * Banner "Setup Everpro belum lengkap": hanya provider EVERPRO dengan
 * switchBlockers (di luar yang diabaikan) tidak kosong. Daftar tugas.
 */
export const setupBannerOf = (
  provider: string | null | undefined,
  blockers: string[] | null | undefined
): SetupBanner | null => {
  if (provider !== 'EVERPRO') return null;
  const codes = filterBlockers(blockers);
  if (codes.length === 0) return null;
  return {
    title: SETUP_BANNER_TITLE,
    items: codes.map((code) => {
      const d = describeBlocker(code);
      return { code, text: d.text, href: d.href, linkLabel: d.linkLabel };
    }),
  };
};

/** Peringatan template yang sudah tercakup di daftar setup tidak ditampilkan dua kali. */
export const dedupeWarnings = (
  warnings: string[] | null | undefined,
  banner: SetupBanner | null
): string[] => {
  const covered = new Set((banner?.items ?? []).map((i) => i.code));
  return (warnings ?? []).filter((w) => !covered.has(w));
};
