<script lang="ts" setup>
const props = withDefaults(defineProps<propsInterface>(), {
  error: false,
  errorMsg: 'Tidak boleh kosong',
  withError: true,
  type: 'ext',
  url: '',
  disabled: false,
  loading: false,
  onUpdated: false,
  height: 0,
  showImagePreview: false,
  showFileInfo: false,
  hasFile: false,
});
const emits = defineEmits(['onUpload', 'onReset']);
// const { uploadFile } = _uploadFile()
// import { imageRegex, pdfRegex } from '@/plugins/regex'
const alertStore = useAlertStore();
interface propsInterface {
  label?: String;
  error?: boolean;
  errorMsg?: string;
  name: string;
  withError?: boolean;
  height?: any;
  type?: string;
  url?: string;
  disabled?: boolean;
  loading?: boolean;
  onUpdated?: boolean;
  showImagePreview: boolean;
  showFileInfo: boolean;
  hasFile: boolean;
}
const initData = {
  url: '',
  name: '',
  size: '',
  file: '',
  description: '',
  created_by: '',
  type: '',
};
const data: any = reactive({
  file: {
    ...initData,
  },
});
onMounted(() => {
  if (props.url) {
    data.file.url = props.url;
    data.file.name = props.url.replace(/^.*[\\\/]/, '');
  }
});
watch(
  () => props.url,
  () => {
    if (props.url) {
      data.file.url = props.url;
      data.file.name = props.url.replace(/^.*[\\\/]/, '');
    } else {
      data.file = { ...initData };
    }
  },
  { immediate: true }
);

watch(
  () => props.hasFile,
  (hasFile) => {
    if (!hasFile) resetFile();
  }
);

async function importData(e: any) {
  const fileUpload = e.target.files[0];
  const fsize = fileUpload.size;
  if (fsize <= 2000000) {
    const objectUrl = URL.createObjectURL(fileUpload);
    data.file = {
      url: objectUrl,
      name: fileUpload.name,
      size: fsize,
      file: fileUpload,
      description: '',
      created_by: 'username',
      type: fileUpload.type,
    };
    emits('onUpload', data.file);
    // if (props.type === 'ext')
    //   const response = await store.uploadDataToServer(data.file)
    //   if (response.status === 1)
    //     emits('onUpload', response.data)
    // }
    // else {
    //   const response = await storeInt.uploadDataToServer(data.file)
    //   if (response.status === 1)
    //     emits('onUpload', response.data)
    // }
  } else {
    alertStore.setAlert('File tidak boleh lebih dari 2MB', 'error');
  }
}
function resetFile() {
  data.file = {
    ...initData,
  };
  emits('onReset', '');
}
</script>

<template>
  <div>
    <div class="fieldset-input">
      <div v-if="props.loading" class="text-loading w-max-200" />

      <legend v-else class="fw-bold fz-px-14">
        {{ props.label }} (.pdf, .jpg, .png | max: 2mb)
      </legend>

      <div v-if="props.loading" class="input-loading" />

      <div
        v-else-if="!data.file.url"
        class="border-detail d-flex align-items-center justify-content-center upload-button m-4-top"
        :class="`${props.height !== 0 ? `h-${props.height}` : ''}
          ${props.disabled ? 'bg-40-black' : ''}
          ${props.error ? 'error-btn' : ''}`">
        <img
          v-if="!props.error"
          class="m-8-right"
          src="@/images/icons/primary/upload.svg" />

        <img v-else class="m-8-right" src="@/images/icons/error/upload.svg" />

        <p
          class="fw-bold"
          :class="props.error ? 'color-danger' : 'color-primary'">
          Upload
        </p>

        <input
          :id="props.name"
          :disabled="disabled"
          autocomplete="off"
          class="hide-input"
          type="file"
          accept=".jpg, .jpeg, .pdf, .png, .doc, .docx, .xlsx"
          @change="importData($event)" />
      </div>

      <div
        v-else-if="props.name === 'profile_picture' && data.file.url"
        class="position-relative">
        <div
          class="position-absolute bg-white p-8 w-p-100 d-flex"
          style="top: 0">
          <img
            src="@/images/icons/error/delete.svg"
            class="cursor-pointer m-auto-left"
            @click.prevent="resetFile()" />
        </div>

        <div>
          <img class="w-p-100" :src="data.file.url" />
        </div>
      </div>

      <div
        v-else-if="props.showImagePreview && data.file.type.includes('image')"
        class="border-detail position-relative d-flex align-items-center justify-content-center m-4-top"
        :class="`${props.height !== 0 ? `h-${props.height}` : ''}`">
        <img
          class="obj-fit-contain w-p-100"
          :class="`${props.height !== 0 ? `h-${props.height}` : ''}`"
          :src="data.file.url" />

        <IconCustom
          icon="delete"
          :size="24"
          type="bold"
          color="error"
          class="cursor-pointer position-absolute position-bottom"
          @click="resetFile" />
      </div>

      <div
        v-else
        class="bg-secondary-dark radius-2 p-2-y p-16-x d-flex align-items-center m-4-top h-min-32"
        :class="`${props.height !== 0 ? `h-${props.height}` : ''}`">
        <p
          :class="` ${props.disabled ? 'color-secondary' : 'color-primary'}  fw-bold word-break-break-all`">
          {{ data.file.name }}
        </p>

        <p
          v-if="!props.disabled"
          class="m-auto-left square-16 cursor-pointer"
          @click.prevent="resetFile()">
          <img src="@/images/icons/error/delete.svg" />
        </p>
      </div>

      <div v-if="props.withError && !props.loading" class="m-4-left">
        <p class="color-danger" :class="props.error ? '' : 'opacity-0'">
          {{ props.errorMsg }}
        </p>
      </div>

      <div v-if="props.showFileInfo && data.file.file" class="txt-align-center">
        <p class="fw-700">
          {{ data.file.file.name }}
        </p>

        <p>{{ data.file.size / 1000 }} kb</p>
      </div>
    </div>
  </div>
</template>
