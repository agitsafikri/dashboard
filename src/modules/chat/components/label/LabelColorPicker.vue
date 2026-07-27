<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  presetColors,
  isValidHex,
  normalizeHex,
  textColorOn,
} from '~/modules/chat/utils/labelColor';

const props = withDefaults(
  defineProps<{
    modelValue: string;
  }>(),
  {
    modelValue: '',
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const hexInput = ref(props.modelValue || '');
const hexError = ref('');

watch(
  () => props.modelValue,
  (val) => {
    if (val && val !== hexInput.value) hexInput.value = val;
  }
);

const isSelected = (color: string) =>
  props.modelValue?.toLowerCase() === color.toLowerCase();

const selectPreset = (color: string) => {
  hexError.value = '';
  hexInput.value = color;
  emit('update:modelValue', normalizeHex(color));
};

const applyHex = () => {
  const raw = hexInput.value;
  if (!raw) {
    hexError.value = '';
    return;
  }
  if (!isValidHex(raw)) {
    hexError.value = 'Format warna harus #RRGGBB';
    return;
  }
  hexError.value = '';
  const normalized = normalizeHex(raw);
  hexInput.value = normalized;
  emit('update:modelValue', normalized);
};

const previewColor = computed(() =>
  isValidHex(props.modelValue) ? normalizeHex(props.modelValue) : '#e4e9ec'
);
</script>

<template>
  <div class="d-flex flex-direction-column gap-10">
    <label class="fz-px-14 fw-bold">Warna <span class="danger">*</span></label>

    <div class="swatch-grid">
      <button
        v-for="color in presetColors"
        :key="color"
        type="button"
        class="swatch"
        :class="{ 'swatch--selected': isSelected(color) }"
        :style="{ backgroundColor: color }"
        @click="selectPreset(color)" />
    </div>

    <div class="d-flex align-items-center gap-10">
      <div class="flex-grow-1">
        <InputCustom
          v-model="hexInput"
          placeholder="#RRGGBB"
          :with-message="false"
          @blur="applyHex"
          @keyup.enter="applyHex" />
      </div>
      <span
        class="preview-chip"
        :style="{
          backgroundColor: previewColor,
          color: textColorOn(previewColor),
        }">
        Contoh
      </span>
    </div>
    <span v-if="hexError" class="danger fz-px-12">{{ hexError }}</span>
  </div>
</template>

<style scoped lang="scss">
.swatch-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
}

.swatch {
  width: 100%;
  aspect-ratio: 1 / 1;
  min-height: 28px;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    transform: scale(1.08);
  }

  &--selected {
    border-color: #111827;
    box-shadow: 0 0 0 2px #fff inset;
  }
}

.preview-chip {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
</style>
