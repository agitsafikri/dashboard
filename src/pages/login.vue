<script setup lang="ts">
import eye from 'icons/Eye.vue';
import eyeOff from 'icons/EyeOff.vue';
import logoFull from '~/assets/images/logo-full.png';
import { loginModel, useAuthStore } from '~/modules/auth/stores/authStore';
import { useAlertStore } from '~/stores/alertStore';
const showPassword = ref(false);
const pageLoading = ref(false);
const modal: Ref<string | null> = ref(null);
const loading: Ref<string | null> = ref(null);
const authStore = useAuthStore();
const alertStore = useAlertStore();
const sidebarStore = useSidebarStore();
const router = useRouter();

const openModal = (type: string) => {
  modal.value = type;
};

const closeModal = () => {
  modal.value = null;
};

const submitData = async (): Promise<void> => {
  loading.value = 'submit';
  const payload = { ...loginModel };
  const response = await authStore.login(payload);
  if (response.success) {
    alertStore.setAlert(response.message, 'success');
    sidebarStore.setMenus(authStore.user.role);
    router.push({ name: 'beranda' });
  } else {
    alertStore.setAlert(response.message, 'danger');
  }
  loading.value = null;
};

onMounted(() => {
  pageLoading.value = true;
  setTimeout(() => {
    pageLoading.value = false;
  }, 1000);
});
</script>

<template>
  <Modal :visible="modal === 'forget-password'">
    <template #content="{ class: cls }">
      <div :class="cls">
        <p class="text-align-center p-16-x">
          Harap hubungi admin untuk mereset password anda
        </p>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div :class="cls" class="d-flex justify-content-center">
        <button class="btn-secondary" @click="closeModal">Tutup</button>
      </div>
    </template>
  </Modal>
  <div
    class="login-page d-flex justify-content-center h-dvh-100 align-items-center neutral-bg">
    <div
      class="card d-flex flex-direction-column align-items-center justify-content-space-around w-340 p-48-y">
      <div class="logo h-max-200">
        <img class="h-max-40 w-auto" :src="logoFull" alt="Logo" />
      </div>
      <form
        class="login-form d-flex flex-direction-column align-items-center justify-content-center w-p-100 m-32-y">
        <InputCustom
          label="Username"
          field-id="username"
          :loading="pageLoading"
          placeholder="Masukkan username anda"
          v-model="loginModel.username"
          :disabled="loading === 'submit'"
          required />
        <InputCustom
          label="Password"
          field-id="password"
          :loading="pageLoading"
          :type="showPassword ? 'text' : 'password'"
          v-model="loginModel.password"
          placeholder="Masukkan password anda"
          :disabled="loading === 'submit'"
          required>
          <template #suffix-icon="{ class: cls }" v-if="!showPassword">
            <eye :class="cls" @click="showPassword = !showPassword" />
          </template>
          <template #suffix-icon="{ class: cls }" v-else>
            <eye-off :class="cls" @click="showPassword = !showPassword" />
          </template>
        </InputCustom>
        <span
          class="forget-password text-align-right d-inline-block w-p-100 fz-px-12 fw-500 m-8-y cursor-pointer"
          @click="openModal('forget-password')"
          >Lupa Password?</span
        >
      </form>
      <button
        class="btn-secondary m-8-bottom w-240"
        @click="submitData()"
        :disabled="loading === 'submit'">
        Log in
      </button>
    </div>
  </div>
</template>

<route lang="yaml">
name: login
meta:
  parent: login
  layout: default
  requiredAuth: 2
</route>
