<script setup lang="ts">
import { describeTemplateWarning } from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import {
  dedupeWarnings,
  setupBannerOf,
} from '~/modules/pengaturan/workspace-management/logic';

const props = defineProps<{
  warnings?: string[] | null;
  /** tautan "Atur variabel" (disembunyikan di halaman Template Official sendiri) */
  linkTo?: string;
  /** provider aktif + switchBlockers: workspace EVERPRO tampil daftar setup (R6, bukan penghalang) */
  provider?: string | null;
  blockers?: string[] | null;
}>();

const setup = computed(() => setupBannerOf(props.provider, props.blockers));
const items = computed(() =>
  dedupeWarnings(props.warnings, setup.value).map((code) => ({
    code,
    text: describeTemplateWarning(code),
  }))
);
</script>

<template>
  <div
    v-if="setup"
    class="warn p-12 m-8-bottom"
    role="status"
    data-test="everpro-setup-banner">
    <p class="fw-bold">⚠ {{ setup.title }}</p>
    <ul class="setup-list">
      <li v-for="i in setup.items" :key="i.code" :data-test="`setup-${i.code}`">
        {{ i.text }}
        <router-link v-if="i.href" :to="i.href" class="primary m-4-left">
          {{ i.linkLabel || 'Buka' }}
        </router-link>
      </li>
    </ul>
  </div>
  <div
    v-if="items.length"
    class="warn p-12 m-8-bottom"
    role="status"
    data-test="template-warnings">
    <p v-for="w in items" :key="w.code" :data-test="`tw-${w.code}`">
      ⚠ {{ w.text }}
      <router-link v-if="linkTo" :to="linkTo" class="primary m-4-left">
        Atur variabel
      </router-link>
    </p>
  </div>
</template>

<style scoped>
.warn {
  background: #fff4e5;
  border: 1px solid #f0c27b;
  border-radius: 6px;
}
.setup-list {
  margin: 4px 0 0 20px;
  list-style: disc;
}
</style>
