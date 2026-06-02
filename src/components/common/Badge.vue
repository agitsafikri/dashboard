<script setup lang="ts">
import { computed } from 'vue';
interface Props {
  variant?: 'open' | 'pending' | 'closed' | 'paid' | 'unpaid';
  label?: string;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'open',
  label: '',
});

const colorMap = {
  open: 'secondary',
  pending: 'danger',
  closed: 'cancel',
  paid: 'success',
  unpaid: 'danger',
} as const;

const color = computed(() => colorMap[props.variant]);
const displayLabel = computed(() => props.label || props.variant.toUpperCase());
</script>

<template>
  <span
    :class="`
      badge
      ${color}-200-bg
      ${color}
      text-uppercase
      fz-px-12
      fw-bold
      p-12-x
      p-4-y
      border-radius-10
      d-inline-block
    `">
    {{ displayLabel }}
  </span>
</template>
