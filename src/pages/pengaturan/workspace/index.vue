<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListWorkspaceManagement />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-workspace
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Workspace Management
      route: null
</route>
