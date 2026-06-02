<script setup lang="ts">
const sidebarStore = useSidebarStore();
const authStore = useAuthStore();
const modal: Ref<string | null> = ref(null);
const loading: Ref<string | null> = ref(null);
const router = useRouter();
const alertStore = useAlertStore();

const listAction = [
  // {
  //   label: 'Edit Profile',
  //   action: () => {},
  // },
  {
    label: 'Keluar',
    action: () => openModal('logout'),
  },
];
const closeModal = () => {
  modal.value = null;
};

const openModal = (type: string) => {
  modal.value = type;
};

const logout = async () => {
  loading.value = 'logout';
  const response = await authStore.logout();
  if (response.success) {
    alertStore.setAlert(response.message, 'success');
    router.push({ name: 'login' });
  }
  closeModal();
};
</script>

<template>
  <Modal :visible="modal === 'logout'">
    <template #content="{ class: cls }">
      <div :class="cls">
        <p class="text-align-center p-16-x">Apakah anda yakin ingin keluar?</p>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div :class="cls" class="d-flex justify-content-center gap-10">
        <button class="btn-danger" @click="closeModal">Tidak</button>
        <button class="btn-primary" @click="logout">Ya</button>
      </div>
    </template>
  </Modal>
  <div
    class="sidebar-action"
    :class="{ show: sidebarStore.isSidebarActionOpen }">
    <div
      class="sidebar-action-item"
      v-for="action in listAction"
      :key="action.label">
      <p @click="action.action">{{ action.label }}</p>
    </div>
  </div>
</template>
