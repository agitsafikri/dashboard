<script setup lang="ts">
import type { MessageSource } from '~/modules/campaign/types'

const emit = defineEmits<{ (e: 'next'): void; (e: 'back'): void }>()
const store = useCampaignStore()

const mediaFile = ref<any>(null)
const uploading = ref(false)

const placeholders = [
  { label: '{{name}}', value: '{{name}}' },
  { label: '{{phone}}', value: '{{phone}}' },
]

const insertPlaceholder = (val: string) => {
  store.draft.content += val
}

const onMediaUpload = async (f: any) => {
  mediaFile.value = f
  if (!f.file) { store.draft.mediaLink = f.url; return }
  uploading.value = true
  const url = await store.uploadMedia(f.file)
  uploading.value = false
  if (url) store.draft.mediaLink = url
}

const onMediaReset = () => {
  mediaFile.value = null
  store.draft.mediaLink = null
}

const canNext = computed(() => {
  if (!store.draft.name.trim()) return false
  if (store.draft.messageSource === 'TEMPLATE') return !!store.draft.templateId
  return store.draft.content.trim().length > 0
})

onMounted(() => {
  store.fetchTemplateOptions()
})
</script>

<template>
  <div class="card p-24" style="max-width: 640px; margin: 0 auto;">
    <p class="fw-bold fz-px-16 m-16-bottom">Sumber Pesan</p>

    <InputCustom
      label="Nama Campaign"
      field-id="campaign-name"
      required
      v-model="store.draft.name"
      placeholder="Nama campaign..." />

    <div class="m-16-top m-16-bottom">
      <p class="fw-bold m-8-bottom">Sumber Pesan</p>
      <div class="d-flex gap-16">
        <div class="d-flex align-items-center gap-8 cursor-pointer" @click="store.draft.messageSource = 'TEMPLATE'">
          <input type="radio" :checked="store.draft.messageSource === 'TEMPLATE'" readonly />
          <span>Template</span>
        </div>
        <div class="d-flex align-items-center gap-8 cursor-pointer" @click="store.draft.messageSource = 'CUSTOM'">
          <input type="radio" :checked="store.draft.messageSource === 'CUSTOM'" readonly />
          <span>Custom</span>
        </div>
      </div>
    </div>

    <!-- Template mode -->
    <div v-if="store.draft.messageSource === 'TEMPLATE'">
      <SelectCustom
        label="Pilih Template"
        :list="store.templateOptions"
        :selected="store.draft.templateId"
        placeholder="Pilih template pesan..."
        is-search
        @select="store.draft.templateId = $event.value" />
    </div>

    <!-- Custom mode -->
    <div v-else>
      <TextAreaCustom
        custom-class="h-min-100 m-8-top"
        label="Konten Pesan"
        field-id="campaign-content"
        required
        v-model="store.draft.content"
        placeholder="Tulis pesan..." />
      <div class="d-flex gap-8 m-8-top flex-wrap-wrap">
        <span class="secondary-color" style="font-size: 13px; align-self: center;">Sisipkan:</span>
        <ButtonCustom
          v-for="ph in placeholders"
          :key="ph.value"
          type="outline"
          color="primary"
          @click="insertPlaceholder(ph.value)">
          <span style="font-size: 12px;">{{ ph.label }}</span>
        </ButtonCustom>
      </div>
      <FileUpload
        class="m-16-top"
        label="Media (opsional)"
        field-id="campaign-media"
        :file="mediaFile || {}"
        :width="300"
        :height="140"
        :size="5242880"
        accepted-files=".jpg,.jpeg,.png,.gif,.mp4"
        :loading="uploading"
        @on-upload="onMediaUpload"
        @on-reset="onMediaReset" />
    </div>

    <div class="d-flex justify-content-between m-24-top">
      <ButtonCustom type="outline" color="secondary" @click="emit('back')">
        <span>Kembali</span>
      </ButtonCustom>
      <ButtonCustom color="primary" :disabled="!canNext" @click="emit('next')">
        <span>Lanjut</span>
      </ButtonCustom>
    </div>
  </div>
</template>
