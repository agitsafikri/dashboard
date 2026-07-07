<script setup lang="ts">
// page
</script>

<template>
  <DashboardContent>
    <CampaignList />
  </DashboardContent>
</template>

<route lang="yaml">
name: campaign
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  breadcrumb:
    - name: Campaign
      route: null
</route>
