<script setup lang="ts">
import {
  isEverpro,
  canSubmitReview,
  estimateDurationText,
  renderTemplatePreview,
  categoryBadgeOf,
  COST_ACK_LABEL,
  EVERPRO_HELP_TEXT,
} from '~/modules/campaign/utils/everproBlast'

const emit = defineEmits<{ (e: 'back'): void }>()
const router = useRouter()
const store = useCampaignStore()
const authStore = useAuthStore()

const DELAY_PER_MSG_MS = 1500

const everpro = computed(() => isEverpro(authStore.user.activeWorkspace?.whatsappProvider))
const costAck = ref(false)

const recipientCount = computed(() => {
  const s = store.draft.summary
  if (!s) return 0
  if (store.draft.targetType === 'ALL_VALID') return s.totalValid
  if (store.draft.targetType === 'EXISTING_ONLY') return s.existingContact
  return s.newContact
})

// maxPerMinute baru diketahui BE setelah campaign dibuat (GET /review); sebelum itu pakai perkiraan dasar.
const estimatedDuration = computed(() =>
  estimateDurationText(recipientCount.value, null, DELAY_PER_MSG_MS)
)

const messagePreview = computed(() => {
  const content = store.draft.content || ''
  return content
    .replace(/\{\{name\}\}/g, 'Nama Contoh')
    .replace(/\{\{phone\}\}/g, '08123456789')
})

const selectedTemplate = computed(() =>
  store.officialTemplates.find((t) => t.id === store.draft.everproTemplateId) ?? null
)
const officialPreview = computed(() => renderTemplatePreview(selectedTemplate.value))
const categoryBadge = computed(() => categoryBadgeOf(selectedTemplate.value?.category))

const targetLabel: Record<string, string> = {
  ALL_VALID: 'Semua Valid (Existing + New)',
  EXISTING_ONLY: 'Hanya Kontak Existing',
  NEW_ONLY: 'Hanya Kontak Baru',
}

const submitting = ref(false)
const canSubmit = computed(() =>
  canSubmitReview(authStore.user.activeWorkspace?.whatsappProvider, costAck.value, submitting.value)
)

const createAndStart = async () => {
  if (!canSubmit.value) return
  submitting.value = true
  const id = await store.createCampaign(costAck.value)
  if (!id) { submitting.value = false; return }
  await store.startCampaign(id)
  store.resetDraft()
  submitting.value = false
  router.push({ name: 'campaign-detail', params: { id } })
}

const saveDraft = async () => {
  if (!canSubmit.value) return
  submitting.value = true
  const id = await store.createCampaign(costAck.value)
  if (!id) { submitting.value = false; return }
  store.resetDraft()
  submitting.value = false
  router.push({ name: 'campaign-detail', params: { id } })
}
</script>

<template>
  <div class="card p-24" style="max-width: 640px; margin: 0 auto;">
    <p class="fw-bold fz-px-16 m-16-bottom">Review Campaign</p>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
      <tr>
        <td style="padding: 6px 0; color: #6c757d; width: 160px;">Nama</td>
        <td style="padding: 6px 0; font-weight: 600;">{{ store.draft.name }}</td>
      </tr>
      <tr>
        <td style="padding: 6px 0; color: #6c757d;">Target</td>
        <td style="padding: 6px 0;">{{ targetLabel[store.draft.targetType] }}</td>
      </tr>
      <tr>
        <td style="padding: 6px 0; color: #6c757d;">Jumlah Recipient</td>
        <td style="padding: 6px 0; font-weight: 600;">{{ recipientCount }} kontak</td>
      </tr>
      <tr>
        <td style="padding: 6px 0; color: #6c757d;">Estimasi Durasi</td>
        <td style="padding: 6px 0;">{{ estimatedDuration }}</td>
      </tr>
      <tr>
        <td style="padding: 6px 0; color: #6c757d;">Sumber Pesan</td>
        <td v-if="everpro" style="padding: 6px 0;">
          Template Official
          <template v-if="selectedTemplate">
            — {{ selectedTemplate.name }}
            <ChipCustom v-if="categoryBadge" :text="categoryBadge.text" :type="categoryBadge.type" />
          </template>
        </td>
        <td v-else style="padding: 6px 0;">{{ store.draft.messageSource === 'TEMPLATE' ? 'Template' : 'Custom' }}</td>
      </tr>
    </table>

    <!-- Everpro -->
    <template v-if="everpro">
      <div v-if="selectedTemplate" class="m-16-bottom" data-test="review-official-preview">
        <p class="fw-bold m-8-bottom">Preview Pesan</p>
        <div style="background: #f8f9fa; border-radius: 8px; padding: 12px; white-space: pre-wrap; font-size: 14px;">{{ officialPreview }}</div>
        <p class="secondary-color m-8-top" style="font-size: 12px;">
          Contoh dengan data sampel. Penerima tanpa nama dilewati bila template memakai variabel Nama kontak.
        </p>
      </div>
      <p class="secondary-color m-8-bottom" style="font-size: 13px;">{{ EVERPRO_HELP_TEXT }}</p>

      <label
        class="d-flex align-items-center gap-8 cursor-pointer m-8-bottom p-12"
        style="background: #fff8e1; border-radius: 8px;"
        data-test="cost-ack">
        <input id="campaign-cost-ack" v-model="costAck" type="checkbox" :disabled="submitting" />
        <span>{{ COST_ACK_LABEL }}</span>
      </label>

      <div
        v-if="store.createError"
        class="p-12 m-8-bottom"
        style="background: #fdecea; color: #b42318; border-radius: 8px;"
        role="alert"
        data-test="create-error">
        {{ store.createError }}
      </div>
    </template>

    <template v-else>
      <div v-if="store.draft.messageSource === 'CUSTOM' && store.draft.content" class="m-16-bottom">
        <p class="fw-bold m-8-bottom">Preview Pesan</p>
        <div style="background: #f8f9fa; border-radius: 8px; padding: 12px; white-space: pre-wrap; font-size: 14px;">{{ messagePreview }}</div>
      </div>
      <div v-else-if="store.draft.messageSource === 'TEMPLATE' && store.draft.templateId" class="m-16-bottom">
        <p class="secondary-color" style="font-size: 13px;">Template dipilih. Preview konten tersedia di detail campaign.</p>
      </div>
    </template>

    <div class="d-flex justify-content-between m-16-top flex-wrap-wrap gap-8">
      <ButtonCustom type="outline" color="secondary" :disabled="submitting" @click="emit('back')">
        <span>Kembali</span>
      </ButtonCustom>
      <div class="d-flex gap-8 flex-wrap-wrap">
        <ButtonCustom type="outline" color="primary" :loading="submitting" :disabled="!canSubmit" @click="saveDraft">
          <span>Simpan sebagai Draft</span>
        </ButtonCustom>
        <ButtonCustom color="primary" :loading="submitting" :disabled="!canSubmit" @click="createAndStart">
          <span>Buat &amp; Start</span>
        </ButtonCustom>
      </div>
    </div>
  </div>
</template>
