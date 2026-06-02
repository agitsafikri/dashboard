<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import plus from 'icons/Plus.vue';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  modal: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['close', 'submited']);
const domainStore = useDomainStore();
const alertStore = useAlertStore();
const loading = ref<string | null>(null);
const route = useRoute();
const idWorkspace = route.params.id as string;

const closeModal = () => {
  emit('close');
  domainStore.resetInfo();
};

const validateData = () => {
  let error = 0;
  let validation: any = {
    domain: {
      label: 'Domain',
      required: true,
      minLength: 3,
    },
  };

  error += validateForm(validation, domainStore.item, domainStore.info);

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

  const payload = {
    ...domainStore.item,
    workspaceId: idWorkspace,
  };

  const response = await domainStore.onStore(payload);
  if (response.success) {
    closeModal();
    emit('submited');
  }
  loading.value = null;
};
</script>

<template>
  <Modal class="form-modal" size="medium" :visible="visible">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <plus class="m-8-right primary" v-if="modal === 'add'" />
        <squareEditOutline class="m-8-right primary" v-else />
        <span class="fw-bold"
          >{{ modal === 'add' ? 'Tambah' : 'Ubah' }} Domain</span
        >
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <InputCustom
          label="Domain"
          field-id="domain"
          field-name="domain"
          required
          v-model="domainStore.item.domain"
          :message-type="domainStore.info.domain.type"
          :message="domainStore.info.domain.message"
          placeholder="Domain" />
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="closeModal()"
          :loading="loading === 'submit-data'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="submitData"
          :loading="loading === 'submit-data'">
          <span>Simpan</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>
