<script setup lang="ts">
import plus from 'icons/Plus.vue';
import squareEditOutline from 'icons/SquareEditOutline.vue';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  modal: {
    type: String,
    default: '',
  },
  workspaceId: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['close', 'submited']);
const templateChatStore = useTemplateChatStore();
const alertStore = useAlertStore();
const loading = ref<string | null>(null);
const mediaFile = ref<any>(null);
const route = useRoute();
const idWorkspace = props.workspaceId || (route.params.id as string);

const closeModal = () => {
  emit('close');
  templateChatStore.resetInfo();
  mediaFile.value = null;
};

const getDetailData = async () => {
  await templateChatStore.onDetail(templateChatStore.item.id!);
  if (templateChatStore.item.mediaLink) {
    mediaFile.value = {
      url: templateChatStore.item.mediaLink,
      name: 'media',
      size: 0,
      type: 'image/jpeg',
      file: null,
    };
  }
};

const validateData = () => {
  let error = 0;
  let validation: any = {
    namaTemplate: {
      label: 'Nama Template',
      required: true,
      minLength: 3,
    },
    content: {
      label: 'Konten',
      required: true,
      minLength: 3,
    },
  };

  error += validateForm(
    validation,
    templateChatStore.item,
    templateChatStore.info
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

  let mediaLink: string | null = null;
  if (mediaFile.value) {
    if (!mediaFile.value.file) {
      mediaLink = mediaFile.value.url;
    } else {
      const uploadResponse = await templateChatStore.onUploadMedia(mediaFile.value.file);
      if (!uploadResponse.success) {
        loading.value = null;
        return;
      }
      mediaLink = uploadResponse.data;
    }
  }

  const payload = {
    ...templateChatStore.item,
    idWorkspace: idWorkspace,
    mediaLink: mediaLink,
  };

  const response = await templateChatStore.onStore(payload);
  if (response.success) {
    closeModal();
    emit('submited');
  }
  loading.value = null;
};

onMounted(() => {
  templateChatStore.onGetTemplateVariable();

  if (props.modal === 'edit') {
    getDetailData();
  }
});
</script>

<template>
  <Modal class="form-modal" size="medium" :visible="visible">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <plus class="m-8-right primary" v-if="modal === 'add'" />
        <squareEditOutline class="m-8-right primary" v-else />
        <span class="fw-bold"
          >{{ modal === 'add' ? 'Tambah' : 'Ubah' }} Template Chat</span
        >
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <InputCustom
          label="Nama Template"
          field-id="nama-template"
          field-name="nama-template"
          required
          v-model="templateChatStore.item.namaTemplate"
          :message-type="templateChatStore.info.namaTemplate.type"
          :message="templateChatStore.info.namaTemplate.message"
          placeholder="Nama Template" />
        <TextAreaCustom
          custom-class="h-min-100 m-8-top"
          label="Konten Template"
          field-id="content"
          field-name="content"
          required
          v-model="templateChatStore.item.content"
          :message-type="templateChatStore.info.content.type"
          :message="templateChatStore.info.content.message"
          placeholder="Tulis pesan..." />
        <FileUpload
          class="m-8-top"
          label="Media"
          field-id="media-upload"
          :file="mediaFile || {}"
          :width="240"
          :height="140"
          :size="5242880"
          accepted-files=".jpg, .jpeg, .png, .gif, .mp4"
          @on-upload="mediaFile = $event"
          @on-reset="mediaFile = null" />
        <p class="fw-bold m-8-top">Variabel yang tersedia</p>
        <div
          class="chat-variable-group d-flex flex-wrap-wrap gap-8 m-8-top justify-content-start">
          <ButtonCustom
            class="chat-variable-item"
            v-for="(item, index) in templateChatStore.variables"
            type="outline"
            color="primary"
            :key="index"
            @click="templateChatStore.item.content += ` ${item.value} `">
            <span>{{ item.name }}</span>
          </ButtonCustom>
        </div>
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
