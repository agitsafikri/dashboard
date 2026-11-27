import type { LabelDto, LabelRequest, AssignLabelRequest } from '../types'

const alertStore = useAlertStore()

const errMsg = (err: any) => err?.response?.data?.message || 'Jaringan Bermasalah'

export const useLabelStore = defineStore('labelStore', {
  state: () => ({
    list: [] as LabelDto[], // master label workspace (picker, filter, manager)
    loadingList: false,
    actionLoading: false, // assign/unassign/create/update/delete in-flight
  }),

  getters: {
    workspaceId(): any {
      return useAuthStore().user.activeWorkspace?.id
    },
  },

  actions: {
    // ---- master label ----
    async fetchList() {
      this.loadingList = true
      try {
        const res: any = await getData('api_url', '/chat/label', { workspaceId: this.workspaceId })
        this.list = res.data.data ?? []
        return res.data
      } catch (err: any) {
        alertStore.setAlert(errMsg(err), 'danger')
        return errorHelper(err)
      } finally {
        this.loadingList = false
      }
    },

    async create(payload: LabelRequest) {
      this.actionLoading = true
      try {
        const res: any = await postData('api_url', `/chat/label?workspaceId=${this.workspaceId}`, payload)
        alertStore.setAlert('Label dibuat', 'success')
        await this.fetchList()
        return res.data.data as LabelDto
      } catch (err: any) {
        alertStore.setAlert(errMsg(err), 'danger')
        return null
      } finally {
        this.actionLoading = false
      }
    },

    async update(id: number, payload: LabelRequest) {
      this.actionLoading = true
      try {
        const res: any = await putData('api_url', `/chat/label/${id}?workspaceId=${this.workspaceId}`, payload)
        alertStore.setAlert('Label diperbarui', 'success')
        await this.fetchList()
        return res.data.data as LabelDto
      } catch (err: any) {
        alertStore.setAlert(errMsg(err), 'danger')
        return null
      } finally {
        this.actionLoading = false
      }
    },

    async remove(id: number) {
      this.actionLoading = true
      try {
        await destroyData('api_url', `/chat/label/${id}?workspaceId=${this.workspaceId}`)
        alertStore.setAlert('Label dihapus', 'success')
        await this.fetchList()
        return true
      } catch (err: any) {
        alertStore.setAlert(errMsg(err), 'danger')
        return false
      } finally {
        this.actionLoading = false
      }
    },

    // ---- assignment ----
    async assign(conversationId: string, labelIds: number[]) {
      this.actionLoading = true
      try {
        const body: AssignLabelRequest = { labelIds }
        const res: any = await postData(
          'api_url',
          `/chat/conversation/${conversationId}/label?workspaceId=${this.workspaceId}`,
          body
        )
        return (res.data.data ?? []) as LabelDto[] // label terpasang setelah assign
      } catch (err: any) {
        alertStore.setAlert(errMsg(err), 'danger')
        return null
      } finally {
        this.actionLoading = false
      }
    },

    async unassign(conversationId: string, labelId: number) {
      this.actionLoading = true
      try {
        await destroyData(
          'api_url',
          `/chat/conversation/${conversationId}/label/${labelId}?workspaceId=${this.workspaceId}`
        )
        return true
      } catch (err: any) {
        alertStore.setAlert(errMsg(err), 'danger')
        return false
      } finally {
        this.actionLoading = false
      }
    },

    reset() {
      this.list = []
      this.loadingList = false
      this.actionLoading = false
    },
  },
})
