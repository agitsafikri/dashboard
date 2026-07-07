<script setup lang="ts">
const emit = defineEmits<{ (e: 'back'): void }>()
const router = useRouter()
const store = useCampaignStore()

const DELAY_PER_MSG_MS = 1500

const recipientCount = computed(() => {
  const s = store.draft.summary
  if (!s) return 0
  if (store.draft.targetType === 'ALL_VALID') return s.totalValid
  if (store.draft.targetType === 'EXISTING_ONLY') return s.existingContact
  return s.newContact
})

const estimatedDuration = computed(() => {
  const totalMs = recipientCount.value * DELAY_PER_MSG_MS
  const totalSec = Math.ceil(totalMs / 1000)
  if (totalSec < 60) return `± ${totalSec} detik`
  const minutes = Math.ceil(totalSec / 60)
  if (minutes < 60) return `± ${minutes} menit`
  const hours = (minutes / 60).toFixed(1)
  return `± ${hours} jam`
})

const messagePreview = computed(() => {
  const content = store.draft.content || ''
  return content
    .replace(/\{\{name\}\}/g, 'Nama Contoh')
    .replace(/\{\{phone\}\}/g, '08123456789')
})

const targetLabel: Record<string, string> = {
  ALL_VALID: 'Semua Valid (Existing + New)',
  EXISTING_ONLY: 'Hanya Kontak Existing',
  NEW_ONLY: 'Hanya Kontak Baru',
}

const submitting = ref(false)

const createAndStart = async () => {
  submitting.value = true
  const id = await store.createCampaign()
  if (!id) { submitting.value = false; return }
  await store.startCampaign(id)
  store.resetDraft()
  submitting.value = false
  router.push({ name: 'campaign-detail', params: { id } })
}

const saveDraft = async () => {
  submitting.value = true
  const id = await store.createCampaign()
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
        <td style="padding: 6px 0;">{{ store.draft.messageSource === 'TEMPLATE' ? 'Template' : 'Custom' }}</td>
      </tr>
    </table>

    <div v-if="store.draft.messageSource === 'CUSTOM' && store.draft.content" class="m-16-bottom">
      <p class="fw-bold m-8-bottom">Preview Pesan</p>
      <div style="background: #f8f9fa; border-radius: 8px; padding: 12px; white-space: pre-wrap; font-size: 14px;">{{ messagePreview }}</div>
    </div>
    <div v-else-if="store.draft.messageSource === 'TEMPLATE' && store.draft.templateId" class="m-16-bottom">
      <p class="secondary-color" style="font-size: 13px;">Template dipilih. Preview konten tersedia di detail campaign.</p>
    </div>

    <div class="d-flex justify-content-between m-16-top flex-wrap-wrap gap-8">
      <ButtonCustom type="outline" color="secondary" :disabled="submitting" @click="emit('back')">
        <span>Kembali</span>
      </ButtonCustom>
      <div class="d-flex gap-8 flex-wrap-wrap">
        <ButtonCustom type="outline" color="primary" :loading="submitting" :disabled="submitting" @click="saveDraft">
          <span>Simpan sebagai Draft</span>
        </ButtonCustom>
        <ButtonCustom color="primary" :loading="submitting" :disabled="submitting" @click="createAndStart">
          <span>Buat &amp; Start</span>
        </ButtonCustom>
      </div>
    </div>
  </div>
</template>
