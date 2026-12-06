<script setup lang="ts">
import { formatDateTime } from '~/functions/moment';
import {
  followupView,
  PROVIDER_LABEL,
} from '~/modules/pengaturan/whatsapp-setting/followup';

const props = defineProps({
  orderId: { type: String, required: true },
  followup: { type: Object, default: null },
});
const emit = defineEmits(['updated']);

const pesananStore = usePesananStore();
const confirming = ref(false);
const loading = ref(false);

const fmt = (v: any) => (v ? formatDateTime(v) : '-');
const view = computed(() => followupView(props.followup, fmt));
const providerName = computed(
  () => PROVIDER_LABEL[props.followup?.provider] || props.followup?.provider
);
const isEverpro = computed(() => props.followup?.provider === 'EVERPRO');

const resend = async () => {
  loading.value = true;
  const res = await pesananStore.onResendFollowup(props.orderId);
  loading.value = false;
  if (res?.success) {
    confirming.value = false;
    emit('updated', res.followup);
  } else {
    // 409 FOLLOWUP_NOT_RESENDABLE: status sudah berubah, muat ulang
    confirming.value = false;
    emit('updated', null);
  }
};
</script>

<template>
  <div v-if="followup" class="m-16-bottom">
    <div class="fw-bold border-bottom-1-solid-neutral p-8-y m-8-bottom">
      Follow-up WhatsApp
    </div>
    <div class="d-flex justify-content-space-between align-items-center gap-16">
      <div>
        <ChipCustom :type="view.tone" :text="view.text" />
        <div class="fz-px-12 m-4-top" style="color: #888">
          <span v-if="providerName">Provider: {{ providerName }}</span>
          <span v-if="followup.dueAt">
            · Jadwal: {{ fmt(followup.dueAt) }}</span
          >
          <span v-if="followup.sentAt">
            · Terkirim: {{ fmt(followup.sentAt) }}</span
          >
        </div>
      </div>
      <ButtonCustom
        v-if="followup.canResend"
        type="outline"
        color="primary"
        @click="confirming = true">
        Kirim Ulang
      </ButtonCustom>
    </div>
  </div>

  <ConfirmModal
    title="Follow-up"
    action="Kirim Ulang"
    action-verb="mengirim ulang"
    next-status=""
    variable=""
    :visible="confirming"
    :loading="loading"
    :show-tooltip="!isEverpro"
    @close-modal="confirming = false"
    @on-action="resend">
    <template #tooltip>
      Pesan template berbayar akan dikirim bila sesi 24 jam sudah tertutup.
    </template>
  </ConfirmModal>
</template>
