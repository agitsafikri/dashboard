<script setup lang="ts">
import deleteOutline from 'icons/DeleteOutline.vue';
import squareEditOutline from 'icons/SquareEditOutline.vue';

const responsiveStore = useResponsiveStore();
const authStore = useAuthStore();
const pesananStore = usePesananStore();
const isAbleToDelete = computed(() => {
  return authStore.user.role === 'OWNER' || authStore.user.role === 'ADMIN';
});
const columns = [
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
    label: 'Alamat',
    fieldName: 'alamat',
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
  workspaceId: authStore.user.activeWorkspace.id,
});
const selectedIds = ref<(number | string)[]>([]);

const closeModal = () => {
  modal.value = null;
  loading.value = null;
  selectedItem.value = null;
};

const selectedItem = ref<any>(null);
const openModal = (type: string, data?: any) => {
  modal.value = type;
  selectedItem.value = data;
  selectedIds.value = [data.id];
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

  const response = await pesananStore.onIndexAbandoned(params);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }

  closeModal();
};

const deleteData = async () => {
  loading.value = 'delete-data';

  let payload: any = selectedIds.value.map((id: any) => {
    return {
      id: id,
    };
  });
  const response = await pesananStore.onDeleteAbandoned(payload);
  if (response.success) {
    selectedIds.value = [];
    getData();
    closeModal();
  }

  loading.value = null;
};

const { setShow, setPage, setSort, setFilter } = tableHelper(request, getData);
const setSelect = (ids: (number | string)[]) => {
  selectedIds.value = ids;
};

onMounted(() => {
  getData();
});
</script>

<template>
  <ModalEditAbandonedCart
    v-if="modal === 'edit'"
    :visible="modal === 'edit'"
    :data="selectedItem"
    @close="closeModal"
    @refresh="deleteData" />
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
        <span> Apakah anda yakin ingin menghapus pesanan dibawah ini? </span>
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
        <ButtonCustom type="outline" color="primary" @click="closeModal">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="danger" @click="deleteData()">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="pesananStore.items"
    :is-with-checkbox="true"
    :is-overflow-x="true"
    :is-centered="true"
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
            v-if="isAbleToDelete"
            type="outline"
            color="danger"
            :disabled="selectedIds.length === 0 || loading !== null"
            @click="openModal('delete-bulk')">
            <deleteOutline />
            <span v-if="!responsiveStore.isMobile">Hapus</span>
          </ButtonCustom>
        </div>
      </div>
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <squareEditOutline
          class="cursor-pointer primary"
          @click="openModal('edit', props.row)" />
      </div>
    </template>
  </Table>
</template>
