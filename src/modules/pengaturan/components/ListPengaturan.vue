<script setup lang="ts">
import accountCogOutline from 'icons/AccountCogOutline.vue';
import officeBuildingCogOutline from 'icons/OfficeBuildingCogOutline.vue';
import cloudCogOutline from 'icons/CloudCogOutline.vue';
import whatsapp from 'icons/Whatsapp.vue';
import timerOutline from 'icons/TimerOutline.vue';
import shieldOffOutline from 'icons/ShieldOffOutline.vue';
import mapMarkerOffOutline from 'icons/MapMarkerOffOutline.vue';

const everproStore = useEverproStore();
onMounted(() => {
  // 404 dari API = flag backend mati → menu disembunyikan
  everproStore.probe();
});

const allMenu = [
  {
    title: 'User Management',
    route: { name: 'pengaturan-user' },
    icon: 'account-cog-outline',
    caption: 'Tambah, hapus, atau ubah user',
  },
  {
    title: 'Workspace Management',
    route: { name: 'pengaturan-workspace' },
    icon: 'office-building-cog-outline',
    caption: 'Tambah, hapus, atau ubah workspace',
  },
  {
    title: 'Model AI',
    route: { name: 'pengaturan-model-ai' },
    icon: 'cloud-cog-outline',
    caption: 'Kelola model AI agar sistem dapat berfungsi secara optimal',
  },
  {
    title: 'Whatsapp Business',
    route: { name: 'pengaturan-whatsapp' },
    icon: 'whatsapp',
    caption: 'Tambah, hapus, atau ubah Whatsapp Business',
  },
  {
    title: 'Whatsapp Everpro',
    route: { name: 'pengaturan-whatsapp-everpro' },
    icon: 'whatsapp',
    caption: 'Kelola akun, device, dan template Everpro',
    requiresEverpro: true,
  },
  {
    title: 'Delay Follow-up',
    route: { name: 'pengaturan-followup-delay' },
    icon: 'timer-outline',
    caption: 'Atur delay default follow-up order WhatsApp',
  },
  {
    title: 'Block IP',
    route: { name: 'pengaturan-block-ip' },
    icon: 'shield-off-outline',
    caption: 'Kelola daftar IP yang diblokir',
  },
  {
    title: 'Disable Provinsi',
    route: { name: 'pengaturan-disable-provinsi' },
    icon: 'map-marker-off-outline',
    caption: 'Kelola daftar provinsi yang dinonaktifkan',
  },
];
const settingsMenu = computed(() =>
  allMenu.filter((m: any) => !m.requiresEverpro || everproStore.enabled !== false)
);
</script>

<template>
  <div class="settings card">
    <div
      class="setting d-flex align-items-center justify-content-space-between p-18"
      v-for="setting in settingsMenu"
      :key="setting.title">
      <div class="info d-flex align-items-center">
        <div class="icon m-16-right">
          <accountCogOutline v-if="setting.icon === 'account-cog-outline'" />
          <officeBuildingCogOutline
            v-if="setting.icon === 'office-building-cog-outline'" />
          <cloudCogOutline v-if="setting.icon === 'cloud-cog-outline'" />
          <whatsapp v-if="setting.icon === 'whatsapp'" />
          <timerOutline v-if="setting.icon === 'timer-outline'" />
          <shieldOffOutline v-if="setting.icon === 'shield-off-outline'" />
          <mapMarkerOffOutline v-if="setting.icon === 'map-marker-off-outline'" />
        </div>
        <div>
          <div class="title fw-bold primary">
            {{ setting.title }}
          </div>
          <div class="caption black">
            {{ setting.caption }}
          </div>
        </div>
      </div>
      <router-link :to="setting.route">
        <ButtonCustom color="primary" type="outline"> Kelola </ButtonCustom>
      </router-link>
    </div>
  </div>
</template>
