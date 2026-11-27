<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';
import imageOutline from 'icons/ImageOutline.vue';

const props = defineProps({
  workspaceId: { type: String, default: '' },
});

const route = useRoute();
const idWorkspace = props.workspaceId || (route.params.id as string);
const responsiveStore = useResponsiveStore();
const templateChatStore = useTemplateChatStore();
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

const templateColumns = [
  {
    label: 'Nama Template',
    fieldName: 'namaTemplate',
    isSortable: false,
    class: 'primary ',
  },
  {
    label: 'Kategori',
    fieldName: 'kategori',
    isSortable: false,
    class: 'text-align-center',
  },
  {
    label: 'Status',
    fieldName: 'status',
    isSortable: false,
    class: 'text-align-center',
  },
  {
    label: 'Gambar',
    fieldName: 'mediaLinks',
    isSortable: false,
    class: 'text-align-center',
  },
  {
    label: '',
    fieldName: 'action',
    isSortable: false,
    class: 'text-align-center w-100',
  },
];

// auto-import hanya memindai <script>, jadi helper dibungkus di sini
const mediaCount = (row: any) => toMediaLinks(row).length;

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};

const getListTemplate = async () => {
  loading.value = 'get-data';
  let requestParams: any = {
    ...request,
    limit: request.show,
  };
  delete requestParams.show;
  const response = await templateChatStore.onIndex(requestParams);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }
  loading.value = null;
};

const { setShow, setPage } = tableHelper(request, getListTemplate);

const deleteData = async () => {
  loading.value = 'delete-data';
  await templateChatStore.onDelete(templateChatStore.item.id!);
  loading.value = null;
  closeModal();
  getListTemplate();
};

const openModal = (type: string, item: any = {}) => {
  modal.value = type;
  if (type === 'edit' || type === 'delete') {
    templateChatStore.item = { ...initTemplateChat(), ...item };
  } else {
    templateChatStore.item = initTemplateChat();
  }
};

const closeModal = () => {
  modal.value = null;
};

onMounted(() => {
  getListTemplate();
});
</script>

<template>
  <div class="card p-16 m-16-top">
    <div
      class="d-flex justify-content-space-between align-items-center m-8-bottom p-8-bottom border-bottom-1-solid-neutral">
      <p class="fz-px-16 primary">Template Chat WABA</p>
      <ButtonCustom
        color="primary"
        :disabled="loading !== null"
        @click="openModal('add')">
        <plus />
        <span v-if="!responsiveStore.isMobile">Tambah Template</span>
      </ButtonCustom>
    </div>
    <Table
      :loading="loading === 'get-data'"
      :columns="templateColumns"
      :list-data="templateChatStore.items"
      :is-overflow-x="true"
      :is-with-table-action="false"
      :pagination="request"
      @set-page="setPage"
      @set-show="setShow">
      <template #mediaLinks="props">
        <div class="d-flex align-items-center justify-content-center gap-4">
          <template v-if="mediaCount(props.row)">
            <imageOutline class="primary" />
            <span>{{ mediaCount(props.row) }}</span>
          </template>
          <span v-else class="neutral-500">-</span>
        </div>
      </template>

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

    <ModalFormTemplateChat
      v-if="modal === 'add' || modal === 'edit'"
      :visible="modal === 'add' || modal === 'edit'"
      :modal="modal!"
      :workspace-id="idWorkspace"
      @close="closeModal()"
      @submited="getListTemplate()" />

    <Modal
      class="delete-modal"
      v-if="modal === 'delete'"
      :visible="modal === 'delete'">
      <template #header="{ class: cls }">
        <div class="d-flex align-items-center" :class="cls">
          <deleteOutline class="m-8-right danger" />
          <span class="fw-bold">Hapus Template</span>
        </div>
      </template>
      <template #content="{ class: cls }">
        <div class="text-align-center" :class="cls">
          <span
            >Apakah anda yakin ingin menghapus
            <strong>{{ templateChatStore.item.namaTemplate }}</strong
            >?</span
          >
        </div>
      </template>
      <template #action="{ class: cls }">
        <div class="d-flex justify-content-center gap-10" :class="cls">
          <ButtonCustom
            type="outline"
            color="primary"
            @click="closeModal"
            :disabled="loading === 'delete'">
            <span>Batal</span>
          </ButtonCustom>
          <ButtonCustom
            color="danger"
            @click="deleteData()"
            :loading="loading === 'delete'">
            <span>Hapus</span>
          </ButtonCustom>
        </div>
      </template>
    </Modal>
  </div>
</template>
