<script setup lang="ts">
import { describeTemplateWarning } from '~/modules/pengaturan/workspace-management/whatsapp/labels';

const props = defineProps<{
  warnings?: string[] | null;
  /** tautan "Atur variabel" (disembunyikan di halaman Template Official sendiri) */
  linkTo?: string;
}>();

const items = computed(() =>
  (props.warnings ?? []).map((code) => ({
    code,
    text: describeTemplateWarning(code),
  }))
);
</script>

<template>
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
</style>
