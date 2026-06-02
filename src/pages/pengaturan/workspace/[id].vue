<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <DetailWorkspace />
  </DashboardContent>
</template>

<route lang="yaml">
name: detail-workspace
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Workspace Management
      route: { name: 'pengaturan-workspace' }
    - name: Detail Workspace
      route: null
</route>
