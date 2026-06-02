<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';
import connection from 'icons/Connection.vue';
import { formatPhoneNumber } from '~/functions/formater';

const responsiveStore = useResponsiveStore();
const whatsappStore = useWhatsappStore();
const columns = [
  {
    label: 'Nomor',
    fieldName: 'nomorWhatsapp',
    isSortable: false,
    class: 'primary fw-bold',
  },
  {
    label: 'Workspace',
    fieldName: 'workspace',
    isSortable: false,
    class: 'text-align-center',
  },
  {
    label: 'Status Waba',
    fieldName: 'status',
    isSortable: false,
    class: 'text-align-center',
  },
  {
    label: 'Aksi',
    fieldName: 'action',
    isSortable: false,
    class: 'w-300',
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
const selectedIds = ref<(number | string)[]>([]);
const pairCode = ref<string | null>(null);

const openModal = (type: string, item = initWhatsapp()) => {
  modal.value = type;
  if (
    type === 'add' ||
    type === 'edit' ||
    type === 'delete' ||
    type === 'connect'
  ) {
    whatsappStore.item = { ...item };
    whatsappStore.resetInfo();
  }
};

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1;
  request.show = pageable.pageSize;
  request.totalPage = totalPages;
};

const getData = async () => {
  loading.value = 'get-data';
  const response = await whatsappStore.onIndex(request);
  if (response.success) {
    const { pageable, totalPages } = response.data;
    paginationHandler(pageable, totalPages);
  }

  loading.value = null;
};

const { setShow, setPage, setSort, setFilter } = tableHelper(request, getData);
const setSelect = (ids: (number | string)[]) => {
  selectedIds.value = ids;
};

const closeModal = () => {
  modal.value = null;
  loading.value = null;
};

const removeMask = (value: string) => {
  return value.replaceAll(/\D/g, '');
};

const submitData = async () => {
  loading.value = 'submit';
  const reponse = await whatsappStore.onStore({
    ...whatsappStore.item,
    nomorWhatsapp: removeMask(whatsappStore.item.nomorWhatsapp),
  });
  if (reponse.success) {
    getData();
    modal.value = '';
  }

  closeModal();
};

const deleteData = async () => {
  loading.value = 'delete';
  const reponse = await whatsappStore.onDelete(whatsappStore.item.id!);
  if (reponse.success) {
    getData();
  }

  closeModal();
};

const connectWhatsapp = async () => {
  loading.value = 'connect';
  const reponse = await whatsappStore.onConnect(whatsappStore.item.id!);
  if (reponse.success) {
    pairCode.value = reponse.data.pair_code;
    modal.value = 'pair-code';
  } else {
    closeModal();
  }
};

const validateData = () => {
  const validation = {
    nomorWhatsapp: {
      label: 'Nomor Whatsapp',
      required: true,
      minLength: 10,
    },
  };

  const error = validateForm(
    validation,
    whatsappStore.item,
    whatsappStore.info
  );

  if (error) {
    return error;
  } else {
    submitData();
  }
};

onMounted(() => {
  getData();
});
</script>

<template>
  <Modal class="edit-modal" v-if="modal === 'edit'" :visible="modal === 'edit'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <squareEditOutline class="m-8-right secondary" />
        <span class="fw-bold">Ubah Nomor Waba</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span>Apakah anda yakin ingin mengubah <strong>{{}}</strong>?</span>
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
        <span class="fw-bold">Hapus Nomor Waba</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >Apakah anda yakin ingin menghapus nomor
          <strong>
            {{ formatPhoneNumber(whatsappStore.item.nomorWhatsapp) }}
          </strong>
          ?
        </span>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom type="outline" color="primary" @click="closeModal()">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="danger" @click="deleteData()">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="form-modal"
    v-if="modal === 'add' || modal === 'edit'"
    :visible="modal === 'add' || modal === 'edit'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <plus class="m-8-right primary" v-if="modal === 'add'" />
        <squareEditOutline class="m-8-right primary" v-else />
        <span class="fw-bold"
          >{{ modal === 'add' ? 'Tambah' : 'Ubah' }} Nomor Waba</span
        >
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <InputCustom
          label="Nomor Whatsapp"
          field-id="nomor-whatsapp"
          field-name="nomor-whatsapp"
          required
          v-model="whatsappStore.item.nomorWhatsapp"
          :message-type="whatsappStore.info.nomorWhatsapp.type"
          :message="whatsappStore.info.nomorWhatsapp.message"
          mask="+62 #### #### #### ####"
          placeholder="+62 xxxx xxxx xxxx" />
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
          <span>{{ modal === 'add' ? 'Tambah' : 'Ubah' }}</span>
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
        <span class="fw-bold">Hapus Nomor Waba</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span>
          Apakah anda yakin ingin menghapus nomor-nomor dibawah ini?
        </span>
        <ul style="list-style: none; margin: 0; padding: 0">
          <li v-for="id in selectedIds">
            <strong>
              {{
                formatPhoneNumber(
                  whatsappStore.items.find((item: any) => item.id === id)
                    .nomorWhatsapp
                )
              }}</strong
            >
          </li>
        </ul>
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
          @click="deleteData"
          :loading="loading === 'delete'">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="pair-code-modal"
    v-if="modal === 'pair-code'"
    :visible="modal === 'pair-code'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <connection class="m-8-right success" />
        <span class="fw-bold">Connect Nomor Waba</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >Silahkan masukkan Pair Code dibawah ini
          <br />
          <strong>{{ pairCode }}</strong>
        </span>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          color="primary"
          @click="
            closeModal();
            getData();
          ">
          <span>Tutup</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <Modal
    class="connect-modal"
    v-if="modal === 'connect'"
    :visible="modal === 'connect'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <connection class="m-8-right success" />
        <span class="fw-bold">Connect Nomor Waba</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span
          >Apakah anda yakin ingin connect nomor
          <strong>{{
            formatPhoneNumber(whatsappStore.item.nomorWhatsapp)
          }}</strong
          >?</span
        >
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="closeModal"
          :disabled="loading === 'connect'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="connectWhatsapp"
          :loading="loading === 'connect'">
          <span>Ya</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>

  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="whatsappStore.items"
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
            @click="openModal('add')">
            <plus />
            <span v-if="!responsiveStore.isMobile">Tambah Nomor Waba</span>
          </ButtonCustom>
          <ButtonCustom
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
    <template #nomorWhatsapp="props">
      <span class="fw-bold primary">{{
        formatPhoneNumber(props.row.nomorWhatsapp)
      }}</span>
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
        <!-- <squareEditOutline
          v-if="props.row.status === 'DISCONNECTED'"
          class="cursor-pointer primary"
          @click="openModal('edit', props.row)" /> -->
        <connection
          v-if="props.row.status === 'DISCONNECTED'"
          class="cursor-pointer secondary"
          @click="openModal('connect', props.row)" />
        <deleteOutline
          class="cursor-pointer danger"
          @click="openModal('delete', props.row)" />
      </div>
    </template>
  </Table>
</template>
