<script setup lang="ts">
/*
 * QA manual (Pengaturan Workspace > WhatsApp > Koneksi & Provider Aktif):
 * 1. Batal saat blocked: pilih provider lain yang punya blocker -> modal blocker -> Batal.
 *    Harap: kartu aktif tetap "Provider aktif", kartu lain tetap "Gunakan sebagai provider aktif".
 *    Sama untuk tautan "Perbaiki"/"Buka pengaturan" dan SWITCH_BLOCKED.
 * 2. Batal saat tidak blocked: pilih provider lain -> modal konfirmasi -> Batal. Tampilan tidak berubah.
 * 3. Pindah sukses: GOWA -> Everpro, konfirmasi. Tanda "Provider aktif" pindah ke Everpro.
 * 4. Pindah balik: Everpro -> GOWA, konfirmasi (dan coba Batal). Tanda pindah/tetap benar.
 */
import {
  PROVIDER_LABEL,
  isProviderChecked,
} from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import type { SelectOption } from '~/modules/pengaturan/workspace-management/whatsapp/types';

interface Props {
  provider: 'GOWA' | 'EVERPRO';
  /** provider aktif workspace */
  activeProvider: string;
  /** nomor terpasang (sudah diformat) atau null */
  currentNumber: string | null;
  currentValue: string | null;
  options: SelectOption[];
  status?: string | null;
  statusReason?: string | null;
  saving?: boolean;
  /** hanya Everpro: checkbox konfirmasi auto-reply */
  showAutoreply?: boolean;
  autoreplyConfirmed?: boolean;
  autoreplyLoading?: boolean;
  emptyText: string;
  /** false = nomor tidak bisa dikosongkan (Gateway: wabaId wajib) */
  allowClear?: boolean;
  /** radio "jadikan aktif" dinonaktifkan (mis. GOWA tanpa nomor, D-W6) */
  activateDisabled?: boolean;
  activateHint?: string | null;
}
const props = defineProps<Props>();
const emits = defineEmits<{
  (e: 'save', value: string | null): void;
  (e: 'activate'): void;
  (e: 'autoreply', value: boolean): void;
}>();

const isActive = computed(() =>
  isProviderChecked(props.activeProvider, props.provider)
);

// Radio hanya cerminan provider aktif dari store. Klik tidak boleh mengubah
// state native: kembalikan centang lalu serahkan keputusan ke modal.
// Radio tanpa `name` bersama tidak saling mencabut centang antar kartu.
const handleActivate = (e: Event) => {
  (e.target as HTMLInputElement).checked = isActive.value;
  emits('activate');
};
const selected = ref<string>(props.currentValue ?? '');
watch(
  () => props.currentValue,
  (v) => (selected.value = v ?? '')
);

// Nomor provider aktif tidak boleh dilepas: opsi "Kosongkan" dimatikan.
const list = computed<SelectOption[]>(() =>
  isActive.value || !props.allowClear
    ? props.options
    : [{ name: 'Kosongkan', value: '' }, ...props.options]
);
const selectedName = computed(
  () => list.value.find((o) => o.value === selected.value)?.name ?? ''
);
const dirty = computed(() => selected.value !== (props.currentValue ?? ''));

const statusLabel = computed(() => {
  if (!props.status) return '';
  return props.status === 'CONNECTED' ? 'Terhubung' : 'Terputus';
});

const handleSelect = (item: any) => {
  selected.value = item.value;
};
</script>

<template>
  <div class="channel-card card p-16" :class="{ 'is-active': isActive }">
    <div class="d-flex justify-content-space-between align-items-center">
      <p class="fw-bold primary">{{ PROVIDER_LABEL[provider] }}</p>
      <ChipCustom
        v-if="statusLabel"
        :text="statusLabel"
        :type="status === 'CONNECTED' ? 'success' : 'danger'" />
    </div>
    <p class="m-8-y" data-test="channel-number">
      <template v-if="currentNumber">{{ currentNumber }}</template>
      <span v-else class="neutral-500">{{ emptyText }}</span>
    </p>
    <p v-if="statusReason" class="danger fz-px-12 m-8-bottom">
      {{ statusReason }}
    </p>

    <SelectCustom
      :label="'Ganti nomor'"
      :field-id="`select-${provider}`"
      :field-name="`select-${provider}`"
      placeholder="Pilih nomor"
      :list="list"
      :selected="selected"
      :ro-value="selectedName"
      @select="handleSelect" />
    <p v-if="isActive" class="fz-px-12 neutral-500 m-4-bottom">
      Nomor provider aktif tidak bisa dikosongkan.
    </p>
    <ButtonCustom
      class="m-8-bottom"
      :disabled="!dirty"
      :loading="saving"
      @click="emits('save', selected || null)">
      <span>Simpan Nomor</span>
    </ButtonCustom>

    <label v-if="showAutoreply" class="d-flex align-items-start gap-8 m-8-bottom">
      <input
        type="checkbox"
        :checked="autoreplyConfirmed"
        :disabled="autoreplyLoading"
        data-test="autoreply-confirm"
        @change="emits('autoreply', ($event.target as HTMLInputElement).checked)" />
      <span class="fz-px-12">
        Saya sudah mematikan auto-reply / AI agent Everpro untuk nomor ini.
        Nomor yang sama tidak bisa aktif di Gateway dan Everpro bersamaan.
      </span>
    </label>

    <label class="d-flex align-items-center gap-8 provider-radio">
      <input
        type="radio"
        :value="provider"
        :checked="isActive"
        :disabled="isActive || activateDisabled"
        data-test="provider-radio"
        @change="handleActivate" />
      <span>{{ isActive ? 'Provider aktif' : 'Gunakan sebagai provider aktif' }}</span>
    </label>
    <p
      v-if="activateHint && !isActive"
      class="fz-px-12 neutral-500 m-4-top"
      data-test="activate-hint">
      {{ activateHint }}
    </p>
  </div>
</template>

<style scoped>
.channel-card {
  flex: 1 1 320px;
  min-width: 0;
  border: 1px solid transparent;
}
.channel-card.is-active {
  border-color: #1e7e34;
}
</style>
