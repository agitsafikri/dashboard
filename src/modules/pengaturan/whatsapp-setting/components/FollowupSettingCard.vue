<script setup lang="ts">
const route = useRoute();
const props = defineProps({
  workspaceId: { type: String, default: '' },
});
const idWorkspace = props.workspaceId || (route.params.id as string);

const store = useWhatsappSettingStore();
const loading = ref(false);
const saving = ref(false);
const touched = ref(false);
const mode = ref<'global' | 'custom'>('global');
const custom = ref('');

const MAX = 86400;
const followup = computed(() => store.setting?.followup);
const provider = computed(() => store.setting?.provider);

const parsed = computed(() =>
  /^\d+$/.test(custom.value.trim()) ? Number(custom.value) : NaN
);
const error = computed(() => {
  if (mode.value !== 'custom') return '';
  return Number.isInteger(parsed.value) &&
    parsed.value >= 0 &&
    parsed.value <= MAX
    ? ''
    : `Isi bilangan bulat 0–${MAX}`;
});

const effective = computed(() =>
  mode.value === 'global'
    ? (followup.value?.globalDefaultDelaySeconds ?? '-')
    : Number.isNaN(parsed.value)
      ? '-'
      : parsed.value
);

// Peringatan biaya: provider Everpro dan delay efektif pendek.
const showCostWarning = computed(
  () =>
    provider.value === 'EVERPRO' &&
    typeof effective.value === 'number' &&
    effective.value < 60
);

const syncFromSetting = () => {
  const d = followup.value?.delaySeconds;
  mode.value = d === null || d === undefined ? 'global' : 'custom';
  custom.value = d === null || d === undefined ? '' : String(d);
};

const load = async () => {
  loading.value = true;
  await store.onGetSetting(idWorkspace);
  syncFromSetting();
  loading.value = false;
};

const submit = async () => {
  touched.value = true;
  if (error.value) return;
  saving.value = true;
  const res = await store.onSaveFollowup(
    idWorkspace,
    mode.value === 'global' ? null : parsed.value
  );
  if (res.success) {
    touched.value = false;
    syncFromSetting();
  }
  saving.value = false;
};

onMounted(load);
</script>

<template>
  <div class="card p-16 m-16-top">
    <h3 class="primary m-8-bottom">Follow-up Order</h3>
    <div role="radiogroup" aria-label="Delay follow-up workspace">
      <label class="d-flex align-items-center gap-8 m-8-bottom">
        <input
          type="radio"
          name="followup-mode"
          value="global"
          v-model="mode"
          :disabled="loading" />
        Ikuti default global ({{
          followup?.globalDefaultDelaySeconds ?? '-'
        }}
        detik)
      </label>
      <label class="d-flex align-items-center gap-8 m-8-bottom">
        <input
          type="radio"
          name="followup-mode"
          value="custom"
          v-model="mode"
          :disabled="loading" />
        Atur khusus workspace
      </label>
    </div>
    <InputCustom
      v-if="mode === 'custom'"
      class="w-max-400"
      label="Delay (detik)"
      field-id="followup-delay-workspace"
      field-name="followup-delay-workspace"
      type="number"
      :min="0"
      :max="MAX"
      v-model="custom"
      :message-type="touched && error ? 'error' : 'info'"
      :message="touched ? error : ''" />
    <p class="m-8-y">
      Follow-up dikirim <b>{{ effective }} detik</b> setelah order dibuat.
      Dibatalkan kalau customer mengirim pesan order lebih dulu (dibalas pesan
      konfirmasi).
    </p>
    <div
      v-if="showCostWarning"
      role="alert"
      class="p-12 bg-warning m-8-bottom">
      ⚠ Di Everpro, follow-up di luar sesi 24 jam memakai template berbayar.
      Delay pendek membuat hampir semua order menerima follow-up template
      berbayar sebelum customer sempat chat. Pertimbangkan 60–180 detik untuk
      menghemat biaya.
    </div>
    <ButtonCustom :loading="loading || saving" @click="submit">
      Simpan
    </ButtonCustom>
  </div>
</template>
