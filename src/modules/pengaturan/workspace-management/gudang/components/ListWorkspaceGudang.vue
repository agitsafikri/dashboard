<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';

const route = useRoute();
const idWorkspace = route.params.id as string;
const responsiveStore = useResponsiveStore();
const gudangStore = useGudangStore();
const loading = ref<string | null>(null);
const modal = ref<string | null>(null);
const request = reactive({
  page: 1,
  show: 10,
  sortBy: 'name',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  workspaceId: idWorkspace,
});

const gudangColumns = [
  {
    label: 'Nama Gudang',
    fieldName: 'namaGudang',
    isSortable: false,
    class: 'primary ',
  },
  {
    label: 'Alamat',
    fieldName: 'alamat',
    isSortable: false,
    class: 'primary ',
  },
  {
    label: 'Provinsi',
    fieldName: 'provinsi',
    isSortable: false,
    class: 'primary ',
  },
  {
    label: 'Kabupaten/Kota',
    fieldName: 'kota',
    isSortable: false,
    class: 'primary ',
  },
  {
    label: 'Kecamatan',
    fieldName: 'kecamatan',
    isSortable: false,
    class: 'primary ',
  },
  {
    label: '',
    fieldName: 'action',
    isSortable: false,
    class: 'text-align-center w-100',
  },
];

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};

const getListGudang = async () => {
  loading.value = 'get-data';
  let requestParams: any = {
    ...request,
    limit: request.show,
  };
  delete requestParams.show;
  const response = await gudangStore.onIndex(requestParams);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }
  loading.value = null;
};

const { setShow, setPage } = tableHelper(request, getListGudang);

const deleteData = async () => {
  loading.value = 'delete-data';
  const response = await gudangStore.onDelete(gudangStore.item.id!);
  if (response.success) {
    getListGudang();
    closeModal();
  }
};

const openModal = async (type: string, item: any = {}) => {
  modal.value = type;
  if (type === 'delete') {
    await gudangStore.onDetail(item.id);
  } else if (type === 'edit') {
    gudangStore.item = item;
  } else {
    gudangStore.item = initGudang();
  }
};

const closeModal = () => {
  loading.value = null;
  modal.value = null;
};

onMounted(() => {
  getListGudang();
});
</script>

<template>
  <div class="card p-16 m-16-top">
    <div
      class="d-flex justify-content-space-between align-items-center m-8-bottom p-8-bottom border-bottom-1-solid-neutral">
      <p class="fz-px-16 primary">Alamat Gudang</p>
      <ButtonCustom
        color="primary"
        :disabled="loading !== null"
        @click="openModal('add')">
        <plus />
        <span v-if="!responsiveStore.isMobile">Tambah Gudang</span>
      </ButtonCustom>
    </div>
    <Table
      :loading="loading === 'get-data'"
      :columns="gudangColumns"
      :list-data="gudangStore.items"
      :is-overflow-x="true"
      :is-with-table-action="false"
      :pagination="request"
      @set-page="setPage"
      @set-show="setShow">
      <template #action="props">
        <div class="d-flex align-items-center justify-content-center gap-8">
          <squareEditOutline
            class="cursor-pointer primary"
            @click="openModal('edit', props.row)" />
          <deleteOutline
            class="cursor-pointer danger"
            @click="openModal('delete', props.row)" />
        </div>
      </template>
    </Table>
  </div>
  <ModalFormGudang
    v-if="modal === 'add' || modal === 'edit'"
    :visible="modal === 'add' || modal === 'edit'"
    :modal="modal!"
    @close="closeModal()"
    @submited="getListGudang()" />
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
          <strong>{{ gudangStore.item.namaGudang }}</strong
          >?</span
        >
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
</template>
