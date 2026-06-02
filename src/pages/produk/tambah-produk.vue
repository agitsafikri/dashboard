<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <FormProduk />
  </DashboardContent>
</template>

<route lang="yaml">
name: tambah-produk
meta:
  parent: produk
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  breadcrumb:
    - name: Produk
      route: { name: 'produk' }
    - name: Tambah Produk
      route: null
</route>
