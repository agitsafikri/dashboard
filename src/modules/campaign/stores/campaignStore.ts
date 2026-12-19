import type {
  CampaignListItem, CampaignDetail, CampaignProgress, RecipientItem,
  WizardDraft, CreateCampaignPayload, ImportStatus, MessageStatus,
} from '../types'
import type { OfficialTemplate } from '../utils/everproBlast'
import { buildCreatePayload, blastErrorText } from '../utils/everproBlast'
import { everproErrorCode, everproErrorExtra } from '~/modules/pengaturan/whatsapp-everpro/errors'

const alertStore = useAlertStore()

export const initDraft = (): WizardDraft => ({
  importId: null,
  fileName: '',
  totalUpload: 0,
  summary: null,
  name: '',
  targetType: 'ALL_VALID',
  messageSource: 'CUSTOM',
  templateId: null,
  content: '',
  mediaLink: null,
  everproTemplateId: null,
})

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  URL.revokeObjectURL(url)
}

function reportFileName(name: string): string {
  const safe = (name || 'campaign').trim().replace(/[^a-zA-Z0-9-_]+/g, '_')
  const now = new Date()
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  return `${safe}_messages_${date}.xlsx`
}

export const useCampaignStore = defineStore('campaignStore', {
  state: () => ({
    list: [] as CampaignListItem[],
    loadingList: false,
    draft: initDraft(),
    importStatus: '' as ImportStatus | '',
    templateOptions: [] as { name: string; value: string }[],
    officialTemplates: [] as OfficialTemplate[],
    officialLoaded: false,
    createError: '',
    detail: null as CampaignDetail | null,
    progress: null as CampaignProgress | null,
    loadingDetail: false,
    actionLoading: false,
    recipients: [] as RecipientItem[],
    recipientReq: { page: 1, limit: 20, status: '' as MessageStatus | '' },
    recipientMeta: { totalElements: 0, totalPages: 0 },
    loadingRecipients: false,
  }),

  getters: {
    workspaceId(): any {
      return useAuthStore().user.activeWorkspace.id
    },
  },

  actions: {
    async fetchList(params: any): Promise<any> {
      this.loadingList = true
      try {
        const response: any = await getData('api_url', '/blast/campaign', params)
        this.list = response.data.data.content
        alertStore.setAlert(response.data.message, 'success')
        return response.data
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return errorHelper(err)
      } finally {
        this.loadingList = false
      }
    },

    async uploadImport(file: File): Promise<any> {
      try {
        const fd = new FormData(); fd.append('file', file)
        const response: any = await uploadData('api_url', `/blast/import?workspaceId=${this.workspaceId}`, fd)
        const d = response.data.data
        this.draft.importId = d.importId
        this.draft.fileName = d.fileName
        this.draft.totalUpload = d.totalUpload
        this.importStatus = d.status
        alertStore.setAlert(response.data.message, 'success')
        return response.data
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return errorHelper(err)
      }
    },

    async pollImport(): Promise<any> {
      if (!this.draft.importId) return null
      try {
        const response: any = await getData('api_url', `/blast/import/${this.draft.importId}`, { workspaceId: this.workspaceId })
        const d = response.data.data
        this.importStatus = d.status
        this.draft.summary = d.summary
        return d
      } catch {
        return null
      }
    },

    async analyzeImport(): Promise<any> {
      if (!this.draft.importId) return null
      try {
        await postData('api_url', `/blast/import/${this.draft.importId}/analyze?workspaceId=${this.workspaceId}`, {})
        return this.pollImport()
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return errorHelper(err)
      }
    },

    async fetchTemplateOptions(): Promise<any> {
      try {
        const response: any = await getData('api_url', '/template', { workspaceId: this.workspaceId, page: 1, limit: 100 })
        const items = response.data.data.content ?? response.data.data
        this.templateOptions = items.map((t: any) => ({ name: t.namaTemplate, value: t.id }))
        return this.templateOptions
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return errorHelper(err)
      }
    },


    async fetchOfficialTemplates(): Promise<OfficialTemplate[]> {
      this.officialLoaded = false
      try {
        const response: any = await getData('api_url', '/blast/campaign/official-templates', { workspaceId: this.workspaceId })
        const d = response.data.data
        this.officialTemplates = Array.isArray(d) ? d : (d?.content ?? [])
      } catch (err: any) {
        this.officialTemplates = []
        alertStore.setAlert(blastErrorText(everproErrorCode(err), everproErrorExtra(err)) || err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
      } finally {
        this.officialLoaded = true
      }
      return this.officialTemplates
    },

    async fetchReview(id: string): Promise<any> {
      try {
        const response: any = await getData('api_url', `/blast/campaign/${id}/review`, { workspaceId: this.workspaceId })
        return response.data.data
      } catch {
        return null
      }
    },

    async createCampaign(acknowledgeCost = false): Promise<string | null> {
      this.actionLoading = true
      this.createError = ''
      try {
        const provider = useAuthStore().user.activeWorkspace?.whatsappProvider
        const payload = buildCreatePayload(provider, this.draft, acknowledgeCost) as CreateCampaignPayload
        const response: any = await postData('api_url', `/blast/campaign?workspaceId=${this.workspaceId}`, payload)
        alertStore.setAlert('Campaign dibuat', 'success')
        return response.data.data.campaignId as string
      } catch (err: any) {
        const text = blastErrorText(everproErrorCode(err), everproErrorExtra(err))
        this.createError = text ?? ''
        alertStore.setAlert(text || err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return null
      } finally {
        this.actionLoading = false
      }
    },

    async startCampaign(id: string): Promise<any> { return this.simpleAction(id, 'start', 'Campaign dijalankan') },
    async pauseCampaign(id: string): Promise<any> { return this.simpleAction(id, 'pause', 'Campaign dijeda') },
    async resumeCampaign(id: string): Promise<any> { return this.simpleAction(id, 'resume', 'Campaign dilanjutkan') },
    async cancelCampaign(id: string): Promise<any> { return this.simpleAction(id, 'cancel', 'Campaign dibatalkan') },

    async retryAllFailed(id: string): Promise<any> {
      this.actionLoading = true
      try {
        const response: any = await postData('api_url', `/blast/campaign/${id}/retry?workspaceId=${this.workspaceId}`, {})
        const retried = response.data.data?.retried ?? 0
        alertStore.setAlert(`${retried} pesan di-retry`, 'success')
        return response.data
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return errorHelper(err)
      } finally {
        this.actionLoading = false
      }
    },

    async simpleAction(id: string, verb: string, okMsg: string): Promise<any> {
      this.actionLoading = true
      try {
        const response: any = await postData('api_url', `/blast/campaign/${id}/${verb}?workspaceId=${this.workspaceId}`, {})
        alertStore.setAlert(okMsg, 'success')
        return response.data
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return errorHelper(err)
      } finally {
        this.actionLoading = false
      }
    },

    async fetchDetail(id: string): Promise<any> {
      this.loadingDetail = true
      try {
        const response: any = await getData('api_url', `/blast/campaign/${id}`, { workspaceId: this.workspaceId })
        this.detail = response.data.data
        this.progress = response.data.data.progress
        return response.data
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return errorHelper(err)
      } finally {
        this.loadingDetail = false
      }
    },

    async fetchProgress(id: string): Promise<CampaignProgress | null> {
      try {
        const response: any = await getData('api_url', `/blast/campaign/${id}/progress`, { workspaceId: this.workspaceId })
        this.progress = response.data.data
        if (this.detail) {
          this.detail.status = this.progress!.status
          this.detail.pauseReason = this.progress!.pauseReason ?? null
        }
        return this.progress
      } catch {
        return null
      }
    },

    async fetchRecipients(id: string): Promise<any> {
      this.loadingRecipients = true
      try {
        const response: any = await getData('api_url', `/blast/campaign/${id}/messages`, {
          workspaceId: this.workspaceId,
          status: this.recipientReq.status || undefined,
          page: this.recipientReq.page,
          limit: this.recipientReq.limit,
        })
        this.recipients = response.data.data.content
        this.recipientMeta = { totalElements: response.data.data.totalElements, totalPages: response.data.data.totalPages }
        return response.data
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return errorHelper(err)
      } finally {
        this.loadingRecipients = false
      }
    },

    async uploadMedia(file: File): Promise<string | null> {
      try {
        const fd = new FormData(); fd.append('file', file)
        const response: any = await uploadData('api_url', 'master/upload-file', fd)
        return response.data.data as string
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger')
        return null
      }
    },

    async downloadReport(id: string, campaignName: string): Promise<void> {
      try {
        const response: any = await downloadFile('api_url', `/blast/campaign/${id}/report`, { workspaceId: this.workspaceId })
        saveBlob(response.data, reportFileName(campaignName))
      } catch {
        alertStore.setAlert('Gagal mengunduh report', 'danger')
      }
    },

    async downloadTemplate(): Promise<void> {
      try {
        const response: any = await downloadFile('api_url', '/blast/import/template-file', {})
        saveBlob(response.data, 'blast_template.xlsx')
      } catch {
        alertStore.setAlert('Gagal mengunduh template', 'danger')
      }
    },

    resetDraft() {
      this.draft = initDraft()
      this.createError = ''
      this.importStatus = ''
    },
  },
})
