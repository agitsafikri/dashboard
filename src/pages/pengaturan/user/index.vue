<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListUserManagement />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-user
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: User Management
      route: null
</route>
