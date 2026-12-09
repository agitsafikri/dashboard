import type { EverproUsedBy } from '~/modules/pengaturan/whatsapp-everpro/types';

/** Teks kolom "Dipakai di": nama workspace + nomor. */
export const formatUsedBy = (u: EverproUsedBy): string =>
  `${u.workspaceName} (${u.phoneNumber})`;

/** Callback URL absolut: relatif digabung dengan baseUrl (mis. VITE_BASE_URL). */
export const resolveCallbackUrl = (
  callbackUrl: string,
  baseUrl: string
): string => {
  if (!callbackUrl) return callbackUrl;
  if (/^https?:\/\//i.test(callbackUrl)) return callbackUrl;
  if (!baseUrl) return callbackUrl;
  return `${baseUrl.replace(/\/+$/, '')}/${callbackUrl.replace(/^\/+/, '')}`;
};

/** True bila host tidak bisa dijangkau Everpro (localhost / jaringan privat / nama container). */
export const isUnreachableHost = (url: string): boolean => {
  const m = /^https?:\/\/(?:[^/?#@]*@)?(\[[^\]]*\]|[^/?#:]*)/i.exec(url || '');
  if (!m) return false;
  const host = m[1].toLowerCase();
  if (!host) return false;
  if (host === 'localhost' || host === '0.0.0.0' || host === '[::1]')
    return true;
  const ip = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(host);
  if (ip) {
    const a = Number(ip[1]);
    const b = Number(ip[2]);
    return (
      a === 127 ||
      a === 10 ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31)
    );
  }
  return !host.includes('.') && !host.startsWith('[');
};
