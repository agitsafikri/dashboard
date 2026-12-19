<script setup lang="ts">
import { campaignChip } from '~/modules/campaign/utils/statusColor'
import { formatDateTime } from '~/functions/moment'
import eyeOutline from 'icons/EyeOutline.vue'
import plus from 'icons/Plus.vue'
import { createButtonState, listTemplateInfo } from '~/modules/campaign/utils/everproBlast'

const router = useRouter()
const authStore = useAuthStore()
const campaignStore = useCampaignStore()
const responsiveStore = useResponsiveStore()
// Tombol Buat Campaign: EVERPRO aktif bila punya kanal (R7); GOWA tidak berubah
const createState = computed(() => createButtonState(authStore.user.activeWorkspace))
const blastDisabled = computed(() => createState.value.disabled)
const blastDisabledHint = computed(() => createState.value.hint)

const columns = [
  { label: 'Nama Campaign', fieldName: 'name', isSortable: false, class: 'text-align-center' },
  { label: 'Status', fieldName: 'status', isSortable: false, class: 'text-align-center' },
  { label: 'Total Recipient', fieldName: 'totalRecipient', isSortable: false, class: 'text-align-center' },
  { label: 'Terkirim', fieldName: 'countSent', isSortable: false, class: 'text-align-center' },
  { label: 'Gagal', fieldName: 'countFailed', isSortable: false, class: 'text-align-center' },
  { label: 'Dibalas', fieldName: 'countReplied', isSortable: false, class: 'text-align-center' },
  { label: 'Dibuat', fieldName: 'createdAt', isSortable: false, class: 'text-align-center' },
  { label: 'Aksi', fieldName: 'action', isSortable: false, class: 'text-align-center' },
]

const modal: Ref<string | null> = ref(null)
const loading: Ref<string | null> = ref(null)

const request = reactive({
  page: 1,
  show: 10,
  sortBy: '',
  sortDirection: 'desc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
  status: '',
})

const statusOptions = [
  { name: 'Semua Status', value: '' },
  { name: 'Draft', value: 'DRAFT' },
  { name: 'Antre', value: 'QUEUED' },
  { name: 'Berjalan', value: 'RUNNING' },
  { name: 'Dijeda', value: 'PAUSED' },
  { name: 'Selesai', value: 'FINISHED' },
  { name: 'Dibatalkan', value: 'CANCELLED' },
  { name: 'Gagal', value: 'FAILED' },
]

const paginationHandler = (pageable: any, totalPages: number) => {
  request.page = pageable.pageNumber + 1
  request.show = pageable.pageSize
  request.totalPage = totalPages
}

const getData = async () => {
  loading.value = 'get-data'
  let params: any = { ...request }
  params.limit = params.show
  params.workspaceId = authStore.user.activeWorkspace.id
  if (!params.status) delete params.status
  if (!params.search) delete params.search
  delete params.show
  delete params.totalPage
  delete params.sortBy
  delete params.sortDirection
  const response = await campaignStore.fetchList(params)
  if (response?.success) {
    const { pageable, totalPages } = response.data
    paginationHandler(pageable, totalPages)
  }
  loading.value = null
}

const { setShow, setPage, setSort, setFilter } = tableHelper(request, getData)

const onFilterStatus = (event: any) => {
  request.status = event.value
  request.page = 1
  getData()
}

onMounted(() => {
  getData()
})
</script>

<template>
  <Table
    :loading="loading === 'get-data'"
    :columns="columns"
    :list-data="campaignStore.list"
    :is-overflow-x="true"
    :pagination="request"
    :search="request.search"
    @set-sort="setSort"
    @search="(value: string) => setFilter('search', value)"
    @set-page="setPage"
    @set-show="setShow">
    <template #additional-action="{ class: cls }">
      <div :class="cls">
        <div class="left-action">
          <ButtonCustom
            color="primary"
            :disabled="loading !== null || blastDisabled"
            :title="blastDisabled ? blastDisabledHint : undefined"
            @click="modal = 'wizard'">
            <plus />
            <span v-if="!responsiveStore.isMobile">Buat Campaign</span>
          </ButtonCustom>
        </div>
        <div class="right-action" :class="responsiveStore.isMobile ? 'w-100' : 'w-200'">
          <SelectCustom
            :list="statusOptions"
            :selected="request.status"
            :with-message="false"
            placeholder="Filter Status"
            @select="onFilterStatus($event)" />
        </div>
      </div>
    </template>
    <template #name="props">
      <div>
        <span>{{ props.row.name }}</span>
        <div
          v-if="listTemplateInfo(props.row)"
          class="d-flex align-items-center gap-8 flex-wrap-wrap justify-content-center m-4-top"
          data-test="everpro-campaign-info">
          <ChipCustom text="Everpro" type="info" />
          <span v-if="listTemplateInfo(props.row)!.templateName" class="secondary-color" style="font-size: 12px;">
            {{ listTemplateInfo(props.row)!.templateName }}
          </span>
          <ChipCustom
            v-if="listTemplateInfo(props.row)!.category"
            :text="listTemplateInfo(props.row)!.category!.text"
            :type="listTemplateInfo(props.row)!.category!.type" />
        </div>
      </div>
    </template>
    <template #status="props">
      <ChipCustom
        :text="campaignChip(props.row.status).label"
        :type="campaignChip(props.row.status).type" />
    </template>
    <template #createdAt="props">
      {{ formatDateTime(props.row.createdAt) }}
    </template>
    <template #action="props">
      <div class="d-flex align-items-center justify-content-center gap-8">
        <eye-outline
          class="cursor-pointer primary"
          @click="router.push({ name: 'campaign-detail', params: { id: props.row.id } })" />
      </div>
    </template>
  </Table>

  <Modal v-if="modal === 'wizard'" :visible="modal === 'wizard'" size="extra-large" overflow="auto">
    <template #header="{ class: cls }">
      <div :class="cls">
        <span class="fw-bold">Campaign Baru</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <CampaignWizard />
      </div>
    </template>
    <template #action="{ class: cls }">
      <div :class="cls" class="d-flex justify-content-end">
        <ButtonCustom color="danger" type="outline" :min-width="150" @click="modal = null">
          Batal
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>
