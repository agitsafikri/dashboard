<script setup lang="ts">
import lockOutline from 'icons/LockOutline.vue';
import type { FormFieldType } from '../../types/formConfig';
import { fieldTypeLabel } from '../../utils/fieldTypeMeta';

defineProps<{
  fieldType: FormFieldType;
  locked?: boolean;
}>();
</script>

<template>
  <span class="type-badge d-flex align-items-center gap-4">
    <lock-outline v-if="locked" class="w-14 h-14" />
    <span>{{ fieldTypeLabel(fieldType) }}</span>
  </span>
</template>

<style scoped lang="scss">
.type-badge {
  display: inline-flex;
  padding: 2px 8px;
  border-radius: 6px;
  background-color: #eef2f6;
  color: #475569;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
</style>
