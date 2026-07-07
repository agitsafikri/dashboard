<script setup lang="ts">
const router = useRouter()
const store = useCampaignStore()

const activeId = ref(1)
const steps = ['Upload', 'Analisis', 'Target', 'Pesan', 'Review']

const next = () => { if (activeId.value < 5) activeId.value++ }
const back = () => { if (activeId.value > 1) activeId.value-- }

onMounted(() => {
  store.resetDraft()
})
</script>

<template>
  <div>
    <StepperCustom :item="steps" :active-id="activeId" :with-borders="true" />
    <div class="m-24-top">
      <StepUpload v-if="activeId === 1" @next="next" />
      <StepAnalisis v-if="activeId === 2" @next="next" @back="back" />
      <StepTarget v-if="activeId === 3" @next="next" @back="back" />
      <StepPesan v-if="activeId === 4" @next="next" @back="back" />
      <StepReview v-if="activeId === 5" @back="back" />
    </div>
  </div>
</template>
