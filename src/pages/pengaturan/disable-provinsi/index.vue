<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListProvinceException />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-disable-provinsi
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Disable Provinsi
      route: null
</route>
