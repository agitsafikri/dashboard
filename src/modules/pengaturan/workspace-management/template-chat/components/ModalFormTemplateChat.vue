<script setup lang="ts">
import plus from 'icons/Plus.vue';
import squareEditOutline from 'icons/SquareEditOutline.vue';
import type { TemplateMediaItem } from '../types';
import {
  TEMPLATE_ACCEPT,
  TEMPLATE_MAX_FILE_BYTES,
  TEMPLATE_MAX_IMAGES,
  TEMPLATE_MIME,
} from '../types';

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
const route = useRoute();
const idWorkspace = props.workspaceId || (route.params.id as string);

/** MultipleFileUpload menyisakan slot kosong `{}` saat tombol + ditekan */
const filledMedia = computed(() =>
  (templateChatStore.item.fileMedia ?? []).filter((m: any) => m && m.url)
);

const closeModal = () => {
  emit('close');
  templateChatStore.resetInfo();
};

const getDetailData = async () => {
  await templateChatStore.onDetail(templateChatStore.item.id!);
};

/** Komponen hanya memvalidasi ukuran, tipe file dicek di sini. */
const onMediaChange = (list: TemplateMediaItem[]) => {
  const valid = list.filter(
    (m: any) => !m?.file || TEMPLATE_MIME.includes(m.file.type)
  );

  if (valid.length !== list.length) {
    alertStore.setAlert('Format gambar harus JPG, PNG, atau WEBP', 'danger');
  }

  templateChatStore.item.fileMedia = valid;
};

/**
 * Gambar lama (tanpa `file`) dipakai apa adanya, gambar baru diunggah berurutan.
 * Satu gagal → batalkan simpan (null) agar template tidak berubah sebagian.
 */
const resolveMediaLinks = async (): Promise<string[] | null> => {
  const urls: string[] = [];

  for (const item of filledMedia.value as TemplateMediaItem[]) {
    if (!item.file) {
      urls.push(item.url);
      continue;
    }

    const res = await templateChatStore.onUploadMedia(item.file);
    if (!res?.success || !res.data) return null;

    // tandai sudah terunggah supaya retry tidak mengunggah ulang
    item.url = res.data as string;
    item.file = null;
    urls.push(res.data as string);
  }

  return urls;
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

  const mediaLinks = await resolveMediaLinks();
  if (mediaLinks === null) {
    alertStore.setAlert(
      'Gagal mengunggah gambar. Template belum disimpan, silahkan coba lagi.',
      'danger'
    );
    loading.value = null;
    return;
  }

  // payload eksplisit: fileMedia & kategori tidak boleh ikut terkirim
  const payload = {
    id: templateChatStore.item.id,
    idWorkspace: idWorkspace,
    namaTemplate: templateChatStore.item.namaTemplate,
    content: templateChatStore.item.content,
    mediaLinks: mediaLinks,
    // backend lama hanya membaca mediaLink
    mediaLink: mediaLinks[0] ?? null,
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
        <MultipleFileUpload
          class="m-8-top"
          label="Gambar Template"
          field-id="media-upload"
          :files="templateChatStore.item.fileMedia"
          :width="100"
          :height="100"
          :size="TEMPLATE_MAX_FILE_BYTES"
          :max-files="TEMPLATE_MAX_IMAGES"
          :accepted-files="TEMPLATE_ACCEPT"
          :disabled="loading === 'submit-data'"
          :message-type="templateChatStore.info.fileMedia.type"
          :message="templateChatStore.info.fileMedia.message"
          @on-upload="onMediaChange" />
        <p class="fz-px-12 neutral-500">
          {{ filledMedia.length }}/{{ TEMPLATE_MAX_IMAGES }} gambar · dikirim ke
          customer sesuai urutan yang tampil
        </p>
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
