<script setup lang="ts">
import { useCampaignProgress } from '~/modules/campaign/utils/useCampaignProgress'
import { campaignChip } from '~/modules/campaign/utils/statusColor'

const route = useRoute()
const router = useRouter()
const store = useCampaignStore()
const id = route.params.id as string

const activeTab = ref('summary')
const tabs = [
  { title: 'Ringkasan', value: 'summary' },
  { title: 'Recipient', value: 'recipients' },
]

const campaignLabel = (s: any) => campaignChip(s)?.label ?? s
const campaignType = (s: any) => campaignChip(s)?.type ?? 'info'

const { start: startProgress } = useCampaignProgress(id)

onMounted(async () => {
  await store.fetchDetail(id)
  await store.fetchRecipients(id)
  startProgress()
})

const onActionChanged = async () => {
  await store.fetchDetail(id)
  startProgress()
}
</script>

<template>
  <DashboardContent>
    <div v-if="store.loadingDetail" class="d-flex justify-content-center p-24">
      <p>Memuat...</p>
    </div>
    <div v-else-if="store.detail">
      <div class="d-flex align-items-center justify-content-between m-16-bottom flex-wrap-wrap gap-8">
        <div class="d-flex align-items-center gap-8">
          <p class="fw-bold fz-px-18">{{ store.detail.name }}</p>
          <ChipCustom :text="campaignLabel(store.detail.status)" :type="campaignType(store.detail.status)" />
        </div>
        <CampaignActions :campaign="store.detail" @changed="onActionChanged" />
      </div>
      <TabsWrapper :tabs="tabs" :pre-selected-title="tabs[0].title" @tab-change="activeTab = $event" />
      <div v-if="activeTab === 'summary'" class="m-16-top">
        <CampaignSummary :progress="store.progress" :detail="store.detail" />
      </div>
      <div v-if="activeTab === 'recipients'" class="m-16-top">
        <CampaignRecipients :campaign-id="id" />
      </div>
    </div>
    <div v-else class="d-flex justify-content-center p-24">
      <p>Campaign tidak ditemukan.</p>
    </div>
  </DashboardContent>
</template>

<route lang="yaml">
name: campaign-detail
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  breadcrumb:
    - name: Campaign
      route: { name: 'campaign' }
    - name: Detail Campaign
      route: null
</route>
