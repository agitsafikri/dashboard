<script setup lang="ts">
import type {
  EverproAccountListItem,
  EverproAccountPayload,
} from '~/modules/pengaturan/whatsapp-everpro/types';

interface Props {
  /** null = tambah, ada = edit */
  account: Pick<EverproAccountListItem, 'id' | 'label' | 'clientKeyLast4'> | null;
}
const props = defineProps<Props>();
const emits = defineEmits<{ (e: 'close'): void; (e: 'saved'): void }>();

const store = useEverproStore();
const isEdit = computed(() => !!props.account);
const loading = ref(false);

// Secret sengaja tidak pernah diisi dari response: selalu mulai kosong.
const form = reactive({
  label: props.account?.label ?? '',
  clientKey: '',
  clientSecret: '',
});
const errors = reactive<Record<string, string>>({});

const secretHint = computed(() =>
  isEdit.value ? 'Kosongkan jika tidak ingin mengubah' : ''
);

const validate = () => {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (!form.label.trim()) errors.label = 'Label wajib diisi';
  if (!isEdit.value) {
    if (!form.clientKey.trim()) errors.clientKey = 'API Key wajib diisi';
    if (!form.clientSecret.trim())
      errors.clientSecret = 'API Secret Key wajib diisi';
  }
  return Object.keys(errors).length === 0;
};

const clearSecrets = () => {
  form.clientKey = '';
  form.clientSecret = '';
};

const submit = async () => {
  if (!validate()) return;
  loading.value = true;
  const payload: EverproAccountPayload = {
    label: form.label.trim(),
  };
  // kosong = tidak diubah (spec §5.3): field tidak dikirim sama sekali
  (['clientKey', 'clientSecret'] as const).forEach(
    (k) => {
      if (form[k].trim()) payload[k] = form[k].trim();
    }
  );
  const res = isEdit.value
    ? await store.onUpdate(props.account!.id, payload)
    : await store.onStore(payload);
  loading.value = false;
  if (res.success) {
    clearSecrets();
    emits('saved');
  } else if (res.code === 'EVERPRO_AUTH_FAILED') {
    errors.clientKey = 'Autentikasi gagal, periksa kembali';
    errors.clientSecret = 'Autentikasi gagal, periksa kembali';
  }
  // jangan biarkan secret tertinggal di memori form setelah submit gagal
  if (!res.success) clearSecrets();
};

const close = () => {
  clearSecrets();
  emits('close');
};
</script>

<template>
  <Modal class="form-modal" :visible="true" size="medium">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <span class="fw-bold">{{
          isEdit ? 'Ubah Akun Everpro' : 'Tambah Akun Everpro'
        }}</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <form :class="cls" autocomplete="off" @submit.prevent="submit">
        <InputCustom
          label="Label"
          field-id="everpro-label"
          field-name="everpro-label"
          required
          v-model="form.label"
          :message-type="errors.label ? 'error' : 'info'"
          :message="errors.label || ''"
          placeholder="Contoh: Toko A" />
        <InputCustom
          label="API Key"
          type="password"
          field-id="everpro-client-key"
          field-name="everpro-client-key"
          :required="!isEdit"
          v-model="form.clientKey"
          :message-type="errors.clientKey ? 'error' : 'info'"
          :message="
            errors.clientKey ||
            (isEdit && account?.clientKeyLast4
              ? `Saat ini: ••••${account.clientKeyLast4}. ${secretHint}`
              : secretHint)
          " />
        <InputCustom
          label="API Secret Key"
          type="password"
          field-id="everpro-client-secret"
          field-name="everpro-client-secret"
          :required="!isEdit"
          v-model="form.clientSecret"
          :message-type="errors.clientSecret ? 'error' : 'info'"
          :message="errors.clientSecret || secretHint" />
        <p class="fz-px-12 neutral-500 m-0" data-test="workspace-info">
          Nomor dari akun ini dipasang ke workspace di Pengaturan Workspace →
          tab WhatsApp.
        </p>
        <p class="fz-px-12 neutral-500 m-0">
          Callback Key dan Encryption Key diisi setelah akun berhasil ditambahkan,
          di halaman detail akun (setelah Webhook URL dipasang di Everpro).
        </p>
      </form>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          :disabled="loading"
          @click="close">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="primary" :loading="loading" @click="submit">
          <span>{{ isEdit ? 'Simpan' : 'Tambah' }}</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>
