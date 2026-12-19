<script setup lang="ts">
const authStore = useAuthStore();
const router = useRouter();
// Blast belum didukung untuk provider EVERPRO (spec §6.9)
const blocked = computed(
  () => authStore.user.activeWorkspace?.whatsappProvider === 'EVERPRO'
);
onMounted(() => {
  if (blocked.value) router.replace({ name: 'campaign' });
});
</script>

<template>
  <DashboardContent>
    <CampaignWizard v-if="!blocked" />
  </DashboardContent>
</template>

<route lang="yaml">
name: campaign-buat
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  breadcrumb:
    - name: Campaign
      route: campaign
    - name: Buat Campaign
      route: null
</route>
