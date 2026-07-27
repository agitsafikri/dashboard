<script setup lang="ts">
// page
</script>

<template>
  <DashboardContent>
    <LabelManager />
  </DashboardContent>
</template>

<route lang="yaml">
name: chat-label
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  breadcrumb:
    - name: Chat
      route: { name: 'chat' }
    - name: Label
      route: null
</route>
