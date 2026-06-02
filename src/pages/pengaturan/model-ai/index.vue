<script setup lang="ts">
import check from 'icons/Check.vue';
import eye from 'icons/Eye.vue';
import eyeOff from 'icons/EyeOff.vue';

const masterStore = useMasterStore();
const loading = ref(false);
const showPassword = ref(false);

const getData = async () => {
  loading.value = true;
  await masterStore.onGetAI();
  loading.value = false;
};

const submitData = () => {
  masterStore.onStoreAI({
    key: masterStore.key,
  });
};

onMounted(() => {
  getData();
});
</script>

<template>
  <DashboardContent>
    <div class="card">
      <h2 class="primary">Model AI</h2>

      <div class="d-flex gap-16">
        <p class="fw-bold primary w-100 align-content-center">API Key</p>
        <InputCustom
          class="w-max-400"
          v-model="masterStore.key"
          placeholder="Masukkan key"
          :type="showPassword ? 'text' : 'password'"
          :with-message="false"
          :loading="loading">
          <template #suffix-icon="{ class: cls }" v-if="!showPassword">
            <eye :class="cls" @click="showPassword = !showPassword" />
          </template>
          <template #suffix-icon="{ class: cls }" v-else>
            <eye-off :class="cls" @click="showPassword = !showPassword" />
          </template>
        </InputCustom>
        <ButtonCustom label="Simpan" @click="submitData()" :loading="loading">
          <check />
        </ButtonCustom>
      </div>
    </div>
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-model-ai
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Model AI
      route: null
</route>
