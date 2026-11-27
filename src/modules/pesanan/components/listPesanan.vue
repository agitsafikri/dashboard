<script setup lang="ts">
import cartOff from 'icons/CartOff.vue';
import eye from 'icons/Eye.vue';
import filterOutline from 'icons/FilterOutline.vue';
import menuDown from 'icons/MenuDown.vue';
import squareEditOutline from 'icons/SquareEditOutline.vue';
import trayArrowDown from 'icons/TrayArrowDown.vue';
import ChipCustom from '~/components/common/ChipCustom.vue';
import { resolveDateRangeShortcut } from '~/functions/dateRange';
import { setDelimiter, setMoneyDelimiter } from '~/functions/delimiter';
import { formatDateTime } from '~/functions/moment';
import { removeEmptyParams, scrollListToTop } from '~/functions/tableHelper';
import ModalDetailPesanan from './ModalDetailPesanan.vue';
import ProdukFilterSelect from './ProdukFilterSelect.vue';
import ModalEditPesanan from './ModalEditPesanan.vue';

const formatDateCell = (value: any) => {
  if (!value) return '-';
  return formatDateTime(value);
};

const getStatusType = (status: string) => {
  if (status === 'PAID') return 'success';
  if (status === 'UNPAID') return 'warning';
  if (status === 'CANCELLED') return 'danger';
  return 'neutral';
};

const getStatusEksporType = (status: boolean | null) => {
  if (status === true) return 'success';
  return 'neutral';
};

const getStatusEksporLabel = (status: boolean | null) => {
  if (status === true) return 'Sudah';
  if (status === false) return 'Belum';
  return '-';
};

const responsiveStore = useResponsiveStore();
const orderNotificationStore = useOrderNotificationStore();
const authStore = useAuthStore();
const locationStore = useLocationStore();
const pesananStore = usePesananStore();
const produkStore = useProdukStore();
const router = useRouter();
const columns = [
  {
    label: 'ID Pesanan',
    fieldName: 'orderCode',
    isSortable: false,
  },
  {
    label: 'Customer',
    fieldName: 'namaCustomer',
    isSortable: false,
  },
  {
    label: 'Produk',
    fieldName: 'namaProduk',
    isSortable: false,
  },
  {
    label: 'Provinsi',
    fieldName: 'provinsi',
    isSortable: false,
  },
  {
    label: 'Status',
    fieldName: 'status',
    isSortable: false,
  },
  {
    label: 'Notes',
    fieldName: 'notes',
    isSortable: false,
    className: 'word-break-normal w-200',
  },
  {
    label: 'Tanggal Order',
    fieldName: 'tanggalOrder',
    isSortable: false,
  },
  {
    label: 'Paid at',
    fieldName: 'paidAt',
    isSortable: false,
  },
  {
    label: 'Jenis Pembayaran',
    fieldName: 'jenisPembayaran',
    isSortable: false,
  },
  {
    label: 'Status Ekspor',
    fieldName: 'statusEkspor',
    isSortable: false,
  },
  {
    label: 'Aksi',
    fieldName: 'action',
    isSortable: false,
  },
];
const modal: Ref<string | null> = ref('');
const loading: Ref<string | null> = ref(null);
const request = reactive({
  page: 1,
  // Satu batch gulir. Lebih besar dari 10 karena tidak ada lagi tombol
  // halaman: layar lebar perlu beberapa kali muat hanya untuk terisi.
  show: 25,
  sortBy: 'name',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
  searchBy: 'orderCode',
  statusEkspor: null as boolean | null,
  roStatusEkspor: '',
  jenisPembayaran: null as string | null,
  roJenisPembayaran: '',
  tanggalAwalPaid: '',
  tanggalAkhirPaid: '',
  tanggalAwalOrder: '',
  tanggalAkhirOrder: '',
  isDouble: false,
  workspaceId: authStore.user.activeWorkspace.id,
});
const selectedIds = ref<(number | string)[]>([]);
const isLoadMore = ref(false);
const tableRef = ref<any>(null);
const loadMoreError = ref(false);
const searchCategoryList = ref([
  {
    name: 'ID Pesanan',
    value: 'orderCode',
  },
  {
    name: 'Nama Produk',
    value: 'namaProduk',
  },
  {
    name: 'Nama Customer',
    value: 'namaCustomer',
  },
  {
    name: 'Nomor Whatsapp',
    value: 'nomorWhatsapp',
  },
]);
const searchCategory = ref({
  name: 'ID Pesanan',
  value: 'orderCode',
});
const selectedAction = ref<{ name: string; value: string } | null>(null);


interface FilterOption {
  name: string;
  value: any;
}

// "Semua" hanya untuk Status Ekspor yang tetap pilihan tunggal. Lima filter
// lainnya multi-select, dan di sana array kosong sudah berarti tanpa filter.
const OPTION_SEMUA = { name: 'Semua', value: '' };

// Nilai mengikuti enum backend (JenisPembayaran), bukan label tampilannya.
// Pilihan tunggal, jadi "Semua" ikut masuk daftar sebagai cara
// mengosongkannya — pola yang sama dengan Status Ekspor di bawah.
const listJenisPembayaran = ref<FilterOption[]>([
  OPTION_SEMUA,
  {
    name: 'Bank Transfer',
    value: 'BANK_TRANSFER',
  },
  {
    name: 'COD',
    value: 'COD',
  },
]);
const listStatusEkspor = ref([
  OPTION_SEMUA,
  {
    name: 'Belum',
    value: false,
  },
  {
    name: 'Sudah',
    value: true,
  },
]);

// Pilihan disimpan sebagai objek {name, value} karena MultipleSelectCustom
// membutuhkannya untuk menggambar chip; id-nya dirakit saat param dibentuk.
const selectedProvinsi = ref<FilterOption[]>([]);
const selectedKota = ref<FilterOption[]>([]);
const selectedKecamatan = ref<FilterOption[]>([]);
const selectedStatus = ref<FilterOption[]>([]);

/**
 * Opsi produk dimuat dari server dengan pencarian dan halaman, karena satu
 * workspace bisa punya ratusan produk. State-nya tinggal di komponen,
 * sejalan dengan filter lain di panel ini.
 *
 * Nama produk terpilih tidak perlu di-cache: chip digambar dari `selected`
 * dan tidak pernah dicari di `list`, jadi label chip tetap utuh meski
 * produknya tidak ada di hasil pencarian yang sedang tampil.
 */
const MAX_PRODUK_FILTER = 100;
const PRODUK_OPTION_LIMIT = 20;

const selectedProduk = ref<FilterOption[]>([]);
const produkOptions = ref<FilterOption[]>([]);
const produkKeyword = ref('');
const produkPage = ref(1);
const produkLast = ref(true);
const loadingProduk = ref(false);

// Nomor urut permintaan: respons lama yang datang belakangan diabaikan
// supaya hasil "ko" tidak menimpa hasil "kopi". AbortController tidak
// dipakai karena getData() tidak meneruskan opsi axios.
let produkRequestId = 0;

const isProdukLimitReached = computed(
  () => selectedProduk.value.length >= MAX_PRODUK_FILTER
);

const loadingKota = ref(false);
const loadingKecamatan = ref(false);

// Level bawah hanya aktif saat level atasnya tepat satu nilai; lebih dari itu
// kombinasinya ambigu dan ditolak backend.
const canSelectKota = computed(() => selectedProvinsi.value.length === 1);
const canSelectKecamatan = computed(
  () => canSelectKota.value && selectedKota.value.length === 1
);

const closeModal = () => {
  modal.value = null;
  loading.value = null;
  selectedItem.value = null;
  rowActionItem.value = null;
  rowActionStatus.value = null;
};

const onSelectAction = (data: { name: string; value: string }) => {
  selectedAction.value = data;
};

const selectedItem = ref<any>(null);
const openModal = (type: string, data?: any) => {
  modal.value = type;
  selectedItem.value = data;

  // Opsi produk dimuat saat panel filter pertama kali dibuka, bukan saat
  // halaman dimuat: daftar pesanan tidak membutuhkannya sampai panelnya
  // benar-benar dilihat.
  if (type === 'filter' && produkOptions.value.length === 0) {
    fetchProdukOptions(1);
  }
};

// Tindakan per baris. Posisi menu dihitung fixed dari tombolnya karena
// kontainer tabel memakai overflow auto yang akan memotong menu absolute.
const statusDropdown = ref<{
  row: any;
  top: number;
  left: number;
} | null>(null);

const toggleStatusDropdown = (row: any, event: MouseEvent) => {
  if (statusDropdown.value?.row?.id === row.id) {
    statusDropdown.value = null;
    return;
  }
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  statusDropdown.value = {
    row,
    top: rect.bottom + 4,
    left: Math.max(8, rect.right - 160),
  };
};

const rowActionItem = ref<any>(null);
const rowActionStatus = ref<{ name: string; value: string } | null>(null);

const openRowStatusModal = (row: any, status: any) => {
  statusDropdown.value = null;
  rowActionItem.value = row;
  rowActionStatus.value = status;
  modal.value = 'update-status';
};

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};


const toCommaParam = (items: FilterOption[]) =>
  items.map((item) => item.value).join(',');

/**
 * Satu sumber param untuk list dan export, supaya isi file export selalu sama
 * dengan yang tampil di layar. Filter multi dikirim sebagai satu string dipisah
 * koma: serialisasi bawaan axios menghasilkan `status[]=` yang tidak dibaca
 * backend dan membuat filter diam-diam tidak diterapkan.
 */
const buildOrderFilterParams = (page = request.page) => {
  const params: any = { ...request, page };
  params.limit = params.show;
  delete params.show;
  delete params.totalPage;
  delete params.roStatusEkspor;
  delete params.roJenisPembayaran;

  params.idProvinsi = toCommaParam(selectedProvinsi.value);
  params.idKota = toCommaParam(selectedKota.value);
  params.idKecamatan = toCommaParam(selectedKecamatan.value);
  params.status = toCommaParam(selectedStatus.value);
  params.idProduk = toCommaParam(selectedProduk.value);

  if (!params.isDouble) delete params.isDouble;

  return removeEmptyParams(params);
};

/**
 * Jalur "baca ulang dari awal": filter, pencarian, sort, dan setiap mutasi.
 * Daftar yang sudah digulir panjang sengaja dibuang dan posisi gulir
 * dikembalikan ke puncak — menyambung diam-diam di tengah daftar membuat
 * baris hasil perubahan muncul di tempat yang tidak dilihat user.
 *
 * Punya efek samping (menutup modal, melepas aksi terpilih), jadi jalur
 * muat-lanjutan tidak boleh memakainya.
 */
const getData = async () => {
  request.page = 1;
  loading.value = 'get-data';
  loadMoreError.value = false;
  // Daftar diganti seluruhnya, jadi centang lama tidak lagi menunjuk
  // baris yang sama.
  tableRef.value?.resetSelection();

  const response = await pesananStore.onIndex(buildOrderFilterParams(1));
  if (response?.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }

  selectedAction.value = null;
  closeModal();
  scrollListToTop();
};

/** Halaman lanjutan: menyambung, tidak pernah mengosongkan daftar. */
const loadMore = async () => {
  if (isLoadMore.value || loading.value === 'get-data') return;
  if (request.page >= request.totalPage) return;

  isLoadMore.value = true;
  loadMoreError.value = false;
  const response = await pesananStore.onIndex(
    buildOrderFilterParams(request.page + 1),
    true
  );

  if (response?.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  } else {
    // Penanda ini yang menghentikan observer; tanpa itu ia memanggil ulang
    // seketika dan permintaan gagal beruntun selama sentinel terlihat.
    loadMoreError.value = true;
  }

  isLoadMore.value = false;
};

const getProvince = async () => {
  await locationStore.onIndexProvince();
};

const getCity = async (id: number) => {
  await locationStore.onIndexCity(id);
};

const getDistrict = async (id: number) => {
  await locationStore.onIndexDistrict(id);
};

/** "Semua" dikirim sebagai string kosong; boolean statusEkspor ke null */
const toFilterValue = (value: any) => (value === '' ? null : value);

const addOption = (list: Ref<FilterOption[]>, selected: any) => {
  if (!selected) return false;
  if (list.value.some((item) => item.value === selected.value)) return false;

  list.value = [...list.value, selected];
  return true;
};

const removeOption = (list: Ref<FilterOption[]>, value: any) => {
  list.value = list.value.filter((item) => item.value !== value);
};

/**
 * Kota & kecamatan selalu dikosongkan tiap provinsi berubah. Nilai yang
 * tertinggal di state akan ikut terkirim sebagai filter yang tidak terlihat
 * user dan ditolak backend dengan FILTER_LOCATION_CONFLICT.
 */
const syncKotaOptions = async () => {
  selectedKota.value = [];
  selectedKecamatan.value = [];

  if (!canSelectKota.value) return;

  loadingKota.value = true;
  await getCity(selectedProvinsi.value[0].value);
  loadingKota.value = false;
};

const syncKecamatanOptions = async () => {
  selectedKecamatan.value = [];

  if (!canSelectKecamatan.value) return;

  loadingKecamatan.value = true;
  await getDistrict(selectedKota.value[0].value);
  loadingKecamatan.value = false;
};

const handleSelectProvince = async (selected: any) => {
  if (!addOption(selectedProvinsi, selected)) return;
  await syncKotaOptions();
};

const handleRemoveProvince = async (value: any) => {
  removeOption(selectedProvinsi, value);
  await syncKotaOptions();
};

const handleSelectCity = async (selected: any) => {
  if (!addOption(selectedKota, selected)) return;
  await syncKecamatanOptions();
};

const handleRemoveCity = async (value: any) => {
  removeOption(selectedKota, value);
  await syncKecamatanOptions();
};

const handleSelectDistrict = (selected: any) => {
  addOption(selectedKecamatan, selected);
};

const handleRemoveDistrict = (value: any) => {
  removeOption(selectedKecamatan, value);
};

const handleSelectStatus = (selected: any) => {
  addOption(selectedStatus, selected);
};

const handleRemoveStatus = (value: any) => {
  removeOption(selectedStatus, value);
};

const handleSelectJenisPembayaran = (selected: any) => {
  if (!selected) return;

  // "Semua" bernilai string kosong; toFilterValue mengubahnya jadi null
  // supaya removeEmptyParams membuangnya dari query.
  request.jenisPembayaran = toFilterValue(selected.value);
  request.roJenisPembayaran = selected.name;
};

const fetchProdukOptions = async (page = 1) => {
  const requestId = ++produkRequestId;
  loadingProduk.value = true;

  const response = await produkStore.onDropdownPage({
    workspaceId: request.workspaceId,
    search: produkKeyword.value,
    page,
    limit: PRODUK_OPTION_LIMIT,
  });

  // Sudah ada permintaan yang lebih baru; hasil ini tidak boleh menimpanya,
  // dan loading-nya pun milik permintaan yang lebih baru itu.
  if (requestId !== produkRequestId) return;

  loadingProduk.value = false;
  if (!response?.success) return;

  const mapped: FilterOption[] = (response.data?.content ?? []).map(
    (item: any) => ({ name: item.namaProduk, value: item.id })
  );

  produkOptions.value =
    page === 1
      ? mapped
      : [
          ...produkOptions.value,
          ...mapped.filter(
            (item) =>
              !produkOptions.value.some((opt) => opt.value === item.value)
          ),
        ];

  produkPage.value = page;
  produkLast.value = response.data?.last ?? true;
};

const handleSearchProduk = (keyword: string) => {
  produkKeyword.value = keyword;
  fetchProdukOptions(1);
};

const handleLoadMoreProduk = () => {
  if (loadingProduk.value || produkLast.value) return;

  fetchProdukOptions(produkPage.value + 1);
};

const handleClearProduk = () => {
  selectedProduk.value = [];
};

const handleSelectProduk = (selected: any) => {
  // Backend menolak lebih dari 100 idProduk. Pilihan ke-101 diabaikan, dan
  // pesan batasnya sudah tampil sejak yang ke-100 masuk — bukan baru saat
  // kliknya tidak berbuat apa-apa.
  if (isProdukLimitReached.value) return;

  addOption(selectedProduk, selected);
};

const handleRemoveProduk = (value: any) => {
  removeOption(selectedProduk, value);
};

const handleSelectStatusEkspor = (selected: any) => {
  if (!selected) return;
  // false ("Belum") nilai sah, jadi pengecekannya eksplisit ke string kosong
  request.statusEkspor = toFilterValue(selected.value);
  request.roStatusEkspor = selected.name;
};

/**
 * Jembatan v-model ke DateRangePicker. Keduanya hanya mengisi kolom di
 * `request`; filternya tetap baru berjalan setelah user menekan Terapkan
 * milik modal — jadi ada dua Terapkan bertingkat, dan yang di dalam panel
 * hanya menutup panel sambil menyetorkan tanggalnya.
 */
const periodePembayaran = computed<{ start: string; end: string } | null>({
  get: () =>
    request.tanggalAwalPaid && request.tanggalAkhirPaid
      ? { start: request.tanggalAwalPaid, end: request.tanggalAkhirPaid }
      : null,
  set: (value) => {
    request.tanggalAwalPaid = value?.start ?? '';
    request.tanggalAkhirPaid = value?.end ?? '';
  },
});

const periodePesanan = computed<{ start: string; end: string } | null>({
  get: () =>
    request.tanggalAwalOrder && request.tanggalAkhirOrder
      ? { start: request.tanggalAwalOrder, end: request.tanggalAkhirOrder }
      : null,
  set: (value) => {
    request.tanggalAwalOrder = value?.start ?? '';
    request.tanggalAkhirOrder = value?.end ?? '';
  },
});

/**
 * Tanggal boleh kosong sejak pintasan punya pilihan "Semua Periode", dan
 * moment('') menghasilkan 'Invalid date' — bukan string kosong. Tiap
 * kemungkinan dirangkai sendiri supaya tidak ada tanggal setengah yang
 * tampil sebagai tanda hubung menggantung.
 */
const orderPeriodLabel = computed(() => {
  const start = request.tanggalAwalOrder;
  const end = request.tanggalAkhirOrder;

  if (!start && !end) return 'Semua Periode';
  if (!start) return `Sampai ${formatDateTime(end)}`;
  if (!end) return `Mulai ${formatDateTime(start)}`;

  return `${formatDateTime(start)} - ${formatDateTime(end)}`;
});

/** Filter yang baru diterapkan selalu dilihat dari halaman pertama. */
const applyFilter = () => {
  request.page = 1;
  getData();
};

const resetFilter = () => {
  selectedProvinsi.value = [];
  selectedKota.value = [];
  selectedKecamatan.value = [];
  selectedStatus.value = [];
  selectedProduk.value = [];
  request.statusEkspor = null;
  request.roStatusEkspor = '';
  request.jenisPembayaran = null;
  request.roJenisPembayaran = '';
  applyFilter();
};

// setShow & setPage tidak dipakai lagi: footer bernomor halaman tidak
// dirender dalam mode gulir tanpa henti.
const { setSort, setFilter } = tableHelper(request, getData);
const setSelect = (ids: (number | string)[]) => {
  selectedIds.value = ids;
};

const navigateAbandonedCart = () => {
  router.push({ name: 'abandoned-cart' });
};

const updateBulk = async () => {
  try {
    loading.value = 'update-bulk';
    let payload: any = selectedIds.value.map((id: number | string) => {
      return {
        id: id,
        status: selectedAction.value!.value,
      };
    });

    const response = await pesananStore.onUpdateBulk(payload);
    if (response.success) {
      getData();
      closeModal();
    }
    loading.value = null;
  } catch (error) {
    loading.value = null;
    errorHelper(error);
  }
};

const updateRowStatus = async () => {
  try {
    loading.value = 'update-status';
    const response = await pesananStore.onUpdateBulk([
      {
        id: rowActionItem.value.id,
        status: rowActionStatus.value!.value,
      },
    ]);
    if (response.success) {
      getData();
      closeModal();
    }
    loading.value = null;
  } catch (error) {
    loading.value = null;
    errorHelper(error);
  }
};

const exportData = async () => {
  try {
    loading.value = 'export';
    const params = buildOrderFilterParams();
    delete params.page;
    delete params.limit;
    delete params.sortDirection;

    const response = await pesananStore.onExport(params);

    // Saat gagal, store sudah menampilkan pesan dari backend. Tanpa penjagaan
    // ini `new Blob([undefined])` tetap terunduh sebagai Pesanan.xlsx rusak.
    if (!response) {
      loading.value = null;
      return;
    }

    const url = window.URL.createObjectURL(new Blob([response]));
    const link = document.createElement('a');
    const filename =
      params.tanggalAwalOrder && params.tanggalAkhirOrder
        ? `Pesanan ${formatDate(params.tanggalAwalOrder)}-${formatDate(params.tanggalAkhirOrder)}.xlsx`
        : params.tanggalAwalOrder
          ? `Pesanan ${formatDate(params.tanggalAwalOrder)}.xlsx`
          : params.tanggalAkhirOrder
            ? `Pesanan ${formatDate(params.tanggalAkhirOrder)}.xlsx`
            : `Pesanan.xlsx`;
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    loading.value = null;
  } catch (error) {
    loading.value = null;
    errorHelper(error);
  }
};

onMounted(() => {
  // Lewat pintasan yang sama supaya rentang bawaan dan pilihan
  // 'Bulan Ini' di dropdown tidak pernah berbeda artinya — begitu
  // halaman dibuka, pintasan itu sudah tersorot.
  const defaultRange = resolveDateRangeShortcut('this-month')!;
  request.tanggalAwalOrder = defaultRange.start;
  request.tanggalAkhirOrder = defaultRange.end;

  getData();
  getProvince();
  pesananStore.onGetStatus();
});
</script>

<template>
  <Modal
    class="filter-modal"
    v-if="modal === 'filter'"
    :visible="modal === 'filter'"
    size="medium">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <filterOutline class="m-8-right secondary" />
        <span class="fw-bold">Filter Pesanan</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls" class="w-p-100">
        <div class="d-flex gap-16">
          <div class="flex-1">
            <MultipleSelectCustom
              label="Provinsi"
              :list="locationStore.provinces"
              field-id="provinsi"
              field-name="provinsi"
              placeholder="Pilih Provinsi"
              :selected="selectedProvinsi"
              :with-message="false"
              chips-below
              @select="handleSelectProvince($event)"
              @on-remove="handleRemoveProvince($event)" />
            <!-- Alasan kolom ini terkunci dipindah ke petunjuk saat kursor
                 melewatinya. Sebagai pesan tetap, ia memakan satu baris
                 permanen di panel yang sudah padat, padahal hanya berlaku
                 selama kolomnya belum bisa dipakai. -->
            <div
              class="filter-hint"
              :data-hint="
                canSelectKota
                  ? null
                  : 'Pilih tepat satu provinsi untuk memfilter kota.'
              ">
              <MultipleSelectCustom
                label="Kota/Kabupaten"
                :list="locationStore.cities"
                field-id="kota"
                field-name="kota"
                placeholder="Pilih Kota/Kabupaten"
                :selected="selectedKota"
                chips-below
                :disabled="!canSelectKota"
                :loading="loadingKota"
                :with-message="false"
                @select="handleSelectCity($event)"
                @on-remove="handleRemoveCity($event)" />
            </div>
            <div
              class="filter-hint"
              :data-hint="
                canSelectKecamatan
                  ? null
                  : 'Pilih tepat satu kota untuk memfilter kecamatan.'
              ">
              <MultipleSelectCustom
                label="Kecamatan"
                :list="locationStore.districts"
                field-id="kecamatan"
                field-name="kecamatan"
                placeholder="Pilih Kecamatan"
                :selected="selectedKecamatan"
                chips-below
                :disabled="!canSelectKecamatan"
                :loading="loadingKecamatan"
                :with-message="false"
                @select="handleSelectDistrict($event)"
                @on-remove="handleRemoveDistrict($event)" />
            </div>
          </div>
          <div class="flex-1">
            <MultipleSelectCustom
              label="Status"
              :list="pesananStore.availableStatus"
              field-id="status"
              field-name="status"
              placeholder="Pilih Status"
              :selected="selectedStatus"
              :with-message="false"
              chips-below
              @select="handleSelectStatus($event)"
              @on-remove="handleRemoveStatus($event)" />
            <SelectCustom
              label="Jenis Pembayaran"
              :list="listJenisPembayaran"
              field-id="jenis-pembayaran"
              field-name="jenis-pembayaran"
              placeholder="Pilih Jenis Pembayaran"
              :ro-value="request.roJenisPembayaran"
              :selected="request.jenisPembayaran ?? ''"
              :with-message="false"
              @select="handleSelectJenisPembayaran($event)" />
            <SelectCustom
              label="Status Ekspor"
              :list="listStatusEkspor"
              field-id="status-ekspor"
              field-name="status-ekspor"
              placeholder="Pilih Status Ekspor"
              :ro-value="request.roStatusEkspor"
              :selected="request.statusEkspor ?? ''"
              @select="handleSelectStatusEkspor($event)" />
          </div>
        </div>
        <p class="fw-bold m-8-y">Produk</p>
        <div
          class="m-8-top w-p-100 border-1-solid-neutral-6 neutral-100-bg p-16-x p-8-y">
          <ProdukFilterSelect
            label=""
            placeholder="Pilih Produk"
            :options="produkOptions"
            :selected="selectedProduk"
            :loading="loadingProduk"
            :has-more="!produkLast"
            :max-selected="MAX_PRODUK_FILTER"
            @search="handleSearchProduk($event)"
            @load-more="handleLoadMoreProduk"
            @select="handleSelectProduk($event)"
            @remove="handleRemoveProduk($event)"
            @clear="handleClearProduk" />
        </div>
        <p class="fw-bold m-8-y">Periode Pembayaran</p>
        <div
          class="m-8-top w-p-100 border-1-solid-neutral-6 neutral-100-bg p-16-x p-8-y">
          <DateRangePicker
            placeholder="Semua periode"
            calendar-mode="dateTime"
            with-shortcuts
            with-empty
            :columns="responsiveStore.isMobile ? 1 : 2"
            v-model="periodePembayaran" />
        </div>
        <p class="fw-bold m-8-y">Periode Pesanan</p>
        <div
          class="m-8-top w-p-100 border-1-solid-neutral-6 neutral-100-bg p-16-x p-8-y">
          <DateRangePicker
            placeholder="Semua periode"
            calendar-mode="dateTime"
            with-shortcuts
            with-empty
            :columns="responsiveStore.isMobile ? 1 : 2"
            v-model="periodePesanan" />
        </div>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div
        class="d-flex align-items-center justify-content-space-between gap-10"
        :class="cls">
        <ButtonCustom
          type="text"
          color="neutral"
          :disabled="loading === 'get-data'"
          @click="resetFilter">
          <span>Reset Filter</span>
        </ButtonCustom>
        <div class="d-flex gap-10">
          <ButtonCustom type="outline" color="danger" @click="modal = ''">
            <span>Batal</span>
          </ButtonCustom>
          <ButtonCustom
            color="primary"
            @click="applyFilter"
            :loading="loading === 'get-data'">
            <span>Terapkan</span>
          </ButtonCustom>
        </div>
      </div>
    </template>
  </Modal>
  <ModalEditPesanan
    v-if="modal === 'edit'"
    :visible="modal === 'edit'"
    :data="selectedItem"
    @close="closeModal"
    @refresh="getData" />
  <ModalDetailPesanan
    v-if="modal === 'detail'"
    :visible="modal === 'detail'"
    :data="selectedItem"
    @close="closeModal" />
  <Modal
    class="update-bulk-modal"
    v-if="modal === 'update-bulk'"
    :visible="modal === 'update-bulk'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <squareEditOutline class="m-8-right primary" />
        <span class="fw-bold">Ubah Status</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span>
          Apakah anda yakin ingin mengubah status pesanan dibawah ini menjadi
          <strong>{{ selectedAction?.name }}</strong
          >?
        </span>
        <ul style="list-style: none; margin: 0; padding: 0">
          <li v-for="id in selectedIds" :key="id">
            <strong>{{
              pesananStore.items.find((item) => item.id === id)?.namaCustomer +
              ' - ' +
              pesananStore.items.find((item) => item.id === id)?.namaProduk
            }}</strong>
          </li>
        </ul>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="closeModal"
          :disabled="loading === 'update-bulk'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="updateBulk()"
          :loading="loading === 'update-bulk'">
          <span>Ubah</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="update-status-modal"
    v-if="modal === 'update-status'"
    :visible="modal === 'update-status'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <squareEditOutline class="m-8-right primary" />
        <span class="fw-bold">Ubah Status</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span>
          Apakah anda yakin ingin mengubah status pesanan
          <strong>{{ rowActionItem?.orderCode }}</strong> menjadi
          <strong>{{ rowActionStatus?.name }}</strong
          >?
        </span>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="closeModal"
          :disabled="loading === 'update-status'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="updateRowStatus()"
          :loading="loading === 'update-status'">
          <span>Ubah</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <div
    class="order-table-add-ons d-flex align-items-center justify-content-space-between m-8-bottom p-8-bottom border-bottom-1-solid-neutral">
    <div class="order-date-info">
      <div class="label fz-em-08">Periode Pesanan</div>
      <div class="value fw-bold">{{ orderPeriodLabel }}</div>
    </div>
    <div class="add-on-action d-flex align-items-center gap-8">
      <SwitchButton
        label="Duplicate Order"
        :value="request.isDouble"
        :disabled="loading !== null"
        @input="(value: boolean) => setFilter('isDouble', value)" />
      <ButtonCustom
        type="outline"
        color="secondary"
        :disabled="loading !== null"
        @click="navigateAbandonedCart">
        <cartOff />
        <span v-if="!responsiveStore.isMobile">Abandoned Cart</span>
      </ButtonCustom>
      <ButtonCustom
        type="outline"
        color="neutral"
        :disabled="loading !== null"
        @click="openModal('filter')">
        <filterOutline />
        <span v-if="!responsiveStore.isMobile">Filter</span>
      </ButtonCustom>
      <ButtonCustom
        type="outline"
        color="primary"
        :disabled="loading !== null"
        :loading="loading === 'export'"
        @click="exportData">
        <trayArrowDown />
        <span v-if="!responsiveStore.isMobile">Ekspor Data</span>
      </ButtonCustom>
    </div>
  </div>
  <!--
    Teksnya "order baru masuk", bukan "order baru di list ini": penghitung
    mencakup seluruh order checkout di workspace, sedangkan daftar ini bisa
    sedang difilter. Setelah dimuat ulang, order barunya belum tentu muncul.

    Tidak ada tombol tutup. Satu-satunya jalan reset adalah memuat ulang,
    supaya angka di banner dan di badge sidebar tidak pernah berbeda.
  -->
  <div
    v-if="orderNotificationStore.hasNewOrders"
    class="d-flex align-items-center justify-content-space-between flex-wrap-wrap gap-10 p-12-x p-8-y m-16-bottom border-1-solid-neutral border-radius-8 neutral-100-bg">
    <span class="fz-px-14">
      <strong>{{ orderNotificationStore.badgeLabel }} order baru</strong>
      masuk.
    </span>
    <ButtonCustom
      color="primary"
      :loading="loading === 'get-data'"
      :disabled="loading !== null"
      @click="getData">
      <span>Muat ulang</span>
    </ButtonCustom>
  </div>
  <Table
    ref="tableRef"
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="pesananStore.items"
    :is-with-checkbox="true"
    :is-overflow-x="true"
    :is-centered="true"
    :pagination="request"
    :search="request.search"
    :is-with-search-category="true"
    :search-categorylist="searchCategoryList"
    :search-category="searchCategory"
    :is-infinite="true"
    :is-loading-more="isLoadMore"
    :is-load-more-error="loadMoreError"
    @set-sort="setSort"
    @search="(value: string) => setFilter('search', value)"
    @load-more="loadMore"
    @set-select="setSelect"
    @set-select-all="setSelect"
    @set-search-category="(value: any) => setFilter('searchBy', value)">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <!-- Lebar dipasang di akar komponen, bukan lewat custom-class:
               custom-class hanya mengenai elemen input, sementara .field tetap
               selebar induknya — dan panah suffix yang berpaut ke kanan .field
               jadi melayang di luar kotak inputnya. -->
          <SelectCustom
            :class="responsiveStore.isMobile ? 'w-100' : 'w-150'"
            :list="pesananStore.actionStatus"
            :selected="selectedAction?.value"
            :ro-value="selectedAction?.name"
            :with-message="false"
            :loading="loading === 'get-data'"
            placeholder="Tindakan"
            @select="onSelectAction($event)" />
          <ButtonCustom
            color="primary"
            :disabled="
              selectedIds.length === 0 || loading !== null || !selectedAction
            "
            @click="openModal('update-bulk')"
            >Terapkan
          </ButtonCustom>
          <!-- Jumlahnya perlu terlihat karena dengan gulir tanpa henti
               pilihan bisa membentang jauh di luar layar. -->
          <ChipCustom
            v-if="selectedIds.length > 0"
            type="primary"
            :text="`${selectedIds.length} Selected`" />
        </div>
      </div>
    </template>
    <template #image="props">
      <img
        :src="props.row.image"
        :alt="'produk-' + props.row.name"
        width="50"
        height="50"
        class="object-cover" />
    </template>
    <template #orderCode="props">
      <span
        class="order-code-link primary fw-bold cursor-pointer"
        @click="openModal('detail', props.row)">
        {{ props.row.orderCode || '-' }}
      </span>
    </template>
    <template #namaCustomer="props">
      <div class="d-flex flex-direction-column align-items-center">
        <span>{{ props.row.namaCustomer || '-' }}</span>
        <span class="fz-em-08 neutral-900">{{
          props.row.nomorWhatsapp || '-'
        }}</span>
      </div>
    </template>
    <template #price="props">
      {{ setMoneyDelimiter(props.row.price) }}
    </template>
    <template #order="props">
      {{ setDelimiter(props.row.order) }}
    </template>
    <template #paid="props">
      {{ props.row.paid }}
    </template>
    <template #paidAt="props">
      {{ formatDateCell(props.row.paidAt) }}
    </template>
    <template #tanggalOrder="props">
      {{ formatDateCell(props.row.tanggalOrder) }}
    </template>
    <template #status="props">
      <div class="d-flex align-items-center justify-content-center">
        <ChipCustom
          :type="getStatusType(props.row.status)"
          :text="props.row.status || '-'" />
      </div>
    </template>
    <template #statusEkspor="props">
      <div class="d-flex align-items-center justify-content-center">
        <ChipCustom
          :type="getStatusEksporType(props.row.statusEkspor)"
          :text="getStatusEksporLabel(props.row.statusEkspor || false)" />
      </div>
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <eye
          class="cursor-pointer secondary"
          @click="openModal('detail', props.row)" />
        <squareEditOutline
          class="cursor-pointer primary"
          @click="openModal('edit', props.row)" />
        <menuDown
          class="cursor-pointer neutral-900"
          title="Ubah Status"
          @click="toggleStatusDropdown(props.row, $event)" />
      </div>
    </template>
  </Table>

  <template v-if="statusDropdown">
    <div
      class="row-status-backdrop position-fixed"
      @click="statusDropdown = null" />
    <div
      class="row-status-dropdown position-fixed white-bg border-1-solid-neutral border-radius-4"
      :style="{
        top: statusDropdown.top + 'px',
        left: statusDropdown.left + 'px',
      }">
      <div
        class="p-8-x p-5-y fz-em-07 neutral-900 border-bottom-1-solid-neutral">
        Ubah Status
      </div>
      <div
        v-for="status in pesananStore.actionStatus"
        :key="status.value"
        class="row-status-item p-8-x p-5-y fz-px-12 cursor-pointer"
        @click="openRowStatusModal(statusDropdown.row, status)">
        {{ status.name }}
      </div>
      <div
        v-if="pesananStore.actionStatus.length === 0"
        class="p-8-x p-5-y fz-px-12 neutral-900">
        Status tidak tersedia
      </div>
    </div>
  </template>
</template>

<style scoped>
/*
 * Petunjuk kenapa kolom masih terkunci. Dibuat lewat ::after pada
 * pembungkus, bukan pada kolomnya sendiri: kolom yang disabled tidak
 * menerima event tetikus, jadi :hover harus dipasang di elemen di luarnya.
 *
 * Atributnya dilepas (null) begitu kolomnya bisa dipakai, sehingga
 * petunjuknya ikut hilang tanpa aturan tambahan.
 */
.filter-hint {
  position: relative;
}

.filter-hint[data-hint]::after {
  content: attr(data-hint);
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(100% + 4px);
  z-index: 6;
  padding: 0.4rem 0.6rem;
  border-radius: 4px;
  background-color: rgba(0, 0, 0, 0.85);
  color: #fff;
  font-size: 0.7rem;
  line-height: 1rem;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.15s ease-in-out;
  pointer-events: none;
}

.filter-hint[data-hint]:hover::after {
  opacity: 1;
  visibility: visible;
}

.order-code-link:hover {
  text-decoration: underline;
}

.row-status-backdrop {
  inset: 0;
  z-index: 30;
}

.row-status-dropdown {
  z-index: 31;
  min-width: 160px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.row-status-item:hover {
  background-color: #e1f1fa;
}
</style>
