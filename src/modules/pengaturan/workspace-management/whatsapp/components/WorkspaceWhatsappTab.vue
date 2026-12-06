<script setup lang="ts">
import { useAuthStore } from '~/modules/auth/stores/authStore';
import { useEverproStore } from '~/modules/pengaturan/whatsapp-everpro/stores/everproStore';
import {
  describeWarning,
} from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import type {
  BindingPurpose,
  SelectOption,
} from '~/modules/pengaturan/workspace-management/whatsapp/types';

const props = defineProps<{ workspaceId: string; workspaceName: string }>();

const store = useWorkspaceWhatsappStore();
const whatsappStore = useWhatsappStore();
const everproStore = useEverproStore();
const authStore = useAuthStore();
const alertStore = useAlertStore();

const loading = ref(true);
const loadError = ref('');
const savingChannel = ref<'GOWA' | 'EVERPRO' | null>(null);
const autoreplyLoading = ref(false);

// ModalSwitchProvider
const switchTarget = ref<'GOWA' | 'EVERPRO' | null>(null);
const switching = ref(false);
// ModalTemplateBinding
const bindingPurpose = ref<BindingPurpose | null>(null);
const bindingSaving = ref(false);
const bindingError = ref('');
const bindingWarnings = ref<string[]>([]);

const setting = computed(() => store.setting);
const activeProvider = computed(() => setting.value?.provider ?? 'GOWA');
const everpro = computed(() => setting.value?.everpro ?? null);
const everproEnabled = computed(() => everproStore.enabled !== false);

const rawPhone = (n?: string | null) => (n ? `+${String(n).replace(/^\+/, '')}` : null);

const gowaOptions = computed<SelectOption[]>(() =>
  whatsappStore.availableWhatsapp.map((w: any) => ({
    name: w.name,
    value: w.value,
  }))
);
const gowaCurrent = computed(() => {
  const id = setting.value?.wabaId;
  return id
    ? (gowaOptions.value.find((o) => o.value === id)?.name ?? 'Nomor terpasang')
    : null;
});

const deviceName = (d: {
  phoneNumber: string;
  accountLabel?: string | null;
  deviceName?: string | null;
}) =>
  `${rawPhone(d.phoneNumber)}${
    d.accountLabel || d.deviceName
      ? ` · ${d.accountLabel || d.deviceName}`
      : ''
  }`;

const everproOptions = computed<SelectOption[]>(() => {
  const opts = store.devices.map((d) => ({
    name: deviceName(d),
    value: d.id,
  }));
  const cur = everpro.value;
  // device terpasang tidak selalu ikut di available-devices
  if (cur && !opts.some((o) => o.value === cur.deviceId)) {
    opts.unshift({ name: rawPhone(cur.phoneNumber) ?? '-', value: cur.deviceId });
  }
  return opts;
});
const everproCurrent = computed(() => rawPhone(everpro.value?.phoneNumber));

const switchTargetNumber = computed(() =>
  switchTarget.value === 'EVERPRO' ? (everproCurrent.value ?? '') : (gowaCurrent.value ?? '')
);

const load = async () => {
  loading.value = true;
  loadError.value = '';
  const res = await store.fetchSetting(props.workspaceId);
  if (!res.success) {
    loadError.value = res.message || 'Gagal memuat pengaturan WhatsApp';
    loading.value = false;
    return;
  }
  await Promise.all([
    store.fetchDevices(props.workspaceId),
    store.fetchTemplates(props.workspaceId),
    store.fetchVariables(props.workspaceId),
    whatsappStore.availableWhatsapp.length
      ? Promise.resolve()
      : whatsappStore.onGetAvailableWhatsapp(),
  ]);
  loading.value = false;
};

const saveChannel = async (provider: 'GOWA' | 'EVERPRO', value: string | null) => {
  savingChannel.value = provider;
  await store.assignChannel(
    props.workspaceId,
    provider === 'GOWA' ? { wabaId: value } : { everproDeviceId: value }
  );
  savingChannel.value = null;
};

const toggleAutoreply = async (confirmed: boolean) => {
  autoreplyLoading.value = true;
  await store.confirmAutoreply(props.workspaceId, confirmed);
  autoreplyLoading.value = false;
};

const scrollTo = (section: 'channel' | 'binding') => {
  switchTarget.value = null;
  nextTick(() =>
    document
      .getElementById(`wa-section-${section}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  );
};

const confirmSwitch = async () => {
  if (!switchTarget.value) return;
  switching.value = true;
  const target = switchTarget.value;
  const res = await store.switchProvider(props.workspaceId, target);
  switching.value = false;
  if (res.success) {
    switchTarget.value = null;
    alertStore.setAlert(
      `Provider aktif sekarang ${target === 'EVERPRO' ? 'Everpro' : 'WhatsApp Gateway'}`,
      'success'
    );
    // workspace ini sedang aktif: kunci campaign & badge inbox ikut berubah
    authStore.setWorkspaceProvider(props.workspaceId, target);
  }
  // SWITCH_BLOCKED: modal tetap terbuka, blocker tampil dari store
};

const bindingTemplate = computed(
  () =>
    setting.value?.templateBindings.find(
      (b) => b.purpose === bindingPurpose.value
    ) ?? null
);

const saveBinding = async (payload: any) => {
  bindingSaving.value = true;
  bindingError.value = '';
  // PUT mengirim seluruh daftar purpose yang sudah ada + yang diubah
  const others = (setting.value?.templateBindings ?? [])
    .filter((b) => b.purpose !== payload.purpose && b.everproTemplateId)
    .map((b) => ({
      purpose: b.purpose,
      everproTemplateId: b.everproTemplateId,
      paramMapping: {
        header: b.paramMapping?.header ?? [],
        body: b.paramMapping?.body ?? [],
        buttons: b.paramMapping?.buttons ?? [],
      },
    }));
  const res = await store.saveBindings(props.workspaceId, [...others, payload]);
  bindingSaving.value = false;
  if (!res.success) {
    bindingError.value = res.message || 'Gagal menyimpan';
    return;
  }
  bindingWarnings.value = (res.data?.warnings ?? []).map(describeWarning);
  bindingPurpose.value = null;
  alertStore.setAlert('Template berhasil disimpan', 'success');
};

// Event WS dari layout: provider diganti dari tempat lain / binding tidak valid
const refreshOnEvent = (e: Event) => {
  const d = (e as CustomEvent).detail;
  if (!d || String(d.data?.workspaceId ?? '') !== String(props.workspaceId)) return;
  if (
    d.type === 'WHATSAPP_PROVIDER_CHANGED' ||
    d.type === 'WHATSAPP_TEMPLATE_BINDING_INVALID' ||
    d.type === 'WHATSAPP_CHANNEL_STATUS'
  ) {
    store.fetchSetting(props.workspaceId);
  }
};

onMounted(() => {
  window.addEventListener('wa-workspace-event', refreshOnEvent);
  load();
});
onBeforeUnmount(() =>
  window.removeEventListener('wa-workspace-event', refreshOnEvent)
);
</script>

<template>
  <div class="wa-tab">
    <div v-if="loading" class="card p-16 m-16-top" data-test="wa-loading">
      Memuat pengaturan WhatsApp...
    </div>
    <div v-else-if="loadError" class="card p-16 m-16-top" role="alert">
      <p class="danger m-8-bottom">{{ loadError }}</p>
      <ButtonCustom @click="load"><span>Coba lagi</span></ButtonCustom>
    </div>
    <template v-else-if="setting">
      <div class="card p-16 m-16-top" id="wa-section-channel">
        <h3 class="primary m-8-bottom">Koneksi & Provider Aktif</h3>
        <div class="d-flex gap-16 channel-row">
          <ChannelCard
            provider="GOWA"
            :active-provider="activeProvider"
            :current-number="gowaCurrent"
            :current-value="setting.wabaId"
            :options="gowaOptions"
            :saving="savingChannel === 'GOWA'"
            :allow-clear="false"
            empty-text="Belum ada nomor Gateway terpasang"
            @save="(v) => saveChannel('GOWA', v)"
            @activate="switchTarget = 'GOWA'" />
          <ChannelCard
            v-if="everproEnabled"
            provider="EVERPRO"
            :active-provider="activeProvider"
            :current-number="everproCurrent"
            :current-value="everpro?.deviceId ?? null"
            :options="everproOptions"
            :status="everpro?.status"
            :status-reason="everpro?.statusReason"
            :saving="savingChannel === 'EVERPRO'"
            show-autoreply
            :autoreply-confirmed="setting.autoReplyDisabledConfirmed"
            :autoreply-loading="autoreplyLoading"
            empty-text="Belum ada nomor Everpro terpasang"
            @save="(v) => saveChannel('EVERPRO', v)"
            @autoreply="toggleAutoreply"
            @activate="switchTarget = 'EVERPRO'" />
        </div>
        <p
          v-if="everproEnabled && store.devices.length === 0 && !everpro"
          class="fz-px-12 neutral-500 m-8-top"
          data-test="no-device">
          Belum ada device Everpro tersedia. Tambahkan akun Everpro untuk
          workspace ini di Pengaturan → Whatsapp Everpro, lalu sinkronkan device.
        </p>
      </div>

      <FollowupSettingCard :workspace-id="workspaceId" />

      <TemplateBindingTable
        v-if="everproEnabled"
        :bindings="setting.templateBindings"
        :templates="store.templates"
        :enabled="!!everpro"
        :warnings="bindingWarnings"
        @edit="(p) => { bindingError = ''; bindingPurpose = p; }" />
    </template>

    <ModalSwitchProvider
      v-if="switchTarget"
      :visible="!!switchTarget"
      :target="switchTarget"
      :workspace-name="workspaceName"
      :target-number="switchTargetNumber"
      :blockers="setting?.switchBlockers ?? []"
      :loading="switching"
      @close="switchTarget = null"
      @confirm="confirmSwitch"
      @goto="scrollTo" />

    <ModalTemplateBinding
      v-if="bindingPurpose"
      :visible="!!bindingPurpose"
      :purpose="bindingPurpose"
      :binding="bindingTemplate"
      :templates="store.templates"
      :variables="store.variables"
      :loading="bindingSaving"
      :server-error="bindingError"
      @close="bindingPurpose = null"
      @save="saveBinding" />
  </div>
</template>

<style scoped>
.channel-row {
  flex-wrap: wrap;
}
</style>
