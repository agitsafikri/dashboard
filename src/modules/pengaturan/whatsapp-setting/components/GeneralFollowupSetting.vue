<script setup lang="ts">
const store = useWhatsappSettingStore();
const loading = ref(false);
const saving = ref(false);
const value = ref<string>('5');
const touched = ref(false);

const MAX = 86400;
const parsed = computed(() =>
  /^\d+$/.test(value.value.trim()) ? Number(value.value) : NaN
);
const error = computed(() =>
  Number.isInteger(parsed.value) && parsed.value >= 0 && parsed.value <= MAX
    ? ''
    : `Isi bilangan bulat 0–${MAX}`
);

const load = async () => {
  loading.value = true;
  await store.onGetGlobalDelay();
  value.value = String(store.globalDelay);
  loading.value = false;
};

const submit = async () => {
  touched.value = true;
  if (error.value) return;
  saving.value = true;
  await store.onSetGlobalDelay(parsed.value);
  saving.value = false;
};

onMounted(load);
</script>

<template>
  <div class="card p-16">
    <h2 class="primary">Delay Follow-up Default</h2>
    <p class="m-8-y">
      Jeda (detik) antara order dibuat dan follow-up WhatsApp dikirim.
    </p>
    <div class="d-flex gap-16 align-items-start">
      <InputCustom
        class="w-max-400"
        label="Delay follow-up default (detik)"
        field-id="followup-delay-global"
        field-name="followup-delay-global"
        type="number"
        :min="0"
        :max="MAX"
        v-model="value"
        :loading="loading"
        :message-type="touched && error ? 'error' : 'info'"
        :message="touched ? error : ''" />
      <ButtonCustom
        class="m-24-top"
        label="Simpan"
        :loading="loading || saving"
        @click="submit">
        Simpan
      </ButtonCustom>
    </div>
    <p class="fz-px-12 m-8-top" style="color: #888">
      Berlaku untuk semua workspace yang tidak mengatur delay sendiri. Order
      yang sudah terjadwal tidak berubah. Di Everpro, follow-up di luar sesi 24
      jam memakai template berbayar; delay pendek menambah biaya.
    </p>
  </div>
</template>
