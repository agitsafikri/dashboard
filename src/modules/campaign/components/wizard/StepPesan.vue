<script setup lang="ts">
import {
  stepPesanLayout,
  canNextPesan,
  templateOptionsOf,
  hasEligibleTemplate,
  showMappingLink,
  renderTemplatePreview,
  variableLabelsOf,
  categoryBadgeOf,
  EVERPRO_HELP_TEXT,
  EMPTY_TEMPLATES_TEXT,
  OFFICIAL_TEMPLATE_PATH,
} from '~/modules/campaign/utils/everproBlast'

const emit = defineEmits<{ (e: 'next'): void; (e: 'back'): void }>()
const store = useCampaignStore()
const authStore = useAuthStore()

const provider = computed(() => authStore.user.activeWorkspace?.whatsappProvider)
const layout = computed(() => stepPesanLayout(provider.value))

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

// --- Everpro: template Official
const options = computed(() => templateOptionsOf(store.officialTemplates))
const selectedTemplate = computed(() =>
  store.officialTemplates.find((t) => t.id === store.draft.everproTemplateId) ?? null
)
const previewText = computed(() => renderTemplatePreview(selectedTemplate.value))
const variableLabels = computed(() => variableLabelsOf(selectedTemplate.value))
const categoryBadge = computed(() => categoryBadgeOf(selectedTemplate.value?.category))
const noEligible = computed(
  () => store.officialLoaded && !hasEligibleTemplate(store.officialTemplates)
)
const linkVisible = computed(
  () => store.officialLoaded && showMappingLink(store.officialTemplates)
)

const canNext = computed(() =>
  canNextPesan(provider.value, store.draft, store.officialTemplates)
)

onMounted(() => {
  if (layout.value.officialPicker) {
    store.draft.messageSource = 'OFFICIAL'
    store.fetchOfficialTemplates()
  } else {
    store.fetchTemplateOptions()
  }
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

    <!-- Everpro: hanya template Official -->
    <div v-if="layout.officialPicker" class="m-16-top" data-test="official-picker">
      <p class="secondary-color m-8-bottom" style="font-size: 13px;" data-test="everpro-help">
        {{ EVERPRO_HELP_TEXT }}
      </p>

      <div
        v-if="noEligible"
        class="p-16 m-8-bottom"
        style="background: #fff8e1; border-radius: 8px;"
        data-test="official-empty">
        <p>{{ EMPTY_TEMPLATES_TEXT }}</p>
        <router-link :to="OFFICIAL_TEMPLATE_PATH" class="primary-color" target="_blank">
          Buka halaman Template Official
        </router-link>
      </div>

      <SelectCustom
        label="Template Official"
        :list="options"
        :selected="store.draft.everproTemplateId"
        :loading="!store.officialLoaded"
        placeholder="Pilih template Official..."
        is-search
        @select="store.draft.everproTemplateId = $event.value" />

      <p
        v-if="linkVisible && !noEligible"
        class="m-8-top"
        style="font-size: 13px;"
        data-test="official-link">
        Template nonaktif perlu diatur dulu —
        <router-link :to="OFFICIAL_TEMPLATE_PATH" class="primary-color" target="_blank">
          buka Template Official
        </router-link>
      </p>

      <div v-if="selectedTemplate" class="m-16-top" data-test="official-detail">
        <div class="d-flex align-items-center gap-8 m-8-bottom">
          <p class="fw-bold">Pratinjau Template</p>
          <ChipCustom v-if="categoryBadge" :text="categoryBadge.text" :type="categoryBadge.type" />
        </div>
        <div
          style="background: #f8f9fa; border-radius: 8px; padding: 12px; white-space: pre-wrap; font-size: 14px;"
          data-test="official-body">{{ previewText }}</div>
        <div class="m-8-top" data-test="official-variables">
          <p class="fw-bold m-4-bottom" style="font-size: 13px;">Variabel</p>
          <p v-if="variableLabels.length === 0" class="secondary-color" style="font-size: 13px;">
            Tanpa variabel
          </p>
          <div v-else class="d-flex gap-8 flex-wrap-wrap">
            <ChipCustom v-for="(l, i) in variableLabels" :key="i" :text="`{{${i + 1}}} = ${l}`" type="info" />
          </div>
        </div>
      </div>
    </div>

    <template v-else>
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
    </template>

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
