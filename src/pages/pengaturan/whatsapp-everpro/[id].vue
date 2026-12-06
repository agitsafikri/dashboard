<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <DetailEverproAccount />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-whatsapp-everpro-detail
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Whatsapp Everpro
      route: { name: 'pengaturan-whatsapp-everpro' }
    - name: Detail Akun
      route: null
</route>
