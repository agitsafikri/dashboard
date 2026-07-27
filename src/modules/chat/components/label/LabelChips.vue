<script setup lang="ts">
import { computed } from 'vue';
import type { LabelDto } from '~/modules/chat/types';
import { textColorOn } from '~/modules/chat/utils/labelColor';

const props = withDefaults(
  defineProps<{
    labels: LabelDto[];
    max?: number;
  }>(),
  {
    max: 3,
  }
);

const shown = computed(() => (props.labels || []).slice(0, props.max));
const hidden = computed(() =>
  Math.max(0, (props.labels?.length || 0) - props.max)
);
</script>

<template>
  <span
    v-if="labels && labels.length > 0"
    class="label-chips d-flex align-items-center flex-wrap-wrap gap-5">
    <span
      v-for="l in shown"
      :key="l.id"
      class="label-chip"
      :style="{ backgroundColor: l.colorHex, color: textColorOn(l.colorHex) }">
      {{ l.name }}
    </span>
    <span v-if="hidden > 0" class="label-chip label-chip--more">
      +{{ hidden }}
    </span>
  </span>
</template>

<style scoped lang="scss">
.label-chip {
  display: inline-flex;
  align-items: center;
  max-width: 140px;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &--more {
    background-color: #e4e9ec;
    color: #4b5563;
  }
}
</style>
