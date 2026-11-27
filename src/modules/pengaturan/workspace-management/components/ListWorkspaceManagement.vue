<script setup lang="ts">
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';
import squareEditOutline from 'icons/SquareEditOutline.vue';
import { setDelimiter } from '~/functions/delimiter';
import { formatPhoneNumber } from '~/functions/formater';

const responsiveStore = useResponsiveStore();
const workspaceStore = useWorkspaceStore();
const whatsappStore = useWhatsappStore();
const locationStore = useLocationStore();
const alertStore = useAlertStore();
const userStore = useUserStore();
const router = useRouter();
const columns = [
  {
    label: 'Nama Workspace',
    fieldName: 'namaWorkspace',
    isSortable: false,
    class: 'primary fw-bold w-200',
  },
  {
    label: 'Total User',
    fieldName: 'totalUser',
    isSortable: false,
    class: 'w-200',
  },
  {
    label: 'Nomor Waba',
    fieldName: 'nomorWaba',
    isSortable: false,
    class: 'w-200',
  },
  {
    label: 'Status Waba',
    fieldName: 'statusWaba',
    isSortable: false,
    class: 'w-200 text-align-center',
  },
  {
    label: 'Aksi',
    fieldName: 'action',
    isSortable: false,
    class: 'w-200',
  },
];
const modal: Ref<string | null> = ref(null);
const loading: Ref<string | null> = ref(null);
const request = reactive({
  page: 1,
  show: 10,
  sortBy: 'name',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
});
const roValueProvince = ref('');
const roValueCity = ref('');
const roValueDistrict = ref('');
const selectedUsers: Ref<any> = ref([]);
const roValueWhatsapp = ref('');

const closeModal = () => {
  modal.value = null;
  loading.value = null;
  roValueProvince.value = '';
  roValueCity.value = '';
  roValueDistrict.value = '';
  selectedUsers.value = [];
};

const openModal = (type: string, item = initWorkspace()) => {
  modal.value = type;
  if (type === 'add' || type === 'edit' || type === 'delete') {
    if (type === 'edit') getDetail(item);
    else workspaceStore.item = { ...item };

    workspaceStore.resetInfo();
  }
};

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};

const getData = async () => {
  loading.value = 'get-data';
  const response = await workspaceStore.onIndex(request);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }

  loading.value = null;
};

const { setShow, setPage, setSort, setFilter } = tableHelper(request, getData);

const getDetail = async (item: any) => {
  loading.value = 'get-detail';
  await workspaceStore.onDetail(item.id);
  loading.value = null;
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

  if (workspaceStore.item.gudang.idProvinsi !== selected.value) {
    workspaceStore.item.gudang.idKota = null;
    roValueCity.value = '';
    workspaceStore.item.gudang.idKecamatan = null;
    roValueDistrict.value = '';
  }

  workspaceStore.item.gudang.idProvinsi = selected.value;
  roValueProvince.value = selected.name;

  await getCity(selected.value);
};

const handleSelectCity = async (selected: any) => {
  if (!selected) return;

  if (workspaceStore.item.gudang.idKota !== selected.value) {
    workspaceStore.item.gudang.idKecamatan = null;
    roValueDistrict.value = '';
  }

  workspaceStore.item.gudang.idKota = selected.value;
  roValueCity.value = selected.name;

  await getDistrict(selected.value);
};

const handleSelectDistrict = (selected: any) => {
  workspaceStore.item.gudang.idKecamatan = selected.value;
  roValueDistrict.value = selected.name;
};

const handleSelectWhatsapp = (selected: any) => {
  workspaceStore.item.wabaId = selected.value;
  roValueWhatsapp.value = selected.name;
};

const handleSelectUser = (selected: any) => {
  workspaceStore.item.idUsers = [
    ...workspaceStore.item.idUsers,
    selected.value,
  ];
  selectedUsers.value = [
    ...selectedUsers.value,
    { value: selected.value, name: selected.name },
  ];
};

const removeUser = (id: any) => {
  workspaceStore.item.idUsers = workspaceStore.item.idUsers.filter(
    (item: any) => item !== id
  );
  selectedUsers.value = selectedUsers.value.filter(
    (item: any) => item.value !== id
  );
};

const routeToDetail = (id: any) => {
  router.push({ name: 'detail-workspace', params: { id } });
};

const validateData = () => {
  let error = 0;
  let validation: any = {
    namaWorkspace: {
      label: 'Nama Workspace',
      required: true,
      minLength: 3,
    },
    wabaId: {
      label: 'Nomor Waba',
      required: true,
      minLength: 3,
    },
  };

  const gudangValidation = {
    namaGudang: {
      label: 'Nama Gudang',
      required: true,
      minLength: 3,
    },
    alamat: {
      label: 'Alamat',
      required: true,
      minLength: 3,
    },
    idProvinsi: {
      label: 'Provinsi',
      required: true,
    },
    idKota: {
      label: 'Kota',
      required: true,
    },
    idKecamatan: {
      label: 'Kecamatan',
      required: true,
    },
  };

  error += validateForm(validation, workspaceStore.item, workspaceStore.info);
  error += validateForm(
    gudangValidation,
    workspaceStore.item.gudang,
    workspaceStore.info.gudang
  );

  return error;
};

const submitData = async () => {
  loading.value = 'submit-data';
  const errors = validateData();
  if (errors > 0) {
    loading.value = null;
    alertStore.setAlert(
      'Terdapat data yang belum valid. Silakan periksa kembali',
      'danger'
    );
    return;
  }
  let payload: any = { ...workspaceStore.item };
  if (modal.value === 'add') delete payload.id;
  const response = await workspaceStore.onStore(payload);
  if (response.success) {
    closeModal();
    getData();
  }
  loading.value = null;
};
onMounted(() => {
  getProvince();
  getData();
  whatsappStore.onGetAvailableWhatsapp();
  userStore.getAvailableUsers();
});
</script>

<template>
  <Modal class="edit-modal" v-if="modal === 'edit'" :visible="modal === 'edit'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <squareEditOutline class="m-8-right secondary" />
        <span class="fw-bold">Ubah Workspace</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >Apakah anda yakin ingin mengubah <strong>nama user</strong>?</span
        >
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom type="outline" color="danger" @click="modal = ''">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="primary" @click="modal = ''">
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
        <span class="fw-bold">Hapus Workspace</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >Apakah anda yakin ingin menghapus <strong>nama user</strong>?</span
        >
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom type="outline" color="primary" @click="modal = ''">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="danger" @click="modal = ''">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="form-modal"
    v-if="modal === 'add'"
    size="medium"
    :visible="modal === 'add'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <plus class="m-8-right primary" />
        <span class="fw-bold">Tambah Workspace</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <InputCustom
          custom-class="w-max-p-60"
          label="Nama Workspace"
          field-id="nama-workspace"
          field-name="nama-workspace"
          required
          v-model="workspaceStore.item.namaWorkspace"
          :message-type="workspaceStore.info.namaWorkspace.type"
          :message="workspaceStore.info.namaWorkspace.message"
          placeholder="Nama Workspace" />
        <SelectCustom
          class="w-max-p-60"
          label="Tautkan Nomor Waba"
          field-id="nomor-waba"
          field-name="nomor-waba"
          placeholder="Pilih Nomor Waba"
          :list="whatsappStore.availableWhatsapp"
          :ro-value="roValueWhatsapp"
          @select="handleSelectWhatsapp"
          required
          :message-type="workspaceStore.info.wabaId.type"
          :message="workspaceStore.info.wabaId.message" />
        <MultipleSelectCustom
          class="w-max-p-60"
          label="Tambah User"
          field-id="pilih-user"
          field-name="pilih-user"
          placeholder="Cari User"
          :message-type="workspaceStore.info.idUsers.type"
          :message="workspaceStore.info.idUsers.message"
          :list="userStore.availableUsers"
          :selected="selectedUsers"
          @select="handleSelectUser($event)"
          @on-remove="removeUser($event)" />
        <p class="m-8-y">Gudang</p>
        <div
          class="setion-gudang neutral-100-bg border-1-solid-neutral-6 p-16 d-flex flex-column gap-16">
          <div class="left-section w-p-60">
            <InputCustom
              label="Nama Gudang"
              field-id="nama-gudang"
              field-name="nama-gudang"
              required
              v-model="workspaceStore.item.gudang.namaGudang"
              :message-type="workspaceStore.info.gudang.namaGudang.type"
              :message="workspaceStore.info.gudang.namaGudang.message"
              placeholder="Nama Gudang" />
            <TextAreaCustom
              custom-class="h-min-100"
              label="Alamat Gudang"
              field-id="alamat-gudang"
              field-name="alamat-gudang"
              required
              v-model="workspaceStore.item.gudang.alamat"
              :message-type="workspaceStore.info.gudang.alamat.type"
              :message="workspaceStore.info.gudang.alamat.message"
              placeholder="Alamat Gudang" />
          </div>
          <div class="right-section">
            <SelectCustom
              label="Provinsi"
              :list="locationStore.provinces"
              is-combobox
              field-id="provinsi"
              field-name="provinsi"
              placeholder="Pilih Provinsi"
              :ro-value="roValueProvince"
              :selected="workspaceStore.item.gudang.idProvinsi"
              @select="handleSelectProvince($event)"
              required
              :message-type="workspaceStore.info.gudang.idProvinsi.type"
              :message="workspaceStore.info.gudang.idProvinsi.message" />
            <SelectCustom
              label="Kota/Kabupaten"
              :list="locationStore.cities"
              is-combobox
              field-id="kota"
              field-name="kota"
              placeholder="Pilih Kota/Kabupaten"
              :ro-value="roValueCity"
              :selected="workspaceStore.item.gudang.idKota"
              :disabled="!workspaceStore.item.gudang.idProvinsi"
              @select="handleSelectCity($event)"
              required
              :message-type="workspaceStore.info.gudang.idKota.type"
              :message="workspaceStore.info.gudang.idKota.message" />
            <SelectCustom
              label="Kecamatan"
              :list="locationStore.districts"
              is-combobox
              field-id="kecamatan"
              field-name="kecamatan"
              placeholder="Pilih Kecamatan"
              :ro-value="roValueDistrict"
              :selected="workspaceStore.item.gudang.idKecamatan"
              :disabled="!workspaceStore.item.gudang.idKota"
              @select="handleSelectDistrict($event)"
              required
              :message-type="workspaceStore.info.gudang.idKecamatan.type"
              :message="workspaceStore.info.gudang.idKecamatan.message" />
          </div>
        </div>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="closeModal()"
          :loading="loading === 'submit'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="submitData"
          :loading="loading === 'submit'">
          <span>Tambah</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="workspaceStore.items"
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
            <span v-if="!responsiveStore.isMobile">Tambah Workspace</span>
          </ButtonCustom>
        </div>
      </div>
    </template>
    <template #nomorWaba="props">
      <span>{{ formatPhoneNumber(props.row.nomorWaba) }}</span>
    </template>
    <template #totalUser="props">
      <div class="text-align-center">
        {{ setDelimiter(props.row.totalUser) }}
      </div>
    </template>
    <template #statusWaba="props">
      <div
        class="chip"
        :class="{
          'chip-success': props.row.statusWaba === 'Online',
          'chip-danger': props.row.statusWaba === 'Offline',
        }">
        {{ props.row.statusWaba }}
      </div>
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <ButtonCustom
          color="primary"
          type="outline"
          @click="routeToDetail(props.row.idWorkspace)">
          Kelola
        </ButtonCustom>
      </div>
    </template>
  </Table>
</template>
