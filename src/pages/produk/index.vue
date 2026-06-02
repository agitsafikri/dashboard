<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListProduk />
  </DashboardContent>
</template>

<route lang="yaml">
name: produk
meta:
  parent: produk
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  breadcrumb:
    - name: Produk
      route: null
</route>
