<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import arrowUp from 'icons/ArrowUp.vue';
import arrowDown from 'icons/ArrowDown.vue';
import deleteOutline from 'icons/DeleteOutline.vue';
import plus from 'icons/Plus.vue';
import type { FieldOption } from '../../types/formConfig';

const props = withDefaults(
  defineProps<{
    modelValue: FieldOption[] | null;
    disabled?: boolean;
    maxOptions?: number;
  }>(),
  {
    disabled: false,
    maxOptions: 100,
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: FieldOption[]): void;
}>();

interface Row extends FieldOption {
  _id: string;
  _valueTouched: boolean;
}

const genId = () => `opt-${Math.random().toString(36).slice(2)}`;

const rows = ref<Row[]>([]);

// Sinkronisasi masuk (hindari loop dengan membandingkan bentuk ringkas)
watch(
  () => props.modelValue,
  (val) => {
    const incoming = (val || []).map((o) => ({ label: o.label, value: o.value }));
    const current = rows.value.map((r) => ({ label: r.label, value: r.value }));
    if (JSON.stringify(incoming) === JSON.stringify(current)) return;
    rows.value = (val || []).map((o) => ({
      ...o,
      _id: genId(),
      _valueTouched: !!o.value,
    }));
    if (rows.value.length === 0) addRow();
  },
  { immediate: true }
);

const slugify = (s: string) =>
  s.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');

const duplicateValues = computed(() => {
  const seen = new Map<string, number>();
  rows.value.forEach((r) => {
    const key = r.value.trim().toLowerCase();
    if (key) seen.set(key, (seen.get(key) || 0) + 1);
  });
  return seen;
});

const isDuplicate = (r: Row) => {
  const key = r.value.trim().toLowerCase();
  return !!key && (duplicateValues.value.get(key) || 0) > 1;
};

const commit = () => {
  emit(
    'update:modelValue',
    rows.value.map((r) => ({ label: r.label, value: r.value }))
  );
};

const onLabelInput = (r: Row) => {
  if (!r._valueTouched) r.value = slugify(r.label);
  commit();
};

const onValueInput = (r: Row) => {
  r._valueTouched = true;
  commit();
};

const addRow = () => {
  if (rows.value.length >= props.maxOptions) return;
  rows.value.push({ label: '', value: '', _id: genId(), _valueTouched: false });
  commit();
};

const removeRow = (i: number) => {
  if (rows.value.length <= 1) return;
  rows.value.splice(i, 1);
  commit();
};

const move = (i: number, dir: -1 | 1) => {
  const to = i + dir;
  if (to < 0 || to >= rows.value.length) return;
  const [m] = rows.value.splice(i, 1);
  rows.value.splice(to, 0, m);
  commit();
};

const canAdd = computed(() => rows.value.length < props.maxOptions);
</script>

<template>
  <div class="options-editor">
    <label class="fz-px-14 fw-bold m-8-bottom d-block">Pilihan</label>

    <div
      v-for="(row, i) in rows"
      :key="row._id"
      class="d-flex align-items-start gap-8 m-8-bottom">
      <div class="d-flex flex-direction-column gap-4">
        <arrowUp
          class="w-18 h-18 cursor-pointer"
          :class="i === 0 || disabled ? 'neutral' : 'primary'"
          @click="!disabled && i !== 0 && move(i, -1)" />
        <arrowDown
          class="w-18 h-18 cursor-pointer"
          :class="i === rows.length - 1 || disabled ? 'neutral' : 'primary'"
          @click="!disabled && i !== rows.length - 1 && move(i, 1)" />
      </div>
      <div class="flex-1">
        <InputCustom
          :model-value="row.label"
          placeholder="Label pilihan"
          :disabled="disabled"
          :with-message="false"
          @update:model-value="(v: string) => { row.label = v; onLabelInput(row); }" />
      </div>
      <div class="flex-1">
        <InputCustom
          :model-value="row.value"
          placeholder="Nilai (value)"
          :disabled="disabled"
          :error="isDuplicate(row)"
          :message="isDuplicate(row) ? 'Nilai pilihan tidak boleh sama.' : ''"
          :message-type="'error'"
          @update:model-value="(v: string) => { row.value = v; onValueInput(row); }" />
      </div>
      <deleteOutline
        class="w-20 h-20 m-8-top"
        :class="rows.length <= 1 || disabled ? 'neutral' : 'danger cursor-pointer'"
        @click="!disabled && removeRow(i)" />
    </div>

    <ButtonCustom
      color="neutral"
      type="outline"
      class="m-4-top"
      :disabled="disabled || !canAdd"
      @click="addRow">
      <plus class="w-16 h-16" />
      <span>Tambah Pilihan</span>
    </ButtonCustom>
    <p v-if="!canAdd" class="fz-px-12 neutral-900 m-4-top">
      Maksimum {{ maxOptions }} pilihan.
    </p>
  </div>
</template>
