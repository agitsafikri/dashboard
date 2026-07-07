<script setup lang="ts">
import { campaignChip } from '~/modules/campaign/utils/statusColor'
import { formatDateTime } from '~/functions/moment'
import type { CampaignDetail, CampaignProgress } from '~/modules/campaign/types'

const props = defineProps<{
  progress: CampaignProgress | null
  detail: CampaignDetail | null
}>()

const targetLabel: Record<string, string> = {
  ALL_VALID: 'Semua Valid (Existing + New)',
  EXISTING_ONLY: 'Hanya Kontak Existing',
  NEW_ONLY: 'Hanya Kontak Baru',
}
const sourceLabel: Record<string, string> = {
  TEMPLATE: 'Template',
  CUSTOM: 'Custom',
}

const progressPercent = computed(() => props.progress?.percentage ?? 0)
</script>

<template>
  <div v-if="progress && detail">
    <!-- Progress bar -->
    <div class="card p-16 m-16-bottom">
      <div class="d-flex align-items-center justify-content-between m-8-bottom">
        <p class="fw-bold">Progress Pengiriman</p>
        <p class="fw-bold primary-color">{{ progressPercent }}%</p>
      </div>
      <div style="background: #e9ecef; border-radius: 4px; height: 12px; overflow: hidden;">
        <div
          :style="{ width: progressPercent + '%', background: '#0d6efd', height: '100%', transition: 'width 0.4s ease', borderRadius: '4px' }">
        </div>
      </div>
    </div>

    <!-- Breakdown cards -->
    <div class="d-flex flex-wrap-wrap gap-8 m-16-bottom">
      <BaseHighlightCard title="Total" :value="progress.total" value-color="primary" />
      <BaseHighlightCard title="Menunggu" :value="progress.waiting" value-color="secondary" />
      <BaseHighlightCard title="Mengirim" :value="progress.sending" value-color="primary" />
      <BaseHighlightCard title="Berhasil" :value="progress.success" value-color="success" />
      <BaseHighlightCard title="Gagal" :value="progress.failed" value-color="danger" />
      <BaseHighlightCard title="Dibalas" :value="progress.replied" value-color="success" />
      <BaseHighlightCard title="Dilewati" :value="progress.skipped" value-color="secondary" />
    </div>

    <!-- Info detail -->
    <div class="card p-16">
      <p class="fw-bold m-8-bottom">Informasi Campaign</p>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 6px 0; color: #6c757d; width: 160px;">Sumber Pesan</td>
          <td style="padding: 6px 0;">{{ sourceLabel[detail.messageSource] ?? detail.messageSource }}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #6c757d;">Target</td>
          <td style="padding: 6px 0;">{{ targetLabel[detail.targetType] ?? detail.targetType }}</td>
        </tr>
        <tr v-if="detail.mediaLink">
          <td style="padding: 6px 0; color: #6c757d;">Media</td>
          <td style="padding: 6px 0;">
            <a :href="detail.mediaLink" target="_blank" class="primary-color">Lihat Media</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #6c757d;">Dibuat</td>
          <td style="padding: 6px 0;">{{ detail.createdAt ? formatDateTime(detail.createdAt) : '-' }}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #6c757d;">Dimulai</td>
          <td style="padding: 6px 0;">{{ detail.startedAt ? formatDateTime(detail.startedAt) : '-' }}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #6c757d;">Selesai</td>
          <td style="padding: 6px 0;">{{ detail.finishedAt ? formatDateTime(detail.finishedAt) : '-' }}</td>
        </tr>
      </table>
    </div>
  </div>
  <div v-else class="text-align-center p-24 secondary-color">Memuat ringkasan...</div>
</template>
