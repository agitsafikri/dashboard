<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListPengaturan />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: null
</route>
