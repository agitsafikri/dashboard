<script setup lang="ts">
import {
  CATEGORY_OPTIONS,
  OFFICIAL_MENU_HINT,
  STATUS_OPTIONS,
  VARIABLE_SUMMARY_EMPTY,
  VARIABLE_SUMMARY_TOOLTIP,
  canManageOfficial,
  describeSyncResult,
  disabledReason,
  isConfigurable,
  isOfficialMenuActive,
  setupStatusOf,
  showGowaBanner,
  validateSyncName,
  variableSummaryOf,
} from '~/modules/template-official/logic';
import { isMarketing } from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import type { OfficialTemplate } from '~/modules/template-official/types';

const props = defineProps<{ workspaceId: string }>();

const authStore = useAuthStore();
const store = useOfficialTemplateStore();
const waStore = useWorkspaceWhatsappStore();

const workspace = computed(() => authStore.user.activeWorkspace);
const active = computed(() => isOfficialMenuActive(workspace.value));
const showBanner = computed(() => showGowaBanner(workspace.value));
const canManage = computed(() => canManageOfficial(authStore.user.role));
const isOwner = computed(() => authStore.user.role === 'OWNER');

const request = reactive({
  page: 1,
  show: 10,
  sortBy: 'name',
  sortDirection: 'asc' as 'asc' | 'desc',
  totalPage: 1,
  search: '',
  status: '',
  category: '',
});

const columns = [
  { label: 'Nama (bahasa)', fieldName: 'name', isSortable: false, class: 'primary' },
  { label: 'Kategori', fieldName: 'category', isSortable: false, class: 'text-align-center' },
  { label: 'Status Meta', fieldName: 'status', isSortable: false, class: 'text-align-center' },
  { label: 'Variabel', fieldName: 'variables', isSortable: false, class: 'text-align-center' },
  { label: 'Setup', fieldName: 'setup', isSortable: false, class: 'text-align-center' },
  { label: 'Terakhir sinkron', fieldName: 'lastSyncedAt', isSortable: false, class: 'text-align-center' },
  { label: '', fieldName: 'action', isSortable: false, class: 'text-align-center' },
];

const load = async () => {
  if (!active.value) return;
  const res = await store.fetchOfficialTemplates(props.workspaceId, {
    status: request.status,
    category: request.category,
    search: request.search,
    page: request.page,
    limit: request.show,
  });
  // templateWarnings dari whatsapp-setting (non-blocking); gagal tidak mengganggu daftar
  waStore.fetchSetting(props.workspaceId);
  if (res.success) {
    request.totalPage = Math.max(1, Math.ceil(store.total / request.show));
  }
};

const setPage = (p: number) => {
  request.page = p;
  load();
};
const setShow = (n: number) => {
  request.show = n;
  request.page = 1;
  load();
};
const onSearch = (v: string) => {
  request.search = v;
  request.page = 1;
  load();
};
const onFilter = (field: 'status' | 'category', item: any) => {
  request[field] = item.value;
  request.page = 1;
  load();
};

// tanpa device: keadaan kosong dengan tautan ke tab WhatsApp
const noDevice = computed(
  () => store.errorCode === 'TARGET_CHANNEL_NOT_READY'
);
const otherError = computed(() =>
  store.error && !noDevice.value ? store.error : ''
);

const whatsappTabLink = computed(() => ({
  path: `/pengaturan/workspace/${props.workspaceId}`,
  query: { tab: 'whatsapp' },
}));

// ---- Sinkron ----
const syncOpen = ref(false);
const syncName = ref('');
const syncError = ref('');
const syncResultText = ref('');
const syncFailure = ref('');

const runSync = async (name?: string) => {
  syncError.value = '';
  syncFailure.value = '';
  const res = await store.syncTemplates(props.workspaceId, name);
  if (res.success) {
    syncResultText.value = describeSyncResult(store.lastSync);
    if (name) {
      syncOpen.value = false;
      syncName.value = '';
    }
    await load();
  } else {
    syncResultText.value = '';
    syncFailure.value = res.message || 'Sinkron gagal';
  }
};
const syncAll = () => runSync();
const syncOne = () => {
  const v = validateSyncName(syncName.value);
  if (!v.ok) {
    syncError.value = v.message || '';
    return;
  }
  runSync(v.name);
};

// ---- Modal Atur Variabel ----
const selected = ref<OfficialTemplate | null>(null);
const openMapping = (row: OfficialTemplate) => {
  selected.value = row;
};
const closeMapping = () => {
  selected.value = null;
};
const onSaved = async () => {
  closeMapping();
  await load();
};

const formatDate = (v?: string | null) =>
  v ? new Date(v).toLocaleString('id-ID') : '-';
const variableSummary = (r: OfficialTemplate) => variableSummaryOf(r);

onMounted(async () => {
  if (!active.value) return;
  // variabel dibutuhkan modal; gagal memuat tidak memblokir daftar
  waStore.fetchVariables(props.workspaceId);
  await load();
});
// nomor dipasang/dilepas di sesi yang sama → muat ulang tanpa reload halaman
watch(active, (v) => {
  if (v) {
    waStore.fetchVariables(props.workspaceId);
    load();
  }
});
</script>

<template>
  <div class="card p-16 m-16-top" data-test="official-page">
    <div
      class="d-flex justify-content-space-between align-items-center m-8-bottom p-8-bottom border-bottom-1-solid-neutral">
      <p class="fz-px-16 primary">Template Official (Meta WhatsApp)</p>
      <div v-if="active && canManage" class="d-flex align-items-center gap-8">
        <ButtonCustom
          color="primary"
          :loading="store.syncing"
          :disabled="store.syncing"
          data-test="btn-sync"
          @click="syncAll">
          <span>Sinkron dari Everpro</span>
        </ButtonCustom>
        <ButtonCustom
          type="text"
          color="primary"
          :disabled="store.syncing"
          data-test="btn-sync-one"
          @click="syncOpen = !syncOpen">
          <span class="fz-px-12">Sinkron satu template</span>
        </ButtonCustom>
      </div>
    </div>

    <!-- URL langsung saat nomor Everpro belum terpasang (AC-OT2) -->
    <div v-if="!active" class="notice p-16" role="status" data-test="inactive-notice">
      <p class="fw-bold m-4-bottom">Template Official belum aktif</p>
      <p>{{ OFFICIAL_MENU_HINT }}.</p>
      <router-link
        v-if="isOwner"
        :to="whatsappTabLink"
        class="link"
        data-test="link-wa-tab">
        Buka Pengaturan Workspace → tab WhatsApp
      </router-link>
      <p v-else class="neutral-500 fz-px-12 m-4-top">
        Hubungi OWNER untuk memasang nomor di Pengaturan Workspace → tab
        WhatsApp.
      </p>
    </div>

    <template v-else>
      <TemplateWarningBanner
        :warnings="waStore.setting?.templateWarnings"
        :provider="waStore.setting?.provider"
        :blockers="waStore.setting?.switchBlockers" />
      <div
        v-if="showBanner"
        class="info p-12 m-8-bottom"
        role="status"
        data-test="gowa-banner">
        Workspace masih memakai provider GOWA. Template di sini baru dipakai
        setelah pindah ke Everpro.
      </div>
      <div
        v-if="!canManage"
        class="info p-12 m-8-bottom"
        role="status"
        data-test="readonly-banner">
        Anda hanya dapat melihat. Pengaturan variabel dan sinkron khusus OWNER
        dan ADMIN.
      </div>

      <div v-if="syncOpen && canManage" class="sync-one p-12 m-8-bottom">
        <InputCustom
          v-model="syncName"
          label="Nama template di Everpro"
          placeholder="Minimal 3 karakter"
          field-id="sync-name"
          field-name="sync-name"
          :error="!!syncError"
          :message="syncError"
          message-type="error" />
        <ButtonCustom
          color="primary"
          :loading="store.syncing"
          :disabled="store.syncing"
          @click="syncOne">
          <span>Sinkron</span>
        </ButtonCustom>
      </div>

      <div
        v-if="syncResultText"
        class="success p-12 m-8-bottom"
        role="status"
        data-test="sync-result">
        Sinkron selesai. {{ syncResultText }}
      </div>
      <div
        v-if="syncFailure"
        class="inline-error p-12 m-8-bottom"
        role="alert"
        data-test="sync-error">
        {{ syncFailure }}
      </div>

      <div
        v-if="noDevice"
        class="notice p-16"
        data-test="empty-no-device">
        <p class="fw-bold m-4-bottom">Belum ada nomor Everpro terpasang</p>
        <p>Pasang nomor Everpro di workspace ini terlebih dahulu.</p>
        <router-link v-if="isOwner" :to="whatsappTabLink" class="link">
          Buka tab WhatsApp
        </router-link>
      </div>
      <div
        v-else-if="otherError"
        class="inline-error p-12 m-8-bottom"
        role="alert"
        data-test="load-error">
        {{ otherError }}
        <a href="#" class="link" @click.prevent="load">Coba lagi</a>
      </div>

      <Table
        v-else
        :loading="store.loading"
        :columns="columns"
        :list-data="store.items"
        :is-overflow-x="true"
        :pagination="request"
        :search="request.search"
        @search="onSearch"
        @set-page="setPage"
        @set-show="setShow">
        <template #additional-action>
          <div class="d-flex gap-8 filters">
            <SelectCustom
              :list="STATUS_OPTIONS"
              :selected="request.status"
              :ro-value="
                STATUS_OPTIONS.find((o) => o.value === request.status)?.name
              "
              :with-message="false"
              field-id="filter-status"
              @select="onFilter('status', $event)" />
            <SelectCustom
              :list="CATEGORY_OPTIONS"
              :selected="request.category"
              :ro-value="
                CATEGORY_OPTIONS.find((o) => o.value === request.category)?.name
              "
              :with-message="false"
              field-id="filter-category"
              @select="onFilter('category', $event)" />
          </div>
        </template>

        <template #name="{ row }">
          <span>{{ row.name }}</span>
          <span class="neutral-500"> ({{ row.language }})</span>
        </template>
        <template #category="{ row }">
          <Badge
            :variant="isMarketing(row.category) ? 'pending' : 'open'"
            :label="row.category" />
        </template>
        <template #status="{ row }">
          <Badge
            :variant="row.status === 'APPROVED' ? 'paid' : row.status === 'REJECTED' ? 'unpaid' : 'pending'"
            :label="row.status" />
          <p v-if="row.statusReason" class="fz-px-12 neutral-500">
            {{ row.statusReason }}
          </p>
        </template>
        <template #variables="{ row }">
          <span class="variable-summary" :title="VARIABLE_SUMMARY_TOOLTIP">
            <span v-if="variableSummary(row).empty" class="variable-muted">{{
              VARIABLE_SUMMARY_EMPTY
            }}</span>
            <template v-else>
              <template
                v-for="(p, i) in variableSummary(row).parts"
                :key="p.label"
              >
                <span v-if="i > 0" class="variable-muted"> · </span>
                <span :class="{ 'variable-muted': p.count === 0 }">{{
                  p.text
                }}</span>
              </template>
            </template>
          </span>
        </template>
        <template #setup="{ row }">
          <Badge
            v-if="setupStatusOf(row)"
            :variant="setupStatusOf(row)!.variant"
            :label="setupStatusOf(row)!.label" />
          <span v-else class="neutral-500">-</span>
        </template>
        <template #lastSyncedAt="{ row }">
          <span class="fz-px-12">{{ formatDate(row.lastSyncedAt) }}</span>
        </template>
        <template #action="{ row }">
          <div class="d-flex flex-direction-column align-items-center gap-4">
            <ButtonCustom
              type="outline"
              color="primary"
              :disabled="!isConfigurable(row)"
              data-test="btn-mapping"
              @click="openMapping(row)">
              <span>{{ canManage ? 'Atur Variabel' : 'Lihat' }}</span>
            </ButtonCustom>
            <span
              v-if="disabledReason(row)"
              class="fz-px-12 neutral-500"
              data-test="disabled-reason">
              {{ disabledReason(row) }}
            </span>
          </div>
        </template>
      </Table>
    </template>

    <ModalOfficialMapping
      v-if="selected"
      :visible="!!selected"
      :workspace-id="workspaceId"
      :template="selected"
      :variables="waStore.variables"
      :can-manage="canManage"
      @close="closeMapping"
      @saved="onSaved" />
  </div>
</template>

<style scoped>
.variable-summary {
  white-space: nowrap;
}
.variable-muted {
  color: #9aa3ab;
}
.notice {
  background: #f5f7f8;
  border-radius: 6px;
}
.info {
  background: #e8f1fb;
  color: #174a7c;
  border-radius: 6px;
}
.success {
  background: #e6f4ea;
  color: #1e5c32;
  border-radius: 6px;
}
.inline-error {
  background: #fdecea;
  color: #b71c1c;
  border-radius: 6px;
}
.sync-one {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  background: #f5f7f8;
  border-radius: 6px;
}
.link {
  color: #1565c0;
  text-decoration: underline;
}
.filters {
  align-items: center;
}
</style>
