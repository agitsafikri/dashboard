<script setup lang="ts">
import type {
  EverproAccountListItem,
  EverproAccountPayload,
} from '~/modules/pengaturan/whatsapp-everpro/types';

interface Props {
  /** null = tambah, ada = edit */
  account: Pick<
    EverproAccountListItem,
    'id' | 'label' | 'workspaceId' | 'clientKeyLast4'
  > | null;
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
  callbackKey: '',
  encryptionKey: '',
  workspaceId: (props.account?.workspaceId ?? null) as number | null,
});
const errors = reactive<Record<string, string>>({});

const secretHint = computed(() =>
  isEdit.value ? 'Kosongkan jika tidak ingin mengubah' : ''
);

const validate = () => {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (!form.label.trim()) errors.label = 'Label wajib diisi';
  if (!form.workspaceId) errors.workspaceId = 'Workspace wajib dipilih';
  if (!isEdit.value) {
    if (!form.clientKey.trim()) errors.clientKey = 'Client Key wajib diisi';
    if (!form.clientSecret.trim())
      errors.clientSecret = 'Client Secret wajib diisi';
    if (!form.callbackKey.trim())
      errors.callbackKey = 'Callback Key wajib diisi';
    if (!form.encryptionKey.trim())
      errors.encryptionKey = 'Encryption Key wajib diisi';
  }
  return Object.keys(errors).length === 0;
};

const clearSecrets = () => {
  form.clientKey = '';
  form.clientSecret = '';
  form.callbackKey = '';
  form.encryptionKey = '';
};

const submit = async () => {
  if (!validate()) return;
  loading.value = true;
  const payload: EverproAccountPayload = {
    label: form.label.trim(),
    workspaceId: form.workspaceId,
  };
  // kosong = tidak diubah (spec §5.3): field tidak dikirim sama sekali
  (['clientKey', 'clientSecret', 'callbackKey', 'encryptionKey'] as const).forEach(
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
  } else if (res.code === 'EVERPRO_ACCOUNT_ALREADY_ASSIGNED') {
    errors.workspaceId = 'Workspace ini sudah memiliki akun Everpro';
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

onMounted(() => {
  if (store.workspaces.length === 0) store.onWorkspaceOptions();
});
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
        <SelectCustom
          label="Workspace"
          required
          :list="store.workspaces"
          :selected="form.workspaceId"
          placeholder="Pilih workspace"
          :message-type="errors.workspaceId ? 'error' : 'info'"
          :message="errors.workspaceId || ''"
          @select="(e: any) => (form.workspaceId = e.value)" />
        <InputCustom
          label="Client Key"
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
          label="Client Secret"
          type="password"
          field-id="everpro-client-secret"
          field-name="everpro-client-secret"
          :required="!isEdit"
          v-model="form.clientSecret"
          :message-type="errors.clientSecret ? 'error' : 'info'"
          :message="errors.clientSecret || secretHint" />
        <InputCustom
          label="Callback Key"
          type="password"
          field-id="everpro-callback-key"
          field-name="everpro-callback-key"
          :required="!isEdit"
          v-model="form.callbackKey"
          :message-type="errors.callbackKey ? 'error' : 'info'"
          :message="errors.callbackKey || secretHint" />
        <InputCustom
          label="Encryption Key"
          type="password"
          field-id="everpro-encryption-key"
          field-name="everpro-encryption-key"
          :required="!isEdit"
          v-model="form.encryptionKey"
          :message-type="errors.encryptionKey ? 'error' : 'info'"
          :message="errors.encryptionKey || secretHint" />
        <p class="fz-px-12 neutral-500 m-0">
          Callback Key dan Encryption Key diambil dari Everpro Dashboard → API /
          App Integration. Nilai tidak ditampilkan kembali setelah disimpan.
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
