<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import {
  buildUpdatePayload,
  channelInfoText,
} from '~/modules/pengaturan/workspace-management/logic';

const route = useRoute();
const tabs = [
  { title: 'Umum', value: 'umum' },
  { title: 'WhatsApp', value: 'whatsapp' },
];
const activeTab = ref(route.query.tab === 'whatsapp' ? 'whatsapp' : 'umum');
const initialTabTitle =
  tabs.find((t) => t.value === activeTab.value)?.title ?? tabs[0].title;

const headerStore = useHeaderStore();
const workspaceStore = useWorkspaceStore();
const whatsappStore = useWhatsappStore();
const alertStore = useAlertStore();
const loading: Ref<string | null> = ref(null);
const modal: Ref<string | null> = ref(null);
const roValueWhatsapp = ref('');

const channelInfo = computed(() => channelInfoText(workspaceStore.item));

const closeModal = () => {
  modal.value = null;
};

const getDetailWorkspace = async () => {
  loading.value = 'get-detail';
  await workspaceStore.onDetail(route.params.id as string);
  (route.meta.breadcrumb as any)[2].name = workspaceStore.item.namaWorkspace;
  roValueWhatsapp.value = whatsappStore.availableWhatsapp.find(
    (item: any) => item.value === workspaceStore.item.wabaId
  )?.name;
  headerStore.setBreadcrumb(route.meta.breadcrumb);
  loading.value = null;
};
const handleSelectWhatsapp = (selected: any) => {
  workspaceStore.item.wabaId = selected.value;
  roValueWhatsapp.value = selected.name;
};

const openModal = (type: string, item: any = {}) => {
  modal.value = type;
  workspaceStore.resetInfo();
};

const validateData = () => {
  let error = 0;
  let validation: any = {
    namaWorkspace: {
      label: 'Nama Workspace',
      required: true,
      minLength: 3,
    },
  };

  error += validateForm(validation, workspaceStore.item, workspaceStore.info);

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
  const payload: any = buildUpdatePayload(workspaceStore.item);
  const response = await workspaceStore.onUpdate(payload);
  if (response.success) {
    closeModal();
    getDetailWorkspace();
  }
  loading.value = null;
};
onMounted(() => {
  getDetailWorkspace();
  whatsappStore.onGetAvailableWhatsapp();
});
</script>

<template>
  <Modal
    class="form-modal"
    v-if="modal === 'edit'"
    size="medium"
    :visible="modal === 'edit'">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <squareEditOutline class="m-8-right primary" />
        <span class="fw-bold">Ubah Workspace</span>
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
        <p
          v-if="channelInfo"
          class="w-max-p-60 m-8-bottom neutral-500"
          data-test="channel-info">
          {{ channelInfo }}
        </p>
        <SelectCustom
          class="w-max-p-60"
          :label="channelInfo ? 'Ganti Nomor GOWA (opsional)' : 'Tautkan Nomor Waba'"
          field-id="nomor-waba"
          field-name="nomor-waba"
          placeholder="Pilih Nomor Waba"
          :list="whatsappStore.availableWhatsapp"
          :ro-value="roValueWhatsapp"
          :selected="workspaceStore.item.wabaId"
          @select="handleSelectWhatsapp"
          :message-type="workspaceStore.info.wabaId.type"
          :message="workspaceStore.info.wabaId.message" />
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
          <span>Ubah</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <div class="card p-8-y p-16-x">
    <div class="d-flex justify-content-space-between align-items-center">
      <p class="fw-bold fz-px-16 primary">
        {{ workspaceStore.item.namaWorkspace }}
      </p>
      <ButtonCustom
        type="outline"
        color="primary"
        :loading="loading === 'get-detail'"
        @click="openModal('edit')">
        <span>Edit</span>
      </ButtonCustom>
    </div>
  </div>
  <TabsWrapper
    class="m-16-top"
    :tabs="tabs"
    :pre-selected-title="initialTabTitle"
    @tab-change="activeTab = $event" />
  <template v-if="activeTab === 'umum'">
  <ListWorkspaceDomain />
  <ListWorkspaceUser />
  <ListWorkspaceGudang />
  <ListWorkspaceTemplateChat />
  </template>
  <WorkspaceWhatsappTab
    v-else-if="activeTab === 'whatsapp' && route.params.id"
    :workspace-id="route.params.id as string"
    :workspace-name="workspaceStore.item.namaWorkspace" />
</template>

<style lang="scss">
#app
  > main
  > div.card.p-16.m-16-top
  > div.table-container
  > table.table-custom {
  border: none;
}
</style>
