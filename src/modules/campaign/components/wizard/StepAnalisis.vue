<script setup lang="ts">
const emit = defineEmits<{ (e: 'next'): void; (e: 'back'): void }>()
const store = useCampaignStore()

let pollInterval: number | undefined

const startPoll = () => {
  pollInterval = window.setInterval(async () => {
    const d = await store.pollImport()
    if (d?.status === 'ANALYZED' || d?.status === 'FAILED') {
      clearInterval(pollInterval)
      pollInterval = undefined
    }
  }, 1500)
}

const onAnalyzeAgain = async () => {
  store.importStatus = 'ANALYZING' as any
  await store.analyzeImport()
  if (store.importStatus !== 'ANALYZED') startPoll()
}

onMounted(() => {
  if (store.importStatus !== 'ANALYZED') startPoll()
})

onBeforeUnmount(() => {
  if (pollInterval) clearInterval(pollInterval)
})

const canNext = computed(() => store.importStatus === 'ANALYZED' && (store.draft.summary?.totalValid ?? 0) > 0)
</script>

<template>
  <div class="card p-24" style="max-width: 700px; margin: 0 auto;">
    <p class="fw-bold fz-px-16 m-16-bottom">Analisis Kontak</p>

    <div v-if="store.importStatus !== 'ANALYZED' && store.importStatus !== 'FAILED'" class="text-align-center p-24">
      <p class="secondary-color">Menganalisis kontak... <span v-if="store.draft.fileName">({{ store.draft.fileName }})</span></p>
    </div>

    <div v-else-if="store.importStatus === 'FAILED'" class="text-align-center p-24">
      <p class="danger-color m-8-bottom">Analisis gagal.</p>
      <ButtonCustom type="outline" color="primary" @click="onAnalyzeAgain">
        <span>Analisis Ulang</span>
      </ButtonCustom>
    </div>

    <div v-else-if="store.draft.summary">
      <div class="d-flex flex-wrap-wrap gap-8 m-16-bottom">
        <BaseHighlightCard title="Total Upload" :value="store.draft.summary.totalUpload" value-color="primary" />
        <BaseHighlightCard title="Valid" :value="store.draft.summary.totalValid" value-color="success" />
        <BaseHighlightCard title="Existing" :value="store.draft.summary.existingContact" value-color="primary" />
        <BaseHighlightCard title="Baru" :value="store.draft.summary.newContact" value-color="primary" />
        <BaseHighlightCard title="Invalid" :value="store.draft.summary.totalInvalid" value-color="danger" />
        <BaseHighlightCard title="Duplikat" :value="store.draft.summary.totalDuplicate" value-color="secondary" />
      </div>

      <p v-if="store.draft.summary.totalValid === 0" class="danger-color m-8-bottom">
        Tidak ada kontak valid. Periksa kembali file Anda.
      </p>

      <ButtonCustom type="outline" color="primary" class="m-8-bottom" @click="onAnalyzeAgain">
        <span>Analisis Ulang</span>
      </ButtonCustom>
    </div>

    <div class="d-flex justify-content-between m-16-top">
      <ButtonCustom type="outline" color="secondary" @click="emit('back')">
        <span>Kembali</span>
      </ButtonCustom>
      <ButtonCustom color="primary" :disabled="!canNext" @click="emit('next')">
        <span>Lanjut</span>
      </ButtonCustom>
    </div>
  </div>
</template>
