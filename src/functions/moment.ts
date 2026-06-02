import moment from 'moment';
moment.locale('id', {
  months: [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ],
  monthsShort: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ],
  weekdays: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  weekdaysShort: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
  weekdaysMin: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
});

export function formatDate(date: any) {
  return moment(date).format('DD MMMM YYYY');
}
export function formatDate2(date: any) {
  return moment(date).format('DD-MM-YYYY');
}
export function formatFullDate(date: any) {
  return moment(date).format('dddd, DD MMMM YYYY');
}
export function formatDateTime(date: any) {
  return moment(date).format('DD MMMM YYYY, HH:mm:ss');
}
export function formatDateTime2(date: any) {
  return moment(date).format('DD-MM-YYYY, HH:mm:ss');
}
export function formatFullDateTime(date: any) {
  return moment(date).format('dddd, DD MMMM YYYY HH:mm:ss');
}
export function formatTime(date: any) {
  return moment(date).format('HH:mm:ss');
}
export function formatDateSystem(date: any) {
  return moment(date).format('YYYY-MM-DD');
}
export function formatDateTimeSystem(date: any) {
  return moment(date).format('YYYY-MM-DD HH:mm:ss');
}
