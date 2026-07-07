<script setup lang="ts">
import type { TargetType } from '~/modules/campaign/types'

const emit = defineEmits<{ (e: 'next'): void; (e: 'back'): void }>()
const store = useCampaignStore()

const targetOptions: { label: string; value: TargetType; getCount: () => number }[] = [
  {
    label: 'Semua Valid (Existing + New)',
    value: 'ALL_VALID',
    getCount: () => store.draft.summary?.totalValid ?? 0,
  },
  {
    label: 'Hanya Kontak Existing',
    value: 'EXISTING_ONLY',
    getCount: () => store.draft.summary?.existingContact ?? 0,
  },
  {
    label: 'Hanya Kontak Baru',
    value: 'NEW_ONLY',
    getCount: () => store.draft.summary?.newContact ?? 0,
  },
]

const selectedCount = computed(() => {
  const opt = targetOptions.find(o => o.value === store.draft.targetType)
  return opt ? opt.getCount() : 0
})

const canNext = computed(() => selectedCount.value > 0)
</script>

<template>
  <div class="card p-24" style="max-width: 600px; margin: 0 auto;">
    <p class="fw-bold fz-px-16 m-16-bottom">Pilih Target Kontak</p>

    <div v-for="opt in targetOptions" :key="opt.value" class="m-8-bottom">
      <div class="d-flex align-items-center gap-8 p-12" style="border: 1px solid #dee2e6; border-radius: 8px; cursor: pointer;"
           :style="store.draft.targetType === opt.value ? 'border-color: #0d6efd; background: #f0f4ff;' : ''"
           @click="store.draft.targetType = opt.value">
        <input type="radio" :checked="store.draft.targetType === opt.value" readonly />
        <div>
          <p class="fw-bold">{{ opt.label }}</p>
          <p class="secondary-color" style="font-size: 13px;">{{ opt.getCount() }} kontak</p>
        </div>
      </div>
    </div>

    <p v-if="!canNext" class="danger-color m-8-top" style="font-size: 13px;">
      Target yang dipilih tidak memiliki kontak.
    </p>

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
