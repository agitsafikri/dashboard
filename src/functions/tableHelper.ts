/**
 * Menyambung halaman berikutnya ke daftar yang sudah termuat tanpa baris
 * ganda. Datanya bergerak: antara permintaan halaman 1 dan 2 bisa ada
 * pesanan baru masuk dan menggeser isi halaman, sehingga baris yang sama
 * terkirim dua kali.
 */
export function appendUniqueById<T extends { id?: any }>(
  existing: T[],
  incoming: T[]
) {
  const seen = new Set(existing.map((item) => String(item?.id)));

  return [
    ...existing,
    ...incoming.filter((item) => !seen.has(String(item?.id))),
  ];
}

/**
 * Daftar gulir-tanpa-henti kembali ke puncak setiap kali isinya direset —
 * cari, sort, ganti filter, atau setelah mutasi. Tanpa ini user tertinggal
 * di posisi gulir lama yang isinya sudah berganti.
 *
 * Yang bergulir di halaman dashboard adalah dokumen, bukan elemen tabel:
 * .dashboard-layout tingginya mengikuti isi (min-height 100dvh).
 */
export function scrollListToTop() {
  window.scrollTo({ top: 0 });
}

/**
 * Filter bernilai "Semua"/kosong tidak dikirim sebagai query param.
 *
 * Dipakai setiap daftar yang menyalin seluruh objek `request` menjadi
 * params: tanpa ini, filter yang sedang kosong tetap terkirim sebagai
 * `?tanggalAwalOrder=` dan sebagian endpoint membalas 400.
 *
 * Mengubah objek yang dioper, lalu mengembalikannya — selalu beri objek
 * params yang baru dirakit, bukan `request` itu sendiri.
 */
export function removeEmptyParams(params: any) {
  Object.keys(params).forEach((key) => {
    const value = params[key];
    if (value === '' || value === null || value === undefined) {
      delete params[key];
    }
  });
  return params;
}

export function tableHelper(request: any, getData: Function) {
  const setShow = async (value: any) => {
    request.show = value;
    request.page = 1;
    await getData();
  };

  const setPage = async (value: any) => {
    request.page = value;
    await getData();
  };

  const setFilter = async (fieldName: string, value: any) => {
    request[fieldName] = value;
    request.page = 1;
    await getData();
  };

  const setSort = async (sortBy: any, sortDirection: 'asc' | 'desc') => {
    request.sortBy = sortBy;
    request.sortDirection = sortDirection;
    request.page = 1;
    await getData();
  };

  return {
    setShow,
    setPage,
    setFilter,
    setSort,
  };
}
