<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';

const route = useRoute();
const idWorkspace = route.params.id as string;
const responsiveStore = useResponsiveStore();
const domainStore = useDomainStore();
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

const domainColumns = [
  {
    label: 'Domain',
    fieldName: 'domain',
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

const getListDomain = async () => {
  loading.value = 'get-data';
  let requestParams: any = {
    ...request,
    limit: request.show,
  };
  delete requestParams.show;
  const response = await domainStore.onIndex(requestParams);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }
  loading.value = null;
};

const { setShow, setPage } = tableHelper(request, getListDomain);

const deleteData = async () => {
  loading.value = 'delete-data';
  await domainStore.onDelete(domainStore.item.id!);
  loading.value = null;
  closeModal();
  getListDomain();
};

const openModal = (type: string, item: any = {}) => {
  modal.value = type;
  if (type === 'edit' || type === 'delete') {
    domainStore.item = { ...item };
  } else {
    domainStore.item = initDomain();
  }
};

const closeModal = () => {
  modal.value = null;
};

onMounted(() => {
  getListDomain();
});
</script>

<template>
  <div class="card p-16 m-16-top">
    <div
      class="d-flex justify-content-space-between align-items-center m-8-bottom p-8-bottom border-bottom-1-solid-neutral">
      <p class="fz-px-16 primary">Domain</p>
      <ButtonCustom
        color="primary"
        :disabled="loading !== null"
        @click="openModal('add')">
        <plus />
        <span v-if="!responsiveStore.isMobile">Tambah Domain</span>
      </ButtonCustom>
    </div>
    <Table
      :loading="loading === 'get-data'"
      :columns="domainColumns"
      :list-data="domainStore.items"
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

    <ModalFormDomain
      v-if="modal === 'add' || modal === 'edit'"
      :visible="modal === 'add' || modal === 'edit'"
      :modal="modal!"
      @close="closeModal()"
      @submited="getListDomain()" />

    <Modal
      class="delete-modal"
      v-if="modal === 'delete'"
      :visible="modal === 'delete'">
      <template #header="{ class: cls }">
        <div class="d-flex align-items-center" :class="cls">
          <deleteOutline class="m-8-right danger" />
          <span class="fw-bold">Hapus Domain</span>
        </div>
      </template>
      <template #content="{ class: cls }">
        <div class="text-align-center" :class="cls">
          <span
            >Apakah anda yakin ingin menghapus
            <strong>{{ domainStore.item.domain }}</strong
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
  </div>
</template>
