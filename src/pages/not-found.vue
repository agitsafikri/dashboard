<script setup lang="ts">
const router = useRouter();

const handleBackToDashboard = () => {
  router.push({ name: 'beranda' });
};
</script>

<template>
  <DashboardContent>
    <div
      class="d-flex flex-direction-column align-items-center justify-content-center h-100">
      <h1 class="fw-bold m-8-y" style="font-size: 5rem">404</h1>
      <p class="m-8-y">Halaman tidak ditemukan</p>
      <ButtonCustom color="primary" @click="handleBackToDashboard"
        >Kembali ke Dashboard</ButtonCustom
      >
    </div>
  </DashboardContent>
</template>

<style scoped>
.d-grid {
  display: grid;
}
.grid-template-columns-4 {
  grid-template-columns: repeat(4, 1fr);
}
@media (max-width: 768px) {
  .grid-template-columns-4 {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 480px) {
  .grid-template-columns-4 {
    grid-template-columns: 1fr;
  }
}
</style>

<route lang="yaml">
name: not-found
meta:
  layout: dashboardLayout
  requiredAuth: 1
  breadcrumb:
    - name: Not Found
      route: null
</route>
