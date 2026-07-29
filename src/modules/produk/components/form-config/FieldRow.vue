<script setup lang="ts">
import arrowUp from 'icons/ArrowUp.vue';
import arrowDown from 'icons/ArrowDown.vue';
import pencilOutline from 'icons/PencilOutline.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import eyeOffOutline from 'icons/EyeOffOutline.vue';
import lockOutline from 'icons/LockOutline.vue';
import type { EditableField, ApiFieldError } from '../../types/formConfig';

const props = defineProps<{
  field: EditableField;
  order: number;
  isFirst: boolean;
  isLast: boolean;
  errors?: ApiFieldError[];
}>();

const emit = defineEmits<{
  (e: 'edit'): void;
  (e: 'delete'): void;
  (e: 'deactivate'): void;
  (e: 'move-up'): void;
  (e: 'move-down'): void;
}>();

const isSystem = () => props.field.fieldCategory === 'SYSTEM';
const usageText = () => {
  const u = props.field.usageCount;
  if (u === null || u === undefined) return '';
  if (u > 0) return `${u} pesanan memakai field ini — tidak dapat dihapus permanen`;
  return 'Belum dipakai — dapat dihapus permanen';
};
</script>

<template>
  <div
    class="field-row card d-flex align-items-center gap-12"
    :class="{ 'field-row--error': errors?.length, 'field-row--inactive': !field.isActive }">
    <!-- reorder -->
    <div class="d-flex flex-direction-column gap-2">
      <arrowUp
        class="w-18 h-18"
        :class="isFirst ? 'neutral' : 'primary cursor-pointer'"
        @click="!isFirst && emit('move-up')" />
      <arrowDown
        class="w-18 h-18"
        :class="isLast ? 'neutral' : 'primary cursor-pointer'"
        @click="!isLast && emit('move-down')" />
    </div>

    <span class="order-no fw-bold neutral-900">{{ order }}</span>

    <div class="flex-1 d-flex flex-direction-column gap-4">
      <div class="d-flex align-items-center gap-8 flex-wrap-wrap">
        <lock-outline v-if="isSystem()" class="w-16 h-16 neutral-900" />
        <span class="fw-bold">{{ field.label || '(tanpa label)' }}</span>
        <FieldTypeBadge :field-type="field.fieldType" />
        <span class="badge" :class="field.isRequired ? 'badge--req' : 'badge--opt'">
          {{ field.isRequired ? 'Wajib' : 'Opsional' }}
        </span>
        <span v-if="!field.isActive" class="badge badge--off">Nonaktif</span>
      </div>
      <p v-if="usageText()" class="fz-px-12 neutral-900 m-0">{{ usageText() }}</p>
      <div v-if="errors?.length" class="fz-px-12 danger">
        <p v-for="(e, i) in errors" :key="i" class="m-0">{{ e.message }}</p>
      </div>
    </div>

    <div class="d-flex align-items-center gap-12">
      <pencilOutline class="w-20 h-20 primary cursor-pointer" v-tooltip="'Ubah'" @click="emit('edit')" />
      <deleteOutline
        v-if="field.deletable"
        class="w-20 h-20 danger cursor-pointer"
        v-tooltip="'Hapus'"
        @click="emit('delete')" />
      <eyeOffOutline
        v-else-if="!field.deletable && field.fieldCategory === 'CUSTOM' && field.isActive"
        class="w-20 h-20 warning cursor-pointer"
        v-tooltip="'Nonaktifkan'"
        @click="emit('deactivate')" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.field-row {
  padding: 12px 16px;
  margin-bottom: 8px;
  &--error {
    border: 1px solid #c72d2d;
  }
  &--inactive {
    opacity: 0.7;
  }
}
.order-no {
  min-width: 20px;
  text-align: center;
}
.badge {
  padding: 1px 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 600;
  &--req {
    background: #fbeaea;
    color: #b42525;
  }
  &--opt {
    background: #eef2f6;
    color: #475569;
  }
  &--off {
    background: #fff4e3;
    color: #b85d00;
  }
}
</style>
