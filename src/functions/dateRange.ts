import moment from 'moment';
import { formatDateSystem, formatDateTimeSystem } from './moment';

export interface DateRangeShortcutItem {
  name: string;
  value: string;
}

/**
 * Pintasan periode yang dipakai seluruh filter: daftar pesanan, filter
 * chat, dan panel tanggal di daftar produk. Satu urutan untuk semuanya —
 * hari lebih dulu, lalu bulan, lalu rentang bergulir.
 */
export const dateRangeShortcuts: DateRangeShortcutItem[] = [
  { name: 'Kemarin', value: 'yesterday' },
  { name: 'Hari Ini', value: 'today' },
  { name: 'Bulan Ini', value: 'this-month' },
  { name: 'Bulan Lalu', value: 'last-month' },
  { name: '7 Hari Terakhir', value: 'last-7-days' },
  { name: '30 Hari Terakhir', value: 'last-30-days' },
  { name: '90 Hari Terakhir', value: 'last-90-days' },
];

/**
 * Rentang selalu dibulatkan ke awal dan akhir hari (00:00:00 – 23:59:59)
 * karena kolom tanggalnya dateTime: tanpa itu "Hari Ini" akan memotong
 * pesanan yang masuk setelah jam pintasan diklik.
 *
 * "N Hari Terakhir" menghitung hari ini sebagai salah satu dari N hari —
 * 7 Hari Terakhir berarti 7 hari, bukan 8.
 *
 * @param mode `dateTime` menghasilkan 'YYYY-MM-DD HH:mm:ss', `date` hanya
 *   'YYYY-MM-DD'. Sebagian filter menyimpan tanggal tanpa jam dan merakit
 *   jamnya sendiri saat mengirim permintaan.
 * @returns null bila `value` bukan pintasan yang dikenal.
 */
export const resolveDateRangeShortcut = (
  value: string,
  mode: 'date' | 'dateTime' = 'dateTime'
) => {
  const now = moment();
  let start: moment.Moment;
  let end: moment.Moment;

  switch (value) {
    case 'today':
      start = now.clone();
      end = now.clone();
      break;
    case 'yesterday':
      start = now.clone().subtract(1, 'day');
      end = start.clone();
      break;
    case 'last-7-days':
      start = now.clone().subtract(6, 'days');
      end = now.clone();
      break;
    case 'last-30-days':
      start = now.clone().subtract(29, 'days');
      end = now.clone();
      break;
    case 'last-90-days':
      start = now.clone().subtract(89, 'days');
      end = now.clone();
      break;
    case 'this-month':
      start = now.clone().startOf('month');
      end = now.clone().endOf('month');
      break;
    case 'last-month':
      start = now.clone().subtract(1, 'month').startOf('month');
      end = start.clone().endOf('month');
      break;
    default:
      return null;
  }

  const format = mode === 'date' ? formatDateSystem : formatDateTimeSystem;

  return {
    start: format(start.startOf('day')),
    end: format(end.endOf('day')),
  };
};

/**
 * Kebalikan dari resolveDateRangeShortcut: menebak pintasan mana yang sedang
 * aktif dari sepasang tanggal. Dipakai supaya status aktif tidak perlu
 * disimpan terpisah — begitu user menggeser salah satu tanggal lewat
 * kalender, pintasannya otomatis tidak lagi cocok dan sorotannya hilang.
 *
 * @returns value pintasan yang cocok, atau string kosong bila tidak ada.
 */
export const matchDateRangeShortcut = (
  start?: string | null,
  end?: string | null,
  mode: 'date' | 'dateTime' = 'dateTime'
) => {
  if (!start || !end) return '';

  const matched = dateRangeShortcuts.find((shortcut) => {
    const range = resolveDateRangeShortcut(shortcut.value, mode);

    return range?.start === start && range?.end === end;
  });

  return matched ? matched.value : '';
};
