<script setup lang="ts">
import contentCopy from 'icons/ContentCopy.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import openInNew from 'icons/OpenInNew.vue';
import plus from 'icons/Plus.vue';
import squareEditOutline from 'icons/SquareEditOutline.vue';
import { setDelimiter, setMoneyDelimiter } from '~/functions/delimiter';

const responsiveStore = useResponsiveStore();
const router = useRouter();
const produkStore = useProdukStore();
const authStore = useAuthStore();
const domainStore = useDomainStore();
const workspaceStore = useWorkspaceStore();
const isAbleToDelete = computed(() => {
  return authStore.user.role === 'OWNER' || authStore.user.role === 'ADMIN';
});
const workspaceId = ref(authStore.user.activeWorkspace.id);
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
  },
  {
    label: 'Rasio Bayar',
    fieldName: 'rasioDibayar',
    isSortable: false,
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
  show: 10,
  sortBy: 'name',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
  workspaceId: workspaceId.value,
});
const selectedIds = ref<(number | string)[]>([]);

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

const getData = async () => {
  loading.value = 'get-data';
  let params: any = { ...request };
  params.limit = params.show;
  delete params.show;
  delete params.totalPage;
  const response = await produkStore.onIndex(params);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }

  loading.value = null;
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

const redirectToEdit = (item: any) => {
  router.push({
    name: 'ubah-produk',
    params: { id: item.id },
  });
};

const { setShow, setPage, setSort, setFilter } = tableHelper(request, getData);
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
  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="produkStore.items"
    :is-with-checkbox="true"
    :is-overflow-x="true"
    :pagination="request"
    :search="request.search"
    @set-sort="setSort"
    @search="(value: string) => setFilter('search', value)"
    @set-page="setPage"
    @set-show="setShow"
    @set-select="setSelect"
    @set-select-all="setSelect">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <ButtonCustom
            color="primary"
            :disabled="loading !== null"
            @click="router.push({ name: 'tambah-produk' })">
            <plus />
            <span v-if="!responsiveStore.isMobile">Tambah Produk</span>
          </ButtonCustom>
          <ButtonCustom
            v-if="isAbleToDelete"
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
      <div class="w-150 d-flex justify-content-center align-items-center">
        <img
          :src="props.row.gambarProduk"
          :alt="'produk-' + props.row.namaProduk"
          width="75"
          height="75"
          class="object-contain" />
      </div>
    </template>
    <template #namaProduk="props">
      <div class="d-flex flex-direction-column gap-4">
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
        <squareEditOutline
          class="cursor-pointer primary"
          @click="redirectToEdit(props.row)" />
        <contentCopy
          class="cursor-pointer success"
          @click="openModal('duplicate', props.row)" />
        <deleteOutline
          v-if="isAbleToDelete"
          class="cursor-pointer danger"
          @click="openModal('delete', props.row)" />
      </div>
    </template>
  </Table>
</template>

<style scoped>
.view-page-link:hover span {
  text-decoration: underline;
}
</style>
