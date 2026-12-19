export type CampaignStatus = 'DRAFT' | 'QUEUED' | 'RUNNING' | 'PAUSED' | 'FINISHED' | 'CANCELLED' | 'FAILED'
export type MessageStatus = 'WAITING' | 'SENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'REPLIED' | 'FAILED' | 'SKIPPED'
export type TargetType = 'ALL_VALID' | 'EXISTING_ONLY' | 'NEW_ONLY'
export type MessageSource = 'TEMPLATE' | 'CUSTOM' | 'OFFICIAL'
export type ImportStatus = 'UPLOADED' | 'ANALYZING' | 'ANALYZED' | 'CONSUMED' | 'FAILED'
export type ContactCategory = 'EXISTING' | 'NEW' | 'INVALID' | 'DUPLICATE'

export interface ImportSummary {
  totalUpload: number
  totalValid: number
  totalInvalid: number
  totalDuplicate: number
  existingContact: number
  newContact: number
}
export interface ImportResponse {
  importId: number
  fileName: string
  status: ImportStatus
  totalUpload: number
  summary: ImportSummary | null
}
export interface CampaignListItem {
  id: string
  name: string
  status: CampaignStatus
  totalRecipient: number
  countSent: number
  countFailed: number
  countReplied: number
  createdAt: string
  provider?: string | null
  templateName?: string | null
  templateCategory?: string | null
  pauseReason?: string | null
}
export interface CampaignProgress {
  status: CampaignStatus
  total: number
  waiting: number
  sending: number
  success: number
  failed: number
  replied: number
  skipped: number
  percentage: number
  pauseReason?: string | null
}
export interface CampaignDetail {
  id: string
  name: string
  status: CampaignStatus
  messageSource: MessageSource
  targetType: TargetType
  messageContent: string | null
  mediaLink: string | null
  totalRecipient: number
  createdAt: string
  startedAt: string | null
  finishedAt: string | null
  progress: CampaignProgress
  provider?: string | null
  templateName?: string | null
  templateCategory?: string | null
  pauseReason?: string | null
}
export interface RecipientItem {
  id: number
  phone: string
  name: string
  status: MessageStatus
  retryCount: number
  lastError: string | null
  sentAt: string | null
  repliedAt: string | null
  firstReplyMessage: string | null
}
export interface CreateCampaignPayload {
  importId: number
  name: string
  targetType: TargetType
  messageSource: MessageSource
  templateId?: string | null
  content?: string | null
  mediaLink?: string | null
  deviceId?: string | null
  everproTemplateId?: string | null
  acknowledgeCost?: boolean
  config?: null
}
export interface WizardDraft {
  importId: number | null
  fileName: string
  totalUpload: number
  summary: ImportSummary | null
  name: string
  targetType: TargetType
  messageSource: MessageSource
  templateId: string | null
  content: string
  mediaLink: string | null
  everproTemplateId: string | null
}
export interface Paged<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}
