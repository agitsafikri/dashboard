<script setup lang="ts">
import fileUpload from 'icons/FileUpload.vue';
import trashCanOutline from 'icons/TrashCanOutline.vue';
import microsoftOffice from 'icons/MicrosoftOffice.vue';
import filePdfBox from 'icons/FilePdfBox.vue';
import fileCheck from 'icons/FileCheck.vue';
interface propsInterface {
  label?: string;
  error?: boolean;
  message?: string;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  withMessage?: boolean;
  messageType?: string | 'error' | 'info';
  required?: boolean;
  fieldId?: string;
  fieldName?: string;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  file: any;
  size: number;
  acceptedFiles: string;
}

const props = withDefaults(defineProps<propsInterface>(), {
  error: false,
  withMessage: true,
  loading: false,
  min: 0,
  max: 0,
  required: false,
  fieldId: '',
  fieldName: '',
  width: 100,
  height: 100,
  size: 1000000,
  acceptedFiles: '.jpg, .jpeg, .pdf, .png, .doc, .docx, .xlsx',
});

const emits = defineEmits(['onUpload', 'onReset', 'onPreview', 'onDownload']);

const alertStore = useAlertStore();

const uploadFile = (event: any) => {
  const fileUpload = event.target.files[0];
  const fsize = fileUpload.size;
  if (fsize <= props.size) {
    const objectUrl = URL.createObjectURL(fileUpload);
    let file = {
      url: objectUrl,
      name: fileUpload.name,
      size: fsize,
      file: fileUpload,
      type: fileUpload.type,
    };
    emits('onUpload', file);
  } else {
    alertStore.setAlert(
      `File tidak boleh lebih dari ${props.size / 1000000} MB`,
      'danger'
    );
  }
};

const resetFile = () => {
  emits('onReset');
};

const previewFile = () => {
  emits('onPreview');
};

const downloadFile = () => {
  emits('onDownload');
};

const generateStyle = () => {
  let style: any = {
    width: `${props.width}px`,
    height: `${props.height}px`,
  };

  if (props.minWidth)
    style = {
      ...style,
      minWidth: `${props.minWidth}px`,
    };

  if (props.minHeight)
    style = {
      ...style,
      minHeight: `${props.minHeight}px`,
    };

  if (props.maxWidth)
    style = {
      ...style,
      maxWidth: `${props.maxWidth}px`,
    };

  if (props.maxHeight)
    style = {
      ...style,
      maxHeight: `${props.maxHeight}px`,
    };

  return style;
};
</script>

<template>
  <div class="input-group">
    <label v-if="label" :for="fieldId">
      {{ label }} <span class="danger" v-if="required">*</span>
    </label>
    <div class="file-input-wrap" :style="generateStyle()">
      <div class="skeleton w-p-100 h-p-100" v-if="loading" />
      <div
        class="w-p-100 h-p-100 d-flex align-items-center justify-content-center"
        v-else-if="file && Object.keys(file).length > 0">
        <img
          class="w-p-100 h-p-100"
          :src="file.url"
          alt=""
          v-if="file.type.includes('image/')"
          @click="previewFile" />
        <div
          class="w-p-100 h-p-100 d-flex flex-direction-column align-items-center justify-content-center"
          @click="downloadFile"
          v-else>
          <file-pdf-box class="primary" v-if="file.type.includes('pdf')" />
          <microsoft-office
            class="primary"
            v-else-if="
              file.type.includes(
                'application/vnd.openxmlformats-officedocument'
              )
            " />
          <file-check class="primary" v-else />
          <p class="fz-px-12 text-align-center m-4-top">
            {{ file.name || '' }}
          </p>
        </div>
        <!-- ikon hapus bukan elemen form, jadi tidak ikut mati oleh
             fieldset[disabled] maupun atribut disabled -->
        <div class="overlay" style="z-index: 1" v-if="!disabled">
          <trash-can-outline class="danger" @click="resetFile" />
        </div>
      </div>
      <div
        class="w-p-100 h-p-100 d-flex align-items-center justify-content-center flex-direction-column p-16"
        v-else>
        <file-upload class="secondary" />
        <p class="fz-px-12 text-align-center">{{ acceptedFiles }}</p>
        <p class="fz-px-12 text-align-center m-4-top">
          Max {{ size / 1000000 }} MB
        </p>
        <input
          :id="fieldId"
          :disabled="disabled"
          class="hide-input"
          type="file"
          :accept="acceptedFiles"
          :required="required"
          @change="uploadFile" />
      </div>
    </div>
    <span
      class="message"
      :class="{
        danger: messageType === 'error',
        info: messageType === 'info',
      }"
      v-if="withMessage && !loading">
      {{ message }}
    </span>
    <slot />
  </div>
</template>

<style lang="scss" scoped>
.file-input-wrap {
  max-width: 100%;
}
.overlay {
  position: absolute;
  bottom: 5px;
  height: 35px;
  width: 35px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  background-color: rgba($color: #f6f6f6, $alpha: 0.5);
  cursor: pointer;
  border: 2px solid rgba($color: #d42d2d, $alpha: 0.5);

  &:hover {
    background-color: rgba($color: #f6f6f6, $alpha: 1);
    border: 2px solid rgba($color: #d42d2d, $alpha: 1);
  }
}
</style>
