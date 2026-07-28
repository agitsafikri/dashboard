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

const setColor = (color: string) => {
  hexError.value = '';
  const normalized = normalizeHex(color);
  hexInput.value = normalized;
  emit('update:modelValue', normalized);
};

// Native color picker selalu mengembalikan #rrggbb yang valid
const onPickerInput = (e: Event) => {
  setColor((e.target as HTMLInputElement).value);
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
  setColor(raw);
};

// Nilai yang bisa dipakai <input type="color"> (harus selalu hex valid)
const pickerValue = computed(() =>
  isValidHex(props.modelValue) ? normalizeHex(props.modelValue) : '#3b82f6'
);

const previewColor = computed(() =>
  isValidHex(props.modelValue) ? normalizeHex(props.modelValue) : '#e4e9ec'
);
</script>

<template>
  <div class="d-flex flex-direction-column gap-10">
    <label class="fz-px-14 fw-bold">Warna <span class="danger">*</span></label>

    <!-- Color picker utama + hex + preview -->
    <div class="d-flex align-items-center gap-10">
      <label class="color-picker-swatch" :style="{ backgroundColor: pickerValue }">
        <input
          type="color"
          :value="pickerValue"
          class="color-picker-input"
          @input="onPickerInput" />
      </label>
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

    <!-- Warna cepat (preset) -->
    <div>
      <p class="fz-px-12 neutral-900 m-4-bottom">Warna cepat</p>
      <div class="swatch-grid">
        <button
          v-for="color in presetColors"
          :key="color"
          type="button"
          class="swatch"
          :class="{ 'swatch--selected': isSelected(color) }"
          :style="{ backgroundColor: color }"
          @click="setColor(color)" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.color-picker-swatch {
  position: relative;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 8px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  cursor: pointer;
  overflow: hidden;
}

.color-picker-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: none;
  opacity: 0;
  cursor: pointer;
}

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
