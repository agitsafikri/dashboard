<script setup lang="ts">
import { useSidebarStore } from '~/stores/sidebarStore';

const sidebarStore = useSidebarStore();
</script>

<template>
  <Sidebar />
  <main class="dashboard-layout" :class="{ full: !sidebarStore.isSidebarOpen }">
    <RouterView />
  </main>
</template>
