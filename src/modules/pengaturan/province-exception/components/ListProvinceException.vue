<script setup lang="ts">
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';

const provinceExceptionStore = useProvinceExceptionStore();
const responsiveStore = useResponsiveStore();

const columns = [
  {
    label: 'Nama Provinsi',
    fieldName: 'provinceName',
    isSortable: false,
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
const selectedProvinces = ref<{ name: string; value: number }[]>([]);
const selectedItem = ref<any>(null);

const request = reactive({
  page: 1,
  show: 100,
  sortBy: 'provinceName',
  sortDirection: 'asc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
});

const getData = async () => {
  loading.value = 'get-data';
  await provinceExceptionStore.onGetBlocked();
  loading.value = null;
};

const openAddModal = async () => {
  modal.value = 'add';
  selectedProvinces.value = [];
  loading.value = 'load-available';
  await provinceExceptionStore.onGetAvailable();
  loading.value = null;
};

const openDeleteModal = (item: any) => {
  modal.value = 'delete';
  selectedItem.value = item;
};

const closeModal = () => {
  modal.value = null;
  loading.value = null;
  selectedItem.value = null;
};

const handleSelect = (item: any) => {
  const exists = selectedProvinces.value.find((p) => p.value === item.value);
  if (!exists) {
    selectedProvinces.value.push(item);
  }
};

const handleRemove = (value: any) => {
  selectedProvinces.value = selectedProvinces.value.filter((p) => p.value !== value);
};

const submitBlock = async () => {
  loading.value = 'submit';
  const ids = selectedProvinces.value.map((p) => p.value);
  const response = await provinceExceptionStore.onBlock(ids);
  if (response.success) {
    getData();
    closeModal();
  } else {
    loading.value = null;
  }
};

const submitUnblock = async () => {
  loading.value = 'delete';
  const response = await provinceExceptionStore.onUnblock(selectedItem.value.id);
  if (response.success) {
    getData();
  }
  closeModal();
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
        <span class="fw-bold">Tambah Disable Provinsi</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <MultipleSelectCustom
          label="Provinsi"
          field-id="province"
          field-name="province"
          placeholder="Pilih Provinsi"
          :list="provinceExceptionStore.availableProvinces"
          :selected="selectedProvinces"
          :loading="loading === 'load-available'"
          @select="handleSelect($event)"
          @on-remove="handleRemove($event)" />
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
          @click="submitBlock"
          :loading="loading === 'submit'"
          :disabled="selectedProvinces.length === 0 || loading === 'load-available'">
          <span>Blokir</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>

  <Modal class="delete-modal" v-if="modal === 'delete'" :visible="modal === 'delete'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <deleteOutline class="m-8-right danger" />
        <span class="fw-bold">Hapus Disable Provinsi</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span>
          Apakah anda yakin ingin mengaktifkan kembali provinsi
          <strong>{{ selectedItem?.provinceName }}</strong>?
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
          @click="submitUnblock()"
          :loading="loading === 'delete'">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>

  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="provinceExceptionStore.items"
    :is-overflow-x="true"
    :pagination="request"
    :search="request.search">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <ButtonCustom
            color="primary"
            :disabled="loading !== null"
            @click="openAddModal()">
            <plus />
            <span v-if="!responsiveStore.isMobile">Tambah Provinsi</span>
          </ButtonCustom>
        </div>
      </div>
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <deleteOutline
          class="cursor-pointer danger"
          @click="openDeleteModal(props.row)" />
      </div>
    </template>
  </Table>
</template>
