<script setup lang="ts">
import cartOff from 'icons/CartOff.vue';
import eye from 'icons/Eye.vue';
import filterOutline from 'icons/FilterOutline.vue';
import menuDown from 'icons/MenuDown.vue';
import squareEditOutline from 'icons/SquareEditOutline.vue';
import trayArrowDown from 'icons/TrayArrowDown.vue';
import moment from 'moment';
import ChipCustom from '~/components/common/ChipCustom.vue';
import { setDelimiter, setMoneyDelimiter } from '~/functions/delimiter';
import { formatDateTime } from '~/functions/moment';
import ModalDetailPesanan from './ModalDetailPesanan.vue';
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
const authStore = useAuthStore();
const locationStore = useLocationStore();
const pesananStore = usePesananStore();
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
  show: 10,
  sortBy: 'name',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
  searchBy: 'orderCode',
  idProvinsi: null,
  provinsi: '',
  idKota: null,
  kota: '',
  idKecamatan: null,
  kecamatan: '',
  status: '',
  roStatus: '',
  jenisPembayaran: '',
  roJenisPembayaran: '',
  statusEkspor: null,
  roStatusEkspor: '',
  tanggalAwalPaid: '',
  tanggalAkhirPaid: '',
  tanggalAwalOrder: '',
  tanggalAkhirOrder: '',
  isDouble: false,
  workspaceId: authStore.user.activeWorkspace.id,
});
const selectedIds = ref<(number | string)[]>([]);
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
const listJenisPembayaran = ref([
  {
    name: 'Bank Transfer',
    value: 'Bank Transfer',
  },
  {
    name: 'COD',
    value: 'COD',
  },
]);
const listStatusEkspor = ref([
  {
    name: 'Belum',
    value: false,
  },
  {
    name: 'Sudah',
    value: true,
  },
]);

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

const getData = async () => {
  loading.value = 'get-data';
  let params: any = { ...request };
  params.limit = params.show;
  delete params.show;
  delete params.totalPage;
  delete params.provinsi;
  delete params.kota;
  delete params.kecamatan;
  delete params.roStatus;
  delete params.roJenisPembayaran;
  delete params.roStatusEkspor;
  if (!params.isDouble) delete params.isDouble;

  const response = await pesananStore.onIndex(params);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }

  selectedAction.value = null;
  closeModal();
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

const handleSelectProvince = async (selected: any) => {
  if (!selected) return;

  if (request.idProvinsi !== selected.value) {
    request.idKota = null;
    request.kota = '';
    request.idKecamatan = null;
    request.kecamatan = '';
  }

  request.idProvinsi = selected.value;
  request.provinsi = selected.name;

  await getCity(selected.value);
};

const handleSelectCity = async (selected: any) => {
  if (!selected) return;

  if (request.idKota !== selected.value) {
    request.idKecamatan = null;
    request.kecamatan = '';
  }

  request.idKota = selected.value;
  request.kota = selected.name;

  await getDistrict(selected.value);
};

const handleSelectDistrict = (selected: any) => {
  request.idKecamatan = selected.value;
  request.kecamatan = selected.name;
};

const handleSelectStatus = (selected: any) => {
  request.status = selected.value;
  request.roStatus = selected.name;
};

const handleSelectJenisPembayaran = (selected: any) => {
  request.jenisPembayaran = selected.value;
  request.roJenisPembayaran = selected.name;
};

const handleSelectStatusEkspor = (selected: any) => {
  request.statusEkspor = selected.value;
  request.roStatusEkspor = selected.name;
};

const { setShow, setPage, setSort, setFilter } = tableHelper(request, getData);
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
    let params: any = { ...request };
    delete params.page;
    delete params.show;
    delete params.sort;
    delete params.sortDirection;
    delete params.totalPage;
    delete params.provinsi;
    delete params.kota;
    delete params.kecamatan;
    delete params.roStatus;
    delete params.roJenisPembayaran;
    delete params.roStatusEkspor;
    if (!params.isDouble) delete params.isDouble;

    const response = await pesananStore.onExport(params);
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
  request.tanggalAwalOrder = formatDateTimeSystem(
    moment().subtract(7, 'days').hours(0).minutes(0).seconds(0).milliseconds(0)
  );
  request.tanggalAkhirOrder = formatDateTimeSystem(
    moment().hours(23).minutes(59).seconds(59).milliseconds(999)
  );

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
            <SelectCustom
              label="Provinsi"
              :list="locationStore.provinces"
              field-id="provinsi"
              field-name="provinsi"
              placeholder="Pilih Provinsi"
              :ro-value="request.provinsi"
              :selected="request.idProvinsi"
              @select="handleSelectProvince($event)" />
            <SelectCustom
              label="Kota/Kabupaten"
              :list="locationStore.cities"
              field-id="kota"
              field-name="kota"
              placeholder="Pilih Kota/Kabupaten"
              :ro-value="request.kota"
              :selected="request.idKota"
              :disabled="!request.idProvinsi"
              @select="handleSelectCity($event)" />
            <SelectCustom
              label="Kecamatan"
              :list="locationStore.districts"
              field-id="kecamatan"
              field-name="kecamatan"
              placeholder="Pilih Kecamatan"
              :ro-value="request.kecamatan"
              :selected="request.idKecamatan"
              :disabled="!request.idKota"
              @select="handleSelectDistrict($event)" />
          </div>
          <div class="flex-1">
            <SelectCustom
              label="Status"
              :list="pesananStore.availableStatus"
              field-id="status"
              field-name="status"
              placeholder="Pilih Status"
              :ro-value="request.roStatus"
              :selected="request.status"
              @select="handleSelectStatus($event)" />
            <SelectCustom
              label="Jenis Pembayaran"
              :list="listJenisPembayaran"
              field-id="jenis-pembayaran"
              field-name="jenis-pembayaran"
              placeholder="Pilih Jenis Pembayaran"
              :ro-value="request.roJenisPembayaran"
              :selected="request.jenisPembayaran"
              @select="handleSelectJenisPembayaran($event)" />
            <SelectCustom
              label="Status Ekspor"
              :list="listStatusEkspor"
              field-id="status-ekspor"
              field-name="status-ekspor"
              placeholder="Pilih Status Ekspor"
              :ro-value="request.roStatusEkspor"
              :selected="request.statusEkspor"
              @select="handleSelectStatusEkspor($event)" />
          </div>
        </div>
        <p class="fw-bold m-8-y">Periode Pembayaran</p>
        <div
          class="m-8-top w-p-100 border-1-solid-neutral-6 neutral-100-bg p-16-x p-8-y d-flex gap-16">
          <div class="flex-1">
            <DatePicker
              label="Tanggal Awal"
              v-model="request.tanggalAwalPaid"
              field-id="tanggal-awal-pembayaran"
              field-name="tanggal-awal-pembayaran"
              :min-date="null"
              :max-date="request.tanggalAkhirPaid ?? null"
              calendar-mode="dateTime" />
          </div>
          <div class="flex-1">
            <DatePicker
              label="Tanggal Akhir"
              field-id="tanggal-akhir-pembayaran"
              field-name="tanggal-akhir-pembayaran"
              v-model="request.tanggalAkhirPaid"
              :min-date="request.tanggalAwalPaid ?? null"
              calendar-mode="dateTime" />
          </div>
        </div>
        <p class="fw-bold m-8-y">Periode Pesanan</p>
        <div
          class="m-8-top w-p-100 border-1-solid-neutral-6 neutral-100-bg p-16-x p-8-y d-flex gap-16">
          <div class="flex-1">
            <DatePicker
              label="Tanggal Awal"
              v-model="request.tanggalAwalOrder"
              field-id="tanggal-awal-order"
              field-name="tanggal-awal-order"
              :min-date="null"
              :max-date="request.tanggalAkhirOrder"
              calendar-mode="dateTime" />
          </div>
          <div class="flex-1">
            <DatePicker
              label="Tanggal Akhir"
              field-id="tanggal-akhir-order"
              field-name="tanggal-akhir-order"
              v-model="request.tanggalAkhirOrder"
              :min-date="request.tanggalAwalOrder"
              calendar-mode="dateTime" />
          </div>
        </div>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-end gap-10" :class="cls">
        <ButtonCustom type="outline" color="danger" @click="modal = ''">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="getData"
          :loading="loading === 'get-data'">
          <span>Terapkan</span>
        </ButtonCustom>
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
          <strong>{{ rowActionStatus?.name }}</strong>?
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
      <div class="value fw-bold">
        {{ formatDateTime(request.tanggalAwalOrder) }} -
        {{ formatDateTime(request.tanggalAkhirOrder) }}
      </div>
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
  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="pesananStore.items"
    :is-with-checkbox="true"
    :is-overflow-x="true"
    :pagination="request"
    :search="request.search"
    :is-with-search-category="true"
    :search-categorylist="searchCategoryList"
    :search-category="searchCategory"
    @set-sort="setSort"
    @search="(value: string) => setFilter('search', value)"
    @set-page="setPage"
    @set-show="setShow"
    @set-select="setSelect"
    @set-select-all="setSelect"
    @set-search-category="(value: any) => setFilter('searchBy', value)">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <SelectCustom
            :custom-class="responsiveStore.isMobile ? 'w-100' : 'w-150'"
            :list="pesananStore.availableStatus"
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
      <div class="d-flex flex-direction-column">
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
        v-for="status in pesananStore.availableStatus"
        :key="status.value"
        class="row-status-item p-8-x p-5-y fz-px-12 cursor-pointer"
        @click="openRowStatusModal(statusDropdown.row, status)">
        {{ status.name }}
      </div>
      <div
        v-if="pesananStore.availableStatus.length === 0"
        class="p-8-x p-5-y fz-px-12 neutral-900">
        Status tidak tersedia
      </div>
    </div>
  </template>
</template>

<style scoped>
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
