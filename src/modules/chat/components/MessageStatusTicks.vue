<script setup lang="ts">
// Centang status pesan keluar (Everpro). SENT ✓ abu, DELIVERED ✓✓ abu,
// READ/PLAYED ✓✓ biru, FAILED ⚠ merah + tooltip.
interface Props {
  status?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
}
const props = defineProps<Props>();

const normalized = computed(() => (props.status || '').toUpperCase());

const label = computed(() => {
  switch (normalized.value) {
    case 'SENT':
      return 'Terkirim';
    case 'DELIVERED':
      return 'Diterima';
    case 'READ':
    case 'PLAYED':
      return 'Dibaca';
    case 'FAILED':
      return props.errorMessage
        ? `Gagal: ${props.errorMessage}${props.errorCode ? ` (${props.errorCode})` : ''}`
        : 'Gagal terkirim';
    default:
      return '';
  }
});
const visible = computed(() => label.value !== '');
const isRead = computed(() => ['READ', 'PLAYED'].includes(normalized.value));
const isDouble = computed(() =>
  ['DELIVERED', 'READ', 'PLAYED'].includes(normalized.value)
);
</script>

<template>
  <span
    v-if="visible"
    class="status-ticks"
    :class="{
      'is-read': isRead,
      'is-failed': normalized === 'FAILED',
    }"
    :title="label"
    role="img"
    :aria-label="label">
    <template v-if="normalized === 'FAILED'">⚠</template>
    <template v-else>{{ isDouble ? '✓✓' : '✓' }}</template>
  </span>
</template>

<style scoped>
.status-ticks {
  font-size: 12px;
  line-height: 1;
  color: #8a8f98;
  letter-spacing: -2px;
  cursor: default;
}
.status-ticks.is-read {
  color: #1d9bf0;
}
.status-ticks.is-failed {
  color: #d93025;
  letter-spacing: 0;
}
</style>
