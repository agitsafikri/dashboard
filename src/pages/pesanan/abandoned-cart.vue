<script setup lang="ts"></script>

<template>
  <DashboardContent>
    <ListAbandonedCart />
  </DashboardContent>
</template>

<route lang="yaml">
name: abandoned-cart
meta:
  parent: pesanan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  breadcrumb:
    - name: Pesanan
      route: { name: 'pesanan' }
    - name: Abandoned Cart
      route: null
</route>
