<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListPesanan />
  </DashboardContent>
</template>

<route lang="yaml">
name: pesanan
meta:
  parent: pesanan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  breadcrumb:
    - name: Pesanan
      route: null
</route>
