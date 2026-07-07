<script setup lang="ts">
// page
</script>

<template>
  <DashboardContent>
    <CampaignWizard />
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
