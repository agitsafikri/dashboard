<script setup lang="ts">
import { formatDateTime } from '~/functions/moment'
import type { CampaignDetail, CampaignProgress } from '~/modules/campaign/types'
import {
  isEverpro,
  pauseBannerOf,
  categoryBadgeOf,
  OFFICIAL_TEMPLATE_PATH,
} from '~/modules/campaign/utils/everproBlast'

const props = defineProps<{
  progress: CampaignProgress | null
  detail: CampaignDetail | null
}>()

const everpro = computed(() => isEverpro(props.detail?.provider))
const categoryBadge = computed(() => categoryBadgeOf(props.detail?.templateCategory))
const pauseBanner = computed(() =>
  pauseBannerOf(
    props.progress?.status ?? props.detail?.status,
    props.progress?.pauseReason ?? props.detail?.pauseReason
  )
)

const targetLabel: Record<string, string> = {
  ALL_VALID: 'Semua Valid (Existing + New)',
  EXISTING_ONLY: 'Hanya Kontak Existing',
  NEW_ONLY: 'Hanya Kontak Baru',
}
const sourceLabel: Record<string, string> = {
  TEMPLATE: 'Template',
  CUSTOM: 'Custom',
  OFFICIAL: 'Template Official',
}

const progressPercent = computed(() => props.progress?.percentage ?? 0)

const mediaType = computed<'image' | 'video' | 'other' | null>(() => {
  const link = props.detail?.mediaLink
  if (!link) return null
  const url = link.split('?')[0].toLowerCase()
  if (/\.(jpg|jpeg|png|gif|webp|bmp|svg)$/.test(url)) return 'image'
  if (/\.(mp4|webm|mov|ogg)$/.test(url)) return 'video'
  return 'other'
})
</script>

<template>
  <div v-if="progress && detail">
    <!-- Banner jeda (Everpro) -->
    <div
      v-if="pauseBanner"
      class="p-16 m-16-bottom"
      :style="{ background: pauseBanner.type === 'danger' ? '#fdecea' : '#fff8e1', borderRadius: '8px' }"
      role="alert"
      data-test="pause-banner">
      <p class="fw-bold">{{ pauseBanner.text }}</p>
      <router-link v-if="pauseBanner.link" :to="OFFICIAL_TEMPLATE_PATH" class="primary-color">
        Buka Template Official
      </router-link>
    </div>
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
        <tr v-if="everpro">
          <td style="padding: 6px 0; color: #6c757d;">Template</td>
          <td style="padding: 6px 0;" data-test="detail-template">
            {{ detail.templateName || '-' }}
            <ChipCustom v-if="categoryBadge" :text="categoryBadge.text" :type="categoryBadge.type" />
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #6c757d;">Target</td>
          <td style="padding: 6px 0;">{{ targetLabel[detail.targetType] ?? detail.targetType }}</td>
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

    <!-- Isi pesan & media -->
    <div class="card p-16 m-16-top">
      <p class="fw-bold m-8-bottom">Isi Pesan</p>
      <p
        v-if="detail.messageContent"
        style="white-space: pre-wrap; word-break: break-word; line-height: 1.5;">
        {{ detail.messageContent }}
      </p>
      <p v-else-if="everpro" class="secondary-color">Isi pesan mengikuti template Official (lihat Template Official).</p>
      <p v-else class="secondary-color">Tidak ada isi pesan.</p>

      <template v-if="detail.mediaLink">
        <p class="fw-bold m-16-top m-8-bottom">Media</p>
        <img
          v-if="mediaType === 'image'"
          :src="detail.mediaLink"
          alt="Media campaign"
          style="max-width: 100%; max-height: 320px; border-radius: 8px; display: block;" />
        <video
          v-else-if="mediaType === 'video'"
          :src="detail.mediaLink"
          controls
          style="max-width: 100%; max-height: 320px; border-radius: 8px;" />
        <a v-else :href="detail.mediaLink" target="_blank" class="primary-color">Lihat Media</a>
      </template>
    </div>
  </div>
  <div v-else class="text-align-center p-24 secondary-color">Memuat ringkasan...</div>
</template>
