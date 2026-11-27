<script setup lang="ts">
import { useSidebarStore } from '~/stores/sidebarStore';
import { useOrderNotification } from '~/modules/pesanan/utils/useOrderNotification';

const sidebarStore = useSidebarStore();

/*
 * Dipasang di layout, bukan di halaman /pesanan: badge sidebar dan toast
 * order harus hidup di semua halaman dashboard. Koneksinya pun hidup
 * selama user berada di layout ini, bukan hanya saat daftar pesanan
 * terbuka.
 */
const orderNotification = useOrderNotification();
onMounted(orderNotification.start);
</script>

<template>
  <Sidebar />
  <main class="dashboard-layout" :class="{ full: !sidebarStore.isSidebarOpen }">
    <RouterView />
  </main>
</template>
