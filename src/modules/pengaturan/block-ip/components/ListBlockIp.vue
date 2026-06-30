<script setup lang="ts">
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';

const blockIpStore = useBlockIpStore();
const responsiveStore = useResponsiveStore();

const columns = [
  {
    label: 'IP Address',
    fieldName: 'ipAddress',
    isSortable: true,
    class: 'primary fw-bold',
  },
  {
    label: 'Aksi',
    fieldName: 'action',
    isSortable: false,
    class: 'w-100',
  },
];

const modal: Ref<string | null> = ref(null);
const loading: Ref<string | null> = ref(null);
const request = reactive({
  page: 1,
  show: 10,
  sortBy: 'ip',
  sortDirection: 'asc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
});

const openModal = (type: string, item = initBlockIp()) => {
  modal.value = type;
  blockIpStore.item = { ...item };
  blockIpStore.resetInfo();
};

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};

const getData = async () => {
  loading.value = 'get-data';
  const response = await blockIpStore.onIndex(request);
  if (response.success && response.data?.pageable) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }
  loading.value = null;
};

const { setShow, setPage, setSort, setFilter } = tableHelper(request, getData);

const closeModal = () => {
  modal.value = null;
  loading.value = null;
};

const submitData = async () => {
  loading.value = 'submit';
  const response = await blockIpStore.onStore({ ipAddress: blockIpStore.item.ipAddress });
  if (response.success) {
    getData();
    modal.value = '';
  }
  closeModal();
};

const deleteData = async () => {
  loading.value = 'delete';
  const response = await blockIpStore.onDelete(blockIpStore.item.id);
  if (response.success) {
    getData();
  }
  closeModal();
};

const validateData = () => {
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  blockIpStore.resetInfo();

  if (!blockIpStore.item.ipAddress) {
    blockIpStore.info.ipAddress = { type: 'error', message: 'IP Address tidak boleh kosong' };
    return;
  }

  if (!ipv4Regex.test(blockIpStore.item.ipAddress)) {
    blockIpStore.info.ipAddress = { type: 'error', message: 'Format IP Address tidak valid' };
    return;
  }

  submitData();
};

onMounted(() => {
  getData();
});
</script>

<template>
  <Modal class="form-modal" v-if="modal === 'add'" :visible="modal === 'add'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <plus class="m-8-right primary" />
        <span class="fw-bold">Tambah Block IP</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <InputCustom
          label="IP Address"
          field-id="ip-address"
          field-name="ip-address"
          required
          placeholder="contoh: 192.168.1.1"
          v-model="blockIpStore.item.ipAddress"
          :message-type="blockIpStore.info.ipAddress.type"
          :message="blockIpStore.info.ipAddress.message" />
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="closeModal()"
          :disabled="loading === 'submit'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="validateData"
          :loading="loading === 'submit'">
          <span>Tambah</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>

  <Modal class="delete-modal" v-if="modal === 'delete'" :visible="modal === 'delete'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <deleteOutline class="m-8-right danger" />
        <span class="fw-bold">Hapus Block IP</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span>
          Apakah anda yakin ingin menghapus IP
          <strong>{{ blockIpStore.item.ipAddress }}</strong>
          dari daftar block?
        </span>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="primary"
          @click="closeModal()"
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

  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="blockIpStore.items"
    :is-overflow-x="true"
    :pagination="request"
    :search="request.search"
    @set-sort="setSort"
    @search="(value: string) => setFilter('search', value)"
    @set-page="setPage"
    @set-show="setShow">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <ButtonCustom
            color="primary"
            :disabled="loading !== null"
            @click="openModal('add')">
            <plus />
            <span v-if="!responsiveStore.isMobile">Tambah IP</span>
          </ButtonCustom>
        </div>
      </div>
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <deleteOutline
          class="cursor-pointer danger"
          @click="openModal('delete', props.row)" />
      </div>
    </template>
  </Table>
</template>
