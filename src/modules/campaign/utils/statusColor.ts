import type { CampaignStatus, MessageStatus } from '../types'

export const campaignChip = (s: CampaignStatus): { type: string; label: string } =>
  ({
    DRAFT:     { type: 'info',    label: 'Draft' },
    QUEUED:    { type: 'info',    label: 'Antre' },
    RUNNING:   { type: 'warning', label: 'Berjalan' },
    PAUSED:    { type: 'warning', label: 'Dijeda' },
    FINISHED:  { type: 'success', label: 'Selesai' },
    CANCELLED: { type: 'danger',  label: 'Dibatalkan' },
    FAILED:    { type: 'danger',  label: 'Gagal' },
  } as Record<string, { type: string; label: string }>)[s] ?? { type: 'info', label: s }

export const messageChip = (s: MessageStatus): { type: string; label: string } =>
  ({
    WAITING:   { type: 'info',    label: 'Menunggu' },
    SENDING:   { type: 'info',    label: 'Mengirim' },
    SENT:      { type: 'success', label: 'Terkirim' },
    DELIVERED: { type: 'success', label: 'Sampai' },
    READ:      { type: 'success', label: 'Dibaca' },
    REPLIED:   { type: 'success', label: 'Dibalas' },
    FAILED:    { type: 'danger',  label: 'Gagal' },
    SKIPPED:   { type: 'warning', label: 'Dilewati' },
  } as Record<string, { type: string; label: string }>)[s] ?? { type: 'info', label: s }
