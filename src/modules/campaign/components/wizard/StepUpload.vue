<script setup lang="ts">
const emit = defineEmits<{ (e: 'next'): void }>()
const store = useCampaignStore()

const uploadError = ref('')
const uploading = ref(false)
const fileData = ref<any>(null)

const validateFile = (file: File): string => {
  if (!/\.(xlsx|xls)$/i.test(file.name)) return 'File harus berformat .xlsx atau .xls'
  if (file.size > 2 * 1024 * 1024) return 'Ukuran file maksimal 2 MB'
  return ''
}

const onFileSelected = async (f: any) => {
  fileData.value = f
  const file: File = f.file
  uploadError.value = ''
  const err = validateFile(file)
  if (err) { uploadError.value = err; return }
  uploading.value = true
  const res = await store.uploadImport(file)
  uploading.value = false
  if (res?.success) {
    emit('next')
  }
}

const onReset = () => {
  fileData.value = null
  uploadError.value = ''
}
</script>

<template>
  <div class="card p-24" style="max-width: 600px; margin: 0 auto;">
    <p class="fw-bold fz-px-16 m-16-bottom">Upload File Kontak</p>
    <p class="secondary-color m-8-bottom">Upload file Excel (.xlsx/.xls) berisi daftar kontak. Maks 2 MB.</p>
    <p class="secondary-color m-16-bottom" style="font-size: 13px;">Kolom wajib: <strong>phone_number</strong>, <strong>name</strong></p>

    <ButtonCustom type="outline" color="primary" class="m-8-bottom" @click="store.downloadTemplate()">
      <span>Unduh Template Excel</span>
    </ButtonCustom>

    <FileUpload
      label="File Kontak"
      field-id="campaign-upload"
      :file="fileData || {}"
      :width="400"
      :height="120"
      :size="2097152"
      accepted-files=".xlsx,.xls"
      :error="!!uploadError"
      :message="uploadError"
      :loading="uploading"
      @on-upload="onFileSelected"
      @on-reset="onReset" />

    <p v-if="uploadError" class="danger-color m-8-top">{{ uploadError }}</p>
    <p v-if="uploading" class="secondary-color m-8-top">Mengunggah file...</p>
  </div>
</template>
