<script setup lang="ts">
import { campaignChip } from '~/modules/campaign/utils/statusColor'
import type { CampaignDetail } from '~/modules/campaign/types'
import downloadOutline from 'icons/DownloadOutline.vue'
import { retryNeedsAmbiguousConfirm, AMBIGUOUS_CONFIRM_TEXT } from '~/modules/campaign/utils/everproBlast'

const props = defineProps<{ campaign: CampaignDetail }>()
const emit = defineEmits<{ (e: 'changed'): void }>()

const store = useCampaignStore()

type ModalType = 'cancel' | 'retry' | null
const modal = ref<ModalType>(null)
const loading = ref(false)

const TERMINAL = new Set(['FINISHED', 'CANCELLED', 'FAILED'])
const isTerminal = computed(() => TERMINAL.has(props.campaign.status))
const canStart   = computed(() => props.campaign.status === 'DRAFT')
const canPause   = computed(() => props.campaign.status === 'RUNNING')
const canResume  = computed(() => props.campaign.status === 'PAUSED')
const canCancel  = computed(() => ['DRAFT', 'QUEUED', 'RUNNING', 'PAUSED'].includes(props.campaign.status))
const canRetry   = computed(() => isTerminal.value && (store.progress?.failed ?? 0) > 0)

const onStart = async () => {
  await store.startCampaign(props.campaign.id)
  emit('changed')
}
const onPause = async () => {
  await store.pauseCampaign(props.campaign.id)
  emit('changed')
}
const onResume = async () => {
  await store.resumeCampaign(props.campaign.id)
  emit('changed')
}
const onConfirmCancel = async () => {
  loading.value = true
  await store.cancelCampaign(props.campaign.id)
  loading.value = false
  modal.value = null
  emit('changed')
}
const onConfirmRetry = async () => {
  loading.value = true
  await store.retryAllFailed(props.campaign.id)
  loading.value = false
  modal.value = null
  emit('changed')
}
const onDownloadReport = () => {
  store.downloadReport(props.campaign.id, props.campaign.name)
}
</script>

<template>
  <div class="d-flex gap-8 flex-wrap-wrap">
    <ButtonCustom v-if="canStart" color="primary" :loading="store.actionLoading" :disabled="store.actionLoading" @click="onStart">
      <span>Start</span>
    </ButtonCustom>
    <ButtonCustom v-if="canPause" color="primary" :loading="store.actionLoading" :disabled="store.actionLoading" @click="onPause">
      <span>Pause</span>
    </ButtonCustom>
    <ButtonCustom v-if="canResume" color="primary" :loading="store.actionLoading" :disabled="store.actionLoading" @click="onResume">
      <span>Resume</span>
    </ButtonCustom>
    <ButtonCustom v-if="canCancel" type="outline" color="danger" :disabled="store.actionLoading" @click="modal = 'cancel'">
      <span>Batalkan</span>
    </ButtonCustom>
    <ButtonCustom v-if="canRetry" type="outline" color="primary" :disabled="store.actionLoading" @click="modal = 'retry'">
      <span>Retry Gagal</span>
    </ButtonCustom>
    <ButtonCustom type="outline" color="primary" @click="onDownloadReport">
      <download-outline />
      <span class="m-4-left">Unduh Report</span>
    </ButtonCustom>
  </div>

  <!-- Cancel confirm -->
  <ConfirmModal
    title="Batalkan Campaign"
    action="Batalkan"
    action-verb="membatalkan"
    next-status="dibatalkan"
    :variable="campaign.name"
    :visible="modal === 'cancel'"
    :loading="loading"
    :show-tooltip="true"
    @close-modal="modal = null"
    @on-action="onConfirmCancel" />

  <!-- Retry confirm -->
  <ConfirmModal
    title="Retry Pesan Gagal"
    action="Retry"
    action-verb="me-retry semua pesan gagal pada"
    next-status="di-retry"
    :variable="campaign.name"
    :visible="modal === 'retry'"
    :loading="loading"
    :show-tooltip="!retryNeedsAmbiguousConfirm(campaign.provider)"
    @close-modal="modal = null"
    @on-action="onConfirmRetry">
    <template #tooltip>
      <span data-test="ambiguous-confirm">{{ AMBIGUOUS_CONFIRM_TEXT }}</span>
    </template>
  </ConfirmModal>
</template>
