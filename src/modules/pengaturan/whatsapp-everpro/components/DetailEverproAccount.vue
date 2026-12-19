<script setup lang="ts">
import contentCopy from 'icons/ContentCopy.vue';
import { formatDateTime } from '~/functions/moment';
import type { EverproAccountPayload } from '~/modules/pengaturan/whatsapp-everpro/types';
import { STATUS_REASON_LABEL } from '~/modules/pengaturan/whatsapp-everpro/errors';
import {
  resolveCallbackUrl,
  isUnreachableHost
} from '~/modules/pengaturan/whatsapp-everpro/format';

const route = useRoute();
const store = useEverproStore();
const alertStore = useAlertStore();
const id = String((route.params as any).id);

const loading = ref<string | null>('detail');
const templateName = ref('');
const templateFilter = reactive({ status: '', category: '', search: '' });
const templatePage = ref(1);

const account = computed(() => store.detail);

const webhookForm = reactive({ callbackKey: '', encryptionKey: '' });
const webhookIncomplete = computed(
  () => !account.value?.hasCallbackKey || !account.value?.hasEncryptionKey
);
/** Hanya field terisi yang dikirim; kosong = tidak diubah (spec R2). */
const buildWebhookPayload = () => {
  const payload: EverproAccountPayload = { label: account.value!.label };
  const cb = webhookForm.callbackKey.trim();
  const ek = webhookForm.encryptionKey.trim();
  if (cb) payload.callbackKey = cb;
  if (ek) payload.encryptionKey = ek;
  return payload;
};
const saveWebhook = async () => {
  if (!webhookForm.callbackKey.trim() && !webhookForm.encryptionKey.trim()) {
    alertStore.setAlert('Isi Callback Key atau Encryption Key', 'danger');
    return;
  }
  loading.value = 'webhook';
  const res = await store.onUpdate(id, buildWebhookPayload());
  webhookForm.callbackKey = '';
  webhookForm.encryptionKey = '';
  if (res.success) {
    await store.onDetail(id);
    alertStore.setAlert('Pengaturan webhook disimpan', 'success');
  }
  loading.value = null;
};

const statusOptions = [
  { name: 'Semua Status', value: '' },
  { name: 'APPROVED', value: 'APPROVED' },
  { name: 'PENDING', value: 'PENDING' },
  { name: 'REJECTED', value: 'REJECTED' },
];
const categoryOptions = [
  { name: 'Semua Kategori', value: '' },
  { name: 'UTILITY', value: 'UTILITY' },
  { name: 'MARKETING', value: 'MARKETING' },
  { name: 'AUTHENTICATION', value: 'AUTHENTICATION' },
];

const loadTemplates = async () => {
  const params: any = { page: templatePage.value, limit: 10 };
  if (templateFilter.status) params.status = templateFilter.status;
  if (templateFilter.category) params.category = templateFilter.category;
  if (templateFilter.search) params.search = templateFilter.search;
  await store.onTemplates(id, params);
};

const loadAll = async () => {
  loading.value = 'detail';
  const res = await store.onDetail(id);
  loading.value = null;
  if (res.success) await loadTemplates();
};

const callbackUrlFull = computed(() =>
  resolveCallbackUrl(
    account.value?.callbackUrl ?? '',
    import.meta.env.VITE_BASE_URL ?? ''
  )
);
const callbackUnreachable = computed(() =>
  isUnreachableHost(callbackUrlFull.value)
);

const copyCallback = async () => {
  if (!callbackUrlFull.value) return;
  try {
    await navigator.clipboard.writeText(callbackUrlFull.value);
    alertStore.setAlert('Callback URL disalin', 'success');
  } catch {
    alertStore.setAlert('Gagal menyalin, salin manual dari kolom', 'danger');
  }
};

const run = async (key: string, fn: () => Promise<any>) => {
  loading.value = key;
  await fn();
  loading.value = null;
};

const syncDevices = () => run('devices', () => store.onSyncDevices(id));
const checkStatus = () => run('check', () => store.onCheck(id));
const syncTemplates = () =>
  run('templates', async () => {
    const name = templateName.value.trim();
    if (name && name.length < 3) {
      alertStore.setAlert('Nama template minimal 3 karakter', 'danger');
      return;
    }
    const res = await store.onSyncTemplates(id, name || undefined);
    if (res.success) {
      templateName.value = '';
      templatePage.value = 1;
      await loadTemplates();
    }
  });

const onFilter = (field: 'status' | 'category', e: any) => {
  templateFilter[field] = e.value;
  templatePage.value = 1;
  loadTemplates();
};
let searchTimer: ReturnType<typeof setTimeout> | null = null;
const onSearch = (value: string) => {
  templateFilter.search = value;
  templatePage.value = 1;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(loadTemplates, 400);
};
const goPage = (p: number) => {
  templatePage.value = p;
  loadTemplates();
};

const statusType = (s: string) =>
  s === 'APPROVED' ? 'success' : s === 'PENDING' ? 'warning' : 'danger';

const paramSummary = (t: any) => {
  const parts = [`Body: ${t.bodyParamCount ?? 0}`];
  if (t.headerParamCount) parts.push(`Header: ${t.headerParamCount}`);
  const btn = (t.buttonParams ?? []).reduce(
    (n: number, b: any) => n + (b.paramCount ?? 0),
    0
  );
  if (btn) parts.push(`Tombol: ${btn}`);
  return parts.join(' · ');
};

onMounted(loadAll);
onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
  store.detail = null;
});
</script>

<template>
  <div v-if="store.enabled === false" class="card p-18 text-align-center">
    Modul Everpro belum diaktifkan di server.
  </div>
  <div v-else-if="loading === 'detail' && !account" class="card p-18">
    Memuat...
  </div>
  <div v-else-if="account" class="d-flex flex-direction-column gap-16">
    <!-- Info akun -->
    <div class="card p-18">
      <div class="d-flex align-items-center justify-content-space-between gap-10 flex-wrap">
        <div>
          <div class="fw-bold primary fz-px-18">{{ account.label }}</div>
          <div class="fz-px-12 neutral-500">
            API Key: {{ account.clientKeyLast4 ? `••••${account.clientKeyLast4}` : '-' }}
          </div>
        </div>
        <div class="d-flex align-items-center gap-10">
          <ChipCustom
            :text="
              account.status === 'CONNECTED'
                ? 'Terhubung'
                : `Terputus${account.statusReason ? ' · ' + (STATUS_REASON_LABEL[account.statusReason] ?? account.statusReason) : ''}`
            "
            :type="account.status === 'CONNECTED' ? 'success' : 'danger'" />
          <ButtonCustom
            color="primary"
            type="outline"
            :loading="loading === 'check'"
            :disabled="loading !== null"
            @click="checkStatus">
            <span>Cek Status</span>
          </ButtonCustom>
        </div>
      </div>
      <div class="fz-px-12 m-10-top">
        Webhook terakhir diterima:
        <strong>{{
          account.webhookLastReceivedAt
            ? formatDateTime(account.webhookLastReceivedAt)
            : 'Belum pernah'
        }}</strong>
        · Health check terakhir:
        <strong>{{
          account.lastHealthCheckAt
            ? formatDateTime(account.lastHealthCheckAt)
            : '-'
        }}</strong>
      </div>
    </div>

    <!-- Callback URL -->
    <div class="card p-18">
      <div class="fw-bold m-8-bottom">Callback URL</div>
      <div class="d-flex align-items-center gap-10">
        <input
          class="w-p-100 p-8"
          type="text"
          readonly
          aria-label="Callback URL"
          :value="callbackUrlFull"
          @focus="($event.target as HTMLInputElement).select()" />
        <ButtonCustom color="primary" @click="copyCallback">
          <contentCopy />
          <span>Salin</span>
        </ButtonCustom>
      </div>
      <p
        v-if="callbackUnreachable"
        class="fz-px-12 m-8-top m-0"
        role="note"
        data-test="callback-warning">
        URL ini tidak bisa dijangkau Everpro (localhost/jaringan privat). Pakai
        domain publik atau tunnel (mis. cloudflared/ngrok) untuk uji webhook.
      </p>
      <ol class="fz-px-12 m-10-top m-0" style="padding-left: 18px">
        <li>
          Buka Everpro Dashboard → API / App Integration → isi
          <strong>Webhook URL</strong> dengan URL di atas.
        </li>
        <li>
          Aktifkan event <code>inbound_message</code>,
          <code>broadcast_delivery_status</code>, dan
          <code>system_event</code>.
        </li>
        <li>
          <strong>Matikan auto-reply / AI agent</strong> pada device yang
          dipakai, agar balasan hanya datang dari inbox platform.
        </li>
        <li>
          Setelah tersimpan, kirim satu pesan ke nomor tersebut;
          "Webhook terakhir diterima" akan terisi bila callback sampai.
        </li>
      </ol>
    </div>

    <!-- Pengaturan Webhook -->
    <div class="card p-18" data-test="webhook-settings">
      <div class="fw-bold m-8-bottom">Pengaturan Webhook</div>
      <ol class="fz-px-12 m-0 m-10-bottom" style="padding-left: 18px">
        <li>Salin Callback URL di atas.</li>
        <li>
          Di Everpro Dashboard → API / App Integration, isi
          <strong>Webhook URL</strong> dengan URL tersebut lalu simpan.
        </li>
        <li>
          Everpro akan menampilkan <strong>Callback Key</strong> dan
          <strong>Encryption Key</strong>.
        </li>
        <li>Salin keduanya ke kolom di bawah, lalu klik Simpan.</li>
      </ol>
      <div class="d-flex gap-16 flex-wrap">
        <div style="min-width: 240px; flex: 1">
          <InputCustom
            label="Callback Key"
            type="password"
            field-id="everpro-callback-key"
            field-name="everpro-callback-key"
            v-model="webhookForm.callbackKey"
            message="Kosongkan jika tidak ingin mengubah" />
          <ChipCustom
            :text="account.hasCallbackKey ? 'Terisi' : 'Belum diisi'"
            :type="account.hasCallbackKey ? 'success' : 'warning'" />
        </div>
        <div style="min-width: 240px; flex: 1">
          <InputCustom
            label="Encryption Key"
            type="password"
            field-id="everpro-encryption-key"
            field-name="everpro-encryption-key"
            v-model="webhookForm.encryptionKey"
            message="Kosongkan jika tidak ingin mengubah" />
          <ChipCustom
            :text="account.hasEncryptionKey ? 'Terisi' : 'Belum diisi'"
            :type="account.hasEncryptionKey ? 'success' : 'warning'" />
        </div>
      </div>
      <p
        v-if="webhookIncomplete"
        role="alert"
        class="fz-px-12 danger m-10-top m-0"
        data-test="webhook-warning">
        Webhook belum aktif: pesan masuk akan ditolak sampai Callback Key dan
        Encryption Key diisi.
      </p>
      <div class="d-flex justify-content-right m-10-top">
        <ButtonCustom
          color="primary"
          :loading="loading === 'webhook'"
          :disabled="loading !== null"
          @click="saveWebhook">
          <span>Simpan</span>
        </ButtonCustom>
      </div>
    </div>

    <!-- Device -->
    <div class="card p-18">
      <div class="d-flex align-items-center justify-content-space-between m-10-bottom">
        <div class="fw-bold">Device ({{ account.devices.length }})</div>
        <ButtonCustom
          color="primary"
          type="outline"
          :loading="loading === 'devices'"
          :disabled="loading !== null"
          @click="syncDevices">
          <span>Sinkron Device</span>
        </ButtonCustom>
      </div>
      <div v-if="account.devices.length === 0" class="fz-px-12 neutral-500">
        Belum ada device. Klik Sinkron Device.
      </div>
      <div style="overflow-x: auto" v-else>
        <table class="w-p-100" style="border-collapse: collapse">
          <thead>
            <tr class="text-align-left">
              <th class="p-8">Nomor</th>
              <th class="p-8">Nama</th>
              <th class="p-8">Device Key</th>
              <th class="p-8">Dipakai di</th>
              <th class="p-8">Aktif</th>
              <th class="p-8">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in account.devices" :key="d.id">
              <td class="p-8">{{ d.phoneNumber }}</td>
              <td class="p-8">{{ d.deviceName || '-' }}</td>
              <td class="p-8">{{ d.deviceKey }}</td>
              <td class="p-8" data-test="device-workspace">
                {{ d.workspaceName || 'Belum dipasang' }}
              </td>
              <td class="p-8">
                <ChipCustom
                  :text="d.isActive ? 'Aktif' : 'Nonaktif'"
                  :type="d.isActive ? 'success' : 'danger'" />
              </td>
              <td class="p-8">{{ d.status || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Template -->
    <div class="card p-18">
      <div class="fw-bold">Template</div>
      <p class="fz-px-12 neutral-500 m-4-y">
        Template dibuat/diajukan di dashboard Everpro, lalu disinkronkan di
        sini.
      </p>
      <div class="d-flex align-items-end gap-10 flex-wrap m-10-bottom">
        <div style="min-width: 220px">
          <InputCustom
            label="Nama template (opsional, min. 3 karakter)"
            v-model="templateName"
            :with-message="false"
            placeholder="Kosong = sinkron daftar yang ada" />
        </div>
        <ButtonCustom
          color="primary"
          :loading="loading === 'templates'"
          :disabled="loading !== null"
          @click="syncTemplates">
          <span>Sinkron Template</span>
        </ButtonCustom>
      </div>
      <div class="d-flex gap-10 flex-wrap m-10-bottom">
        <div class="w-200">
          <SelectCustom
            :list="statusOptions"
            :selected="templateFilter.status"
            :with-message="false"
            placeholder="Status"
            @select="onFilter('status', $event)" />
        </div>
        <div class="w-200">
          <SelectCustom
            :list="categoryOptions"
            :selected="templateFilter.category"
            :with-message="false"
            placeholder="Kategori"
            @select="onFilter('category', $event)" />
        </div>
        <div class="w-200">
          <InputCustom
            :model-value="templateFilter.search"
            :with-message="false"
            placeholder="Cari nama template"
            @update:model-value="onSearch" />
        </div>
      </div>
      <div v-if="store.templates.length === 0" class="fz-px-12 neutral-500">
        Belum ada template. Sinkronkan dari Everpro.
      </div>
      <div v-else class="d-flex flex-direction-column gap-10">
        <div
          v-for="t in store.templates"
          :key="t.id"
          class="border-1-solid-neutral border-radius-4 p-12">
          <div class="d-flex align-items-center justify-content-space-between gap-10 flex-wrap">
            <div class="fw-bold">{{ t.name }}</div>
            <div class="d-flex gap-8">
              <ChipCustom :text="t.category" type="info" />
              <ChipCustom :text="t.language" type="info" />
              <ChipCustom :text="t.status" :type="statusType(t.status)" />
            </div>
          </div>
          <div class="fz-px-12 neutral-500 m-4-y">{{ paramSummary(t) }}</div>
          <p
            v-if="t.bodyText"
            class="fz-px-12 m-0"
            style="white-space: pre-line">
            {{ t.bodyText }}
          </p>
          <p v-if="t.statusReason" class="fz-px-12 danger m-0">
            {{ t.statusReason }}
          </p>
        </div>
        <div
          v-if="store.templatePagination.totalPages > 1"
          class="d-flex justify-content-center align-items-center gap-10">
          <ButtonCustom
            type="outline"
            :disabled="templatePage <= 1"
            @click="goPage(templatePage - 1)">
            <span>Sebelumnya</span>
          </ButtonCustom>
          <span class="fz-px-12"
            >{{ templatePage }} / {{ store.templatePagination.totalPages }}</span
          >
          <ButtonCustom
            type="outline"
            :disabled="templatePage >= store.templatePagination.totalPages"
            @click="goPage(templatePage + 1)">
            <span>Berikutnya</span>
          </ButtonCustom>
        </div>
      </div>
    </div>
  </div>
</template>
