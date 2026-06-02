<script setup lang="ts">
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';
import magnify from 'icons/Magnify.vue';

const route = useRoute();
const idWorkspace = route.params.id as string;
const workspaceStore = useWorkspaceStore();
const responsiveStore = useResponsiveStore();
const loading = ref<string | null>(null);
const modal = ref<string | null>(null);
const typingTimer: any = ref(null);
const selectedUser = ref<any>({});
const request = reactive({
  page: 1,
  show: 10,
  sortBy: 'name',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  workspaceId: idWorkspace,
  search: '',
});
const userColumns = [
  {
    label: 'Nama User',
    fieldName: 'name',
    isSortable: false,
    class: 'primary ',
  },
  {
    label: 'Role',
    fieldName: 'role',
    isSortable: false,
    class: 'text-align-center',
  },
  {
    label: 'Username',
    fieldName: 'username',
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

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};

const getListUser = async () => {
  loading.value = 'get-data';
  let requestParams: any = {
    ...request,
    limit: request.show,
  };
  delete requestParams.show;
  const response = await workspaceStore.onGetWorkspaceAccount(requestParams);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }
  loading.value = null;
};

const clearTime = () => {
  if (typingTimer.value) {
    clearTimeout(typingTimer.value);
  }
};

const handleTimer = () => {
  clearTime();
  typingTimer.value = setTimeout(() => {
    request.page = 1;
    getListUser();
  }, 500);
};

const { setShow, setPage } = tableHelper(request, getListUser);

const openModal = (type: string, item: any = {}) => {
  modal.value = type;
  selectedUser.value = item;
};

const closeModal = () => {
  modal.value = null;
};

const onSuccess = () => {
  getListUser();
};

const deleteData = async () => {
  try {
    loading.value = 'delete';
    const response = await workspaceStore.onDeleteWorkspaceAccount(
      idWorkspace,
      selectedUser.value.id
    );
    if (response.success) {
      closeModal();
      getListUser();
    }
  } catch (error) {
    console.log(error);
  } finally {
    loading.value = null;
  }
};

onMounted(() => {
  getListUser();
});
</script>

<template>
  <div class="card p-16 m-16-top">
    <div
      class="d-flex justify-content-space-between align-items-center m-8-bottom p-8-bottom border-bottom-1-solid-neutral">
      <p class="fz-px-16 primary">Daftar User</p>
      <div class="d-flex gap-8">
        <InputCustom
          class="flex-1"
          placeholder="Cari User"
          custom-class="white-bg"
          :with-message="false"
          field-id="search"
          field-name="search"
          v-model="request.search"
          @keyup="handleTimer()">
          <template #suffix-icon="{ class: cls }">
            <magnify :class="cls" />
          </template>
        </InputCustom>
        <ButtonCustom
          color="primary"
          :disabled="loading !== null"
          @click="openModal('add')">
          <plus />
          <span v-if="!responsiveStore.isMobile">Tambah User</span>
        </ButtonCustom>
      </div>
    </div>
    <Table
      :loading="loading === 'get-data'"
      :columns="userColumns"
      :list-data="workspaceStore.workspaceUsers"
      :is-overflow-x="true"
      :is-with-table-action="false"
      :pagination="request"
      @set-page="setPage"
      @set-show="setShow">
      <template #action="props">
        <div class="d-flex align-items-center justify-content-center gap-8">
          <deleteOutline
            class="cursor-pointer danger"
            @click="openModal('delete', props.row)" />
        </div>
      </template>
    </Table>

    <ModalAddWorkspaceUser
      :visible="modal === 'add'"
      @close="closeModal"
      @submited="onSuccess" />

    <Modal
      class="delete-modal"
      v-if="modal === 'delete'"
      :visible="modal === 'delete'">
      <template #header="{ class: cls }">
        <div class="d-flex align-items-center" :class="cls">
          <deleteOutline class="m-8-right danger" />
          <span class="fw-bold">Hapus User</span>
        </div>
      </template>
      <template #content="{ class: cls }">
        <div class="text-align-center" :class="cls">
          <span
            >Apakah anda yakin ingin menghapus
            <strong>{{ selectedUser.name }}</strong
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
