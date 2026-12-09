import type { EverproUsedBy } from '~/modules/pengaturan/whatsapp-everpro/types';

/** Teks kolom "Dipakai di": nama workspace + nomor. */
export const formatUsedBy = (u: EverproUsedBy): string =>
  `${u.workspaceName} (${u.phoneNumber})`;
