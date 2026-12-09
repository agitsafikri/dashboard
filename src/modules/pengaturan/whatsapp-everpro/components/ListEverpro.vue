<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import eyeOutline from 'icons/EyeOutline.vue';
import plus from 'icons/Plus.vue';
import { formatDateTime } from '~/functions/moment';
import type { EverproAccountListItem } from '~/modules/pengaturan/whatsapp-everpro/types';
import { STATUS_REASON_LABEL } from '~/modules/pengaturan/whatsapp-everpro/errors';
import { formatUsedBy } from '~/modules/pengaturan/whatsapp-everpro/format';

const router = useRouter();
const store = useEverproStore();
const responsiveStore = useResponsiveStore();

const columns = [
  { label: 'Label', fieldName: 'label', isSortable: false, class: 'primary fw-bold' },
  { label: 'Dipakai di', fieldName: 'usedBy', isSortable: false, class: 'text-align-center' },
  { label: 'Status', fieldName: 'status', isSortable: false, class: 'text-align-center' },
  { label: 'Device', fieldName: 'deviceCount', isSortable: false, class: 'text-align-center' },
  { label: 'Webhook Terakhir', fieldName: 'webhookLastReceivedAt', isSortable: false, class: 'text-align-center' },
  { label: 'Aksi', fieldName: 'action', isSortable: false, class: 'w-300' },
];

const modal = ref<'form' | 'delete' | null>(null);
const loading = ref<string | null>(null);
const selected = ref<EverproAccountListItem | null>(null);
const request = reactive({
  page: 1,
  show: 10,
  sortBy: '',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
});

const getData = async () => {
  loading.value = 'get-data';
  const params: any = { page: request.page, limit: request.show };
  if (request.search) params.search = request.search;
  const res = await store.onIndex(params);
  if (res.success) {
    request.totalPage = res.data.totalPages ?? 1;
  }
  loading.value = null;
};
const { setShow, setPage, setFilter } = tableHelper(request, getData);

const openForm = (item: EverproAccountListItem | null = null) => {
  selected.value = item;
  modal.value = 'form';
};
const openDelete = (item: EverproAccountListItem) => {
  selected.value = item;
  modal.value = 'delete';
};
const closeModal = () => {
  modal.value = null;
  selected.value = null;
  loading.value = null;
};
const onSaved = () => {
  closeModal();
  getData();
};

const deleteData = async () => {
  loading.value = 'delete';
  const res = await store.onDelete(selected.value!.id);
  if (res.success) {
    closeModal();
    getData();
  } else {
    // EVERPRO_ACCOUNT_IN_USE sudah dipetakan ke teks Indonesia oleh store
    loading.value = null;
  }
};

const statusLabel = (row: EverproAccountListItem) =>
  row.status === 'CONNECTED'
    ? 'Terhubung'
    : `Terputus${row.statusReason ? ` · ${STATUS_REASON_LABEL[row.statusReason] ?? row.statusReason}` : ''}`;

onMounted(getData);
</script>

<template>
  <FormEverproAccount
    v-if="modal === 'form'"
    :account="selected"
    @close="closeModal"
    @saved="onSaved" />

  <Modal
    class="delete-modal"
    v-if="modal === 'delete'"
    :visible="modal === 'delete'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <deleteOutline class="m-8-right danger" />
        <span class="fw-bold">Hapus Akun Everpro</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div class="text-align-center" :class="cls">
        <span>
          Apakah anda yakin ingin menghapus akun
          <strong>{{ selected?.label }}</strong
          >? Akun yang masih dipakai workspace tidak dapat dihapus.
        </span>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="primary"
          :disabled="loading === 'delete'"
          @click="closeModal">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="danger"
          :loading="loading === 'delete'"
          @click="deleteData">
          <span>Hapus</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>

  <div v-if="store.enabled === false" class="card p-18 text-align-center">
    Modul Everpro belum diaktifkan di server.
  </div>
  <Table
    v-else
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="store.items"
    :is-overflow-x="true"
    :pagination="request"
    :search="request.search"
    @search="(value: string) => setFilter('search', value)"
    @set-page="setPage"
    @set-show="setShow">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <ButtonCustom
            color="primary"
            :disabled="loading !== null"
            @click="openForm(null)">
            <plus />
            <span v-if="!responsiveStore.isMobile">Tambah Akun Everpro</span>
          </ButtonCustom>
        </div>
      </div>
    </template>
    <template #usedBy="props">
      <div v-if="props.row.usedBy?.length" data-test="used-by">
        <div v-for="u in props.row.usedBy" :key="`${u.workspaceId}-${u.phoneNumber}`">
          {{ formatUsedBy(u) }}
        </div>
      </div>
      <span v-else class="neutral-500" data-test="used-by-empty">Belum dipasang</span>
    </template>
    <template #status="props">
      <ChipCustom
        :text="statusLabel(props.row)"
        :type="props.row.status === 'CONNECTED' ? 'success' : 'danger'" />
    </template>
    <template #webhookLastReceivedAt="props">
      {{
        props.row.webhookLastReceivedAt
          ? formatDateTime(props.row.webhookLastReceivedAt)
          : 'Belum pernah'
      }}
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <eyeOutline
          class="cursor-pointer primary"
          title="Detail"
          @click="
            router.push({
              name: 'pengaturan-whatsapp-everpro-detail',
              params: { id: props.row.id },
            })
          " />
        <squareEditOutline
          class="cursor-pointer primary"
          title="Ubah"
          @click="openForm(props.row)" />
        <deleteOutline
          class="cursor-pointer danger"
          title="Hapus"
          @click="openDelete(props.row)" />
      </div>
    </template>
  </Table>
</template>
