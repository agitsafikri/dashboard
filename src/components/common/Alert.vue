<script setup lang="ts">
const alertStore = useAlertStore();

/*
 * Penutupan otomatis sekarang dipegang alertStore, dengan satu timer yang
 * dibatalkan setiap kali alert baru muncul. Dulu komponen ini memasang timer
 * keduanya sendiri lewat `onUpdated` — timer yang tidak pernah dibatalkan dan
 * ikut menutup alert yang menyusul lebih cepat dari semestinya.
 */

</script>

<template>
  <div
    class="alert-container"
    :class="
      alertStore.show ? `alert-show ${alertStore.type}-alert` : `alert-hide`
    ">
    <div class="alert">
      <!-- <img
        v-if="alertStore.type === 'success'"
        src="@/images/icons/alert-success.svg"
        alt="" />
      <img v-else src="@/images/icons/alert-error.svg" alt="" /> -->
      {{ alertStore.message }}
    </div>
  </div>
</template>
