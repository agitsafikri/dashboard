<script setup lang="ts">
import contentCopy from 'icons/ContentCopy.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import eye from 'icons/Eye.vue';
import openInNew from 'icons/OpenInNew.vue';
import plus from 'icons/Plus.vue';
import squareEditOutline from 'icons/SquareEditOutline.vue';
import { setDelimiter, setMoneyDelimiter } from '~/functions/delimiter';
import { formatDate, formatDateTime } from '~/functions/moment';
import { removeEmptyParams, scrollListToTop } from '~/functions/tableHelper';

const responsiveStore = useResponsiveStore();
const router = useRouter();
const produkStore = useProdukStore();
const authStore = useAuthStore();
const domainStore = useDomainStore();
const workspaceStore = useWorkspaceStore();
// Customer service hanya boleh melihat produk: tambah, ubah, duplikat, dan
// hapus disembunyikan untuknya. Rute tambah-produk juga ditutup lewat
// rolePermission, dan penegakan sebenarnya tetap tugas backend.
const isAbleToManage = computed(() => {
  return authStore.user.role === 'OWNER' || authStore.user.role === 'ADMIN';
});
const workspaceId = ref(authStore.user.activeWorkspace.id);

/**
 * Aturan yang paling sering disangka bug: patokannya tanggal order masuk,
 * bukan tanggal bayar. Order yang masuk di akhir periode lalu dibayar
 * setelah periode lewat tetap dihitung — angka periode berjalan karena itu
 * masih bisa bertambah setelah periodenya habis.
 */
const PAID_COLUMN_HINT =
  'Order yang masuk dalam periode dan sudah dibayar, kapan pun pembayarannya.';

const columns = [
  {
    label: '',
    fieldName: 'image',
    isSortable: false,
    class: 'w-100',
  },
  {
    label: 'Produk',
    fieldName: 'namaProduk',
    isSortable: false,
    class: 'primary fw-bold',
  },
  {
    label: 'Harga',
    fieldName: 'harga',
    isSortable: false,
  },
  {
    label: 'Order',
    fieldName: 'totalOrder',
    isSortable: false,
  },
  {
    label: 'Sudah Dibayar',
    fieldName: 'totalDibayar',
    isSortable: false,
    hint: PAID_COLUMN_HINT,
  },
  {
    label: 'Rasio Bayar',
    fieldName: 'rasioDibayar',
    isSortable: false,
    hint: PAID_COLUMN_HINT,
  },
  {
    label: 'Jumah Terjual',
    fieldName: 'totalTerjual',
    isSortable: false,
  },
  {
    label: 'Aksi',
    fieldName: 'action',
    isSortable: false,
  },
];
const modal: Ref<string | null> = ref(null);
const loading: Ref<string | null> = ref(null);
const selectedDomain = ref({
  name: '',
  value: '',
});
const request = reactive({
  page: 1,
  // Satu batch gulir. Lebih besar dari 10 karena tidak ada lagi tombol
  // halaman: layar lebar perlu beberapa kali muat hanya untuk terisi.
  show: 25,
  sortBy: 'name',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
  workspaceId: workspaceId.value,
  // Kosong = semua periode. Keduanya sengaja tidak diisi saat halaman
  // dibuka supaya tampilannya persis seperti sebelum filter ini ada.
  tanggalAwalOrder: '',
  tanggalAkhirOrder: '',
});
const selectedIds = ref<(number | string)[]>([]);
const isLoadMore = ref(false);
const loadMoreError = ref(false);

const getSelectedDomain = async () => {
  await workspaceStore.onGetWorkspaceDomain(workspaceId.value);
  selectedDomain.value = {
    name: workspaceStore.workspaceDomain.domain,
    value: workspaceStore.workspaceDomain.id,
  };
};
const getDomainbyWorkspaceId = async () => {
  await domainStore.onGetAvailableDomain({
    workspaceId: workspaceId.value,
  });
};
const onSelectDomain = async (data: any) => {
  const response = await workspaceStore.onSetWorkspaceDomain({
    idWorkspace: workspaceId.value,
    idDomain: data.value,
  });
  if (response.success) {
    getSelectedDomain();
    getData();
  }
};

const closeModal = () => {
  modal.value = null;
  loading.value = null;
};

const openModal = (type: string, item = initProduk()) => {
  modal.value = type;
  if (type === 'delete' || type === 'duplicate') {
    produkStore.item = { ...item };
  }
};

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};

const buildParams = (page = request.page) => {
  const params: any = { ...request, page };
  params.limit = params.show;
  delete params.show;
  delete params.totalPage;

  // Tanpa ini, periode yang sedang kosong tetap terkirim sebagai
  // `?tanggalAwalOrder=` dan backend membalas 400.
  return removeEmptyParams(params);
};

/**
 * Jembatan dua arah ke DateRangePicker. Sumber kebenarannya tetap kedua
 * field di `request` supaya `buildParams` tidak perlu tahu soal periode.
 *
 * Jamnya tidak lagi dirakit di sini: pickernya bermode `dateTime` dan
 * sudah memberi `YYYY-MM-DD HH:mm:ss` lengkap — 00:00:00 dan 23:59:59
 * sebagai nilai awal, atau jam lain kalau user mengubahnya sendiri.
 * Merakit ulang di sini justru akan menimpa pilihan user itu.
 */
const periode = computed<{ start: string; end: string } | null>({
  get: () =>
    request.tanggalAwalOrder && request.tanggalAkhirOrder
      ? {
          start: request.tanggalAwalOrder,
          end: request.tanggalAkhirOrder,
        }
      : null,
  set: (value) => {
    request.tanggalAwalOrder = value?.start ?? '';
    request.tanggalAkhirOrder = value?.end ?? '';
    // Periode baru selalu dibaca dari halaman pertama.
    getData();
  },
});

/**
 * Filter ini hanya mengubah angka statistik, bukan isi daftarnya. Tanpa
 * keterangan ini produk tanpa order pada periode terpilih tampil `0` dan
 * mudah disangka data yang hilang.
 */
const periodeLabel = computed(() => {
  const start = request.tanggalAwalOrder;
  const end = request.tanggalAkhirOrder;
  if (!start || !end) return 'Statistik sepanjang waktu';

  // Jam hanya ditulis kalau bukan satu hari penuh. Menuliskannya selalu
  // membuat keterangan ini dua kali lebih panjang demi "00:00:00 -
  // 23:59:59" yang tidak menambah apa pun.
  const isFullDays =
    start.endsWith(' 00:00:00') && end.endsWith(' 23:59:59');
  const format = isFullDays ? formatDate : formatDateTime;

  return `Statistik order masuk ${format(start)} - ${format(end)}`;
});

/**
 * Jalur "baca ulang dari awal": pencarian, sort, ganti domain, dan setiap
 * mutasi. Daftar yang sudah digulir panjang sengaja dibuang dan posisi
 * gulir dikembalikan ke puncak — menyambung diam-diam di tengah daftar
 * membuat baris hasil perubahan muncul di tempat yang tidak dilihat user.
 */
const getData = async () => {
  request.page = 1;
  loading.value = 'get-data';
  loadMoreError.value = false;

  const response = await produkStore.onIndex(buildParams(1));
  if (response?.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }

  loading.value = null;
  scrollListToTop();
};

/** Halaman lanjutan: menyambung, tidak pernah mengosongkan daftar. */
const loadMore = async () => {
  if (isLoadMore.value || loading.value === 'get-data') return;
  if (request.page >= request.totalPage) return;

  isLoadMore.value = true;
  loadMoreError.value = false;
  const response = await produkStore.onIndex(
    buildParams(request.page + 1),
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

const duplicateData = async () => {
  loading.value = 'submit-data';
  const params: any = { ...produkStore.item };
  const response = await produkStore.onCopyData({
    idProduk: params.id,
  });
  if (response.success) getData();

  closeModal();
};

const deleteData = async (isBulk: boolean) => {
  loading.value = 'submit-data';
  const payload: any = { ...produkStore.item };
  const response = await produkStore.onDelete(
    isBulk ? selectedIds.value : [payload.id]
  );
  if (response.success) getData();

  closeModal();
};

const getViewPageUrl = (item: any) => {
  const slug = (item?.urlCheckout || '').trim();
  if (!slug) return '';
  if (/^https?:\/\//i.test(slug)) return slug;

  const domain = (selectedDomain.value.name || '').trim().replace(/\/+$/, '');
  if (!domain) return '';

  const base = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`;
  return `${base}/${slug.replace(/^\/+/, '')}`;
};

const openViewPage = (item: any) => {
  const url = getViewPageUrl(item);
  if (!url) return;
  window.open(url, '_blank', 'noopener,noreferrer');
};

// Satu rute untuk dua peran: OWNER/ADMIN mengubah, CS hanya melihat karena
// FormProduk mengunci seluruh input lewat isReadonly.
const openProduk = (item: any) => {
  router.push({
    name: 'ubah-produk',
    params: { id: item.id },
  });
};

// setShow & setPage tidak dipakai lagi: footer bernomor halaman tidak
// dirender dalam mode gulir tanpa henti.
const { setSort, setFilter } = tableHelper(request, getData);
const setSelect = (ids: (number | string)[]) => {
  selectedIds.value = ids;
};

onMounted(() => {
  getData();
  getDomainbyWorkspaceId();
  getSelectedDomain();
});
</script>

<template>
  <Modal
    class="duplicate-modal"
    v-if="modal === 'duplicate'"
    :visible="modal === 'duplicate'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <contentCopy class="m-8-right success" />
        <span class="fw-bold">Duplikat Produk</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >Apakah anda yakin ingin menduplikasi
          <strong>{{ produkStore.item.namaProduk }}</strong
          >?</span
        >
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom type="outline" color="danger" @click="closeModal">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="primary" @click="duplicateData">
          <span>Ya</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="delete-modal"
    v-if="modal === 'delete'"
    :visible="modal === 'delete'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <deleteOutline class="m-8-right danger" />
        <span class="fw-bold">Hapus Produk</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >Apakah anda yakin ingin menghapus
          <strong>{{ produkStore.item.namaProduk }}</strong
          >?</span
        >
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom type="outline" color="primary" @click="closeModal">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="danger" @click="deleteData(false)">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="delete-modal"
    v-if="modal === 'delete-bulk'"
    :visible="modal === 'delete-bulk'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <deleteOutline class="m-8-right danger" />
        <span class="fw-bold">Hapus Produk</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span>
          Apakah anda yakin ingin menghapus produk-produk dibawah ini?
        </span>
        <ul style="list-style: none; margin: 0; padding: 0">
          <li v-for="id in selectedIds" :key="id">
            <strong>{{
              produkStore.items.find((item) => item.id === id)?.namaProduk
            }}</strong>
          </li>
        </ul>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom type="outline" color="primary" @click="closeModal">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="danger" @click="deleteData(true)">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <!--
    Baris sendiri, bukan disisipkan ke toolbar: .right-action sudah diisi
    dropdown domain selebar 200px dan di sebelahnya ada kotak pencarian.
    Di sini pickernya juga bisa duduk berdampingan dengan keterangan
    periode, yang justru bagian terpenting dari filter ini.
  -->
  <div
    class="d-flex align-items-flex-end flex-wrap-wrap gap-16 m-16-bottom">
    <!-- Lebar dikunci: .input-group bawaan lebarnya 100%, dan tanpa batas ini
         pickernya memakan seluruh baris. 400px untuk menampung bentuk
         terpanjangnya, yang ikut memuat jam. -->
    <div class="w-400 w-max-p-100">
      <DateRangePicker
        label="Tanggal Pesanan"
        placeholder="Semua periode"
        calendar-mode="dateTime"
        with-shortcuts
        with-empty
        :columns="responsiveStore.isMobile ? 1 : 2"
        :disabled="loading === 'get-data'"
        v-model="periode" />
    </div>
    <p class="fz-px-12 neutral-900 m-0 p-8-bottom">{{ periodeLabel }}</p>
  </div>
  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="produkStore.items"
    :is-with-checkbox="true"
    :is-overflow-x="true"
    :is-centered="true"
    :pagination="request"
    :search="request.search"
    :is-infinite="true"
    :is-loading-more="isLoadMore"
    :is-load-more-error="loadMoreError"
    @set-sort="setSort"
    @search="(value: string) => setFilter('search', value)"
    @load-more="loadMore"
    @set-select="setSelect"
    @set-select-all="setSelect">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <ButtonCustom
            v-if="isAbleToManage"
            color="primary"
            :disabled="loading !== null"
            @click="router.push({ name: 'tambah-produk' })">
            <plus />
            <span v-if="!responsiveStore.isMobile">Tambah Produk</span>
          </ButtonCustom>
          <ButtonCustom
            v-if="isAbleToManage"
            type="outline"
            color="danger"
            :disabled="selectedIds.length === 0 || loading !== null"
            @click="openModal('delete-bulk')">
            <deleteOutline />
            <span v-if="!responsiveStore.isMobile">Hapus</span>
          </ButtonCustom>
        </div>
        <div
          class="right-action"
          :class="responsiveStore.isMobile ? 'w-100' : 'w-200'">
          <SelectCustom
            :list="domainStore.availableDomains"
            :is-combobox="false"
            :selected="selectedDomain.value"
            :ro-value="selectedDomain.name"
            :with-message="false"
            :loading="loading === 'get-data'"
            @select="onSelectDomain($event)" />
        </div>
      </div>
    </template>
    <template #image="props">
      <div
        class="w-150 m-auto-x d-flex justify-content-center align-items-center">
        <img
          :src="props.row.gambarProduk"
          :alt="'produk-' + props.row.namaProduk"
          width="75"
          height="75"
          class="object-contain" />
      </div>
    </template>
    <template #namaProduk="props">
      <div class="d-flex flex-direction-column align-items-center gap-4">
        <span>{{ props.row.namaProduk || '-' }}</span>
        <span
          v-if="getViewPageUrl(props.row)"
          class="view-page-link d-flex align-items-center gap-4 w-fit fw-normal secondary cursor-pointer"
          @click="openViewPage(props.row)">
          <openInNew :size="14" />
          <span>View Page</span>
        </span>
      </div>
    </template>
    <template #harga="props">
      {{ setMoneyDelimiter(props.row.harga) }}
    </template>
    <template #totalOrder="props">
      {{ setDelimiter(props.row.totalOrder) }}
    </template>
    <template #totalDibayar="props">
      {{ setDelimiter(props.row.totalDibayar) }}
    </template>
    <template #totalTerjual="props">
      {{ setDelimiter(props.row.totalTerjual) }}
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <eye
          v-if="!isAbleToManage"
          class="cursor-pointer secondary"
          title="Lihat Detail"
          @click="openProduk(props.row)" />
        <template v-if="isAbleToManage">
          <squareEditOutline
            class="cursor-pointer primary"
            @click="openProduk(props.row)" />
          <contentCopy
            class="cursor-pointer success"
            @click="openModal('duplicate', props.row)" />
          <deleteOutline
            class="cursor-pointer danger"
            @click="openModal('delete', props.row)" />
        </template>
      </div>
    </template>
  </Table>
</template>

<style scoped>
.view-page-link:hover span {
  text-decoration: underline;
}
</style>
