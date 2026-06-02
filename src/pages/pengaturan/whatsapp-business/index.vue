<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListWhatsappBusiness />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-whatsapp
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Whatsapp Business
      route: null
</route>
