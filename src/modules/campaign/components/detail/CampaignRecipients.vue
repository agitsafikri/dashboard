<script setup lang="ts">
import { messageChip } from '~/modules/campaign/utils/statusColor'
import { formatDateTime } from '~/functions/moment'
import type { MessageStatus } from '~/modules/campaign/types'
import { isEverpro, recipientReasonText } from '~/modules/campaign/utils/everproBlast'
import refresh from 'icons/Refresh.vue'

const props = defineProps<{ campaignId: string }>()
const store = useCampaignStore()
const everpro = computed(() => isEverpro(store.detail?.provider))

const statusOptions = [
  { name: 'Semua Status', value: '' },
  { name: 'Menunggu', value: 'WAITING' },
  { name: 'Mengirim', value: 'SENDING' },
  { name: 'Terkirim', value: 'SENT' },
  { name: 'Sampai', value: 'DELIVERED' },
  { name: 'Dibaca', value: 'READ' },
  { name: 'Dibalas', value: 'REPLIED' },
  { name: 'Gagal', value: 'FAILED' },
  { name: 'Dilewati', value: 'SKIPPED' },
]

const baseColumns = [
  { label: 'No. Telepon', fieldName: 'phone', isSortable: false },
  { label: 'Nama', fieldName: 'name', isSortable: false },
  { label: 'Status', fieldName: 'status', isSortable: false },
  { label: 'Retry', fieldName: 'retryCount', isSortable: false },
  { label: 'Terkirim', fieldName: 'sentAt', isSortable: false },
  { label: 'Balasan', fieldName: 'firstReplyMessage', isSortable: false },
]
const columns = computed(() =>
  everpro.value
    ? [
        ...baseColumns.slice(0, 3),
        { label: 'Keterangan', fieldName: 'lastError', isSortable: false },
        ...baseColumns.slice(3),
      ]
    : baseColumns
)

const pagination = computed(() => ({
  page: store.recipientReq.page,
  show: store.recipientReq.limit,
  sortBy: '',
  sortDirection: 'asc',
  totalPage: store.recipientMeta.totalPages,
}))

const loadData = () => store.fetchRecipients(props.campaignId)

const setPage = (page: number) => {
  store.recipientReq.page = page
  loadData()
}
const setShow = (show: number) => {
  store.recipientReq.limit = show
  store.recipientReq.page = 1
  loadData()
}
const onFilterStatus = (val: string) => {
  store.recipientReq.status = val as MessageStatus | ''
  store.recipientReq.page = 1
  loadData()
}

onMounted(loadData)
</script>

<template>
  <div>
    <div class="d-flex align-items-center justify-content-between m-8-bottom flex-wrap-wrap gap-8">
      <div style="min-width: 180px">
        <SelectCustom
          :list="statusOptions"
          :selected="store.recipientReq.status"
          placeholder="Filter Status"
          @select="onFilterStatus($event.value)" />
      </div>
      <ButtonCustom type="outline" color="primary" @click="loadData">
        <refresh />
      </ButtonCustom>
    </div>
    <Table
      :columns="columns"
      :list-data="store.recipients"
      :pagination="pagination"
      :loading="store.loadingRecipients"
      @set-page="setPage"
      @set-show="setShow">
      <template #status="props">
        <ChipCustom
          :text="messageChip(props.row.status)?.label ?? props.row.status"
          :type="messageChip(props.row.status)?.type ?? 'info'" />
      </template>
      <template #lastError="props">
        <span
          v-if="recipientReasonText(props.row.status, props.row.lastError)"
          style="font-size: 12px;"
          data-test="recipient-reason">
          {{ recipientReasonText(props.row.status, props.row.lastError) }}
        </span>
        <span v-else>-</span>
      </template>
      <template #sentAt="props">
        {{ props.row.sentAt ? formatDateTime(props.row.sentAt) : '-' }}
      </template>
      <template #firstReplyMessage="props">
        <div v-if="props.row.firstReplyMessage">
          <p>{{ props.row.firstReplyMessage }}</p>
          <p v-if="props.row.repliedAt" class="secondary-color" style="font-size: 11px;">
            {{ formatDateTime(props.row.repliedAt) }}
          </p>
        </div>
        <span v-else>-</span>
      </template>
    </Table>
    <div v-if="!store.loadingRecipients && store.recipients.length === 0" class="text-align-center p-16 secondary-color">
      Tidak ada data untuk filter ini.
    </div>
  </div>
</template>
