<script setup lang="ts">
const authStore = useAuthStore();
const workspaceId = computed(() => String(authStore.user.activeWorkspace.id));
</script>

<template>
  <DashboardContent>
    <ListWorkspaceTemplateChat :workspace-id="workspaceId" />
  </DashboardContent>
</template>

<route lang="yaml">
name: template-chat
meta:
  layout: dashboardLayout
  requiredAuth: 1
  breadcrumb:
    - name: Template Chat
      route: null
</route>
