<script setup lang="ts">
// Penanda provider WhatsApp pada percakapan/pesan. Gowa = abu, Everpro = hijau.
interface Props {
  provider?: string | null;
}
const props = defineProps<Props>();

const meta = computed(() => {
  switch ((props.provider || '').toUpperCase()) {
    case 'EVERPRO':
      return { label: 'Everpro', bg: '#e6f4ea', color: '#1e7e34' };
    case 'GOWA':
      return { label: 'Gateway', bg: '#eceff1', color: '#546e7a' };
    case 'CLOUD_API':
      return { label: 'Cloud API', bg: '#e6f4ea', color: '#1e7e34' };
    default:
      return null;
  }
});
</script>

<template>
  <span
    v-if="meta"
    class="provider-badge"
    :style="{ background: meta.bg, color: meta.color }">
    {{ meta.label }}
  </span>
</template>

<style scoped>
.provider-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  white-space: nowrap;
}
</style>
