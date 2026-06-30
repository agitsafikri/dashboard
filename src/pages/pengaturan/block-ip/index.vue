<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListBlockIp />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-block-ip
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Block IP
      route: null
</route>
