// Fungsi murni (tanpa import runtime) agar mudah diuji.
export interface DeviceLike {
  phoneNumber: string;
  accountLabel?: string | null;
  deviceName?: string | null;
}

export const rawPhone = (n?: string | null) =>
  n ? `+${String(n).replace(/^\+/, '')}` : null;

/** Opsi device Everpro: "nomor — label akun" (R1). */
export const formatDeviceOption = (d: DeviceLike): string => {
  const label = d.accountLabel || d.deviceName;
  return `${rawPhone(d.phoneNumber)}${label ? ` — ${label}` : ''}`;
};

/**
 * Opsi select: semua device tersedia + device yang sedang terpasang
 * (tetap muncul walau tidak ada di available-devices).
 */
export const buildEverproOptions = (
  devices: (DeviceLike & { id: string })[],
  current: { deviceId: string; phoneNumber: string } | null
): { name: string; value: string }[] => {
  const opts = devices.map((d) => ({
    name: formatDeviceOption(d),
    value: d.id,
  }));
  if (current && !opts.some((o) => o.value === current.deviceId)) {
    const match = devices.find((d) => d.id === current.deviceId);
    opts.unshift({
      name: match ? formatDeviceOption(match) : (rawPhone(current.phoneNumber) ?? '-'),
      value: current.deviceId,
    });
  }
  return opts;
};

export const EMPTY_DEVICE_TEXT =
  'Belum ada nomor Everpro tersedia. Tambahkan akun di Pengaturan → Whatsapp Everpro, lalu Sinkron Device.';

export const ACTIVE_SWITCH_ACCOUNT_TEXT =
  'Pindah ke Gateway dulu sebelum mengganti ke akun Everpro lain.';
export const ACTIVE_RELEASE_TEXT =
  'Nomor provider aktif tidak bisa dilepas. Pindah provider dulu.';

/** Pesan untuk ACTIVE_CHANNEL_CANNOT_BE_REMOVED sesuai aksi (ganti vs lepas). */
export const activeChannelMessage = (everproDeviceId: string | null): string =>
  everproDeviceId ? ACTIVE_SWITCH_ACCOUNT_TEXT : ACTIVE_RELEASE_TEXT;
