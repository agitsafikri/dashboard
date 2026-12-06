<script setup lang="ts">
const store = useEverproStore();
onMounted(() => {
  store.probe();
});
</script>

<template>
  <DashboardContent>
    <ListEverpro />
  </DashboardContent>
</template>

<route lang="yaml">
name: pengaturan-whatsapp-everpro
meta:
  parent: pengaturan
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER']
  breadcrumb:
    - name: Pengaturan
      route: { name: 'pengaturan' }
    - name: Whatsapp Everpro
      route: null
</route>
