<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import closeIcon from 'icons/Close.vue';
import lockOutline from 'icons/LockOutline.vue';
import type { EditableField, CustomFieldType } from '../../types/formConfig';
import { selectableFieldTypes, needsOptions, maxValueLength, fieldTypeLabel } from '../../utils/fieldTypeMeta';
import { useFormConfigStore } from '../../stores/formConfigStore';

const props = defineProps<{
  visible: boolean;
  localId: string | null;
}>();

const emit = defineEmits<{ (e: 'close', applied?: boolean): void }>();

const store = useFormConfigStore();

const draft = ref<EditableField | null>(null);
const errors = ref<Record<string, string>>({});

watch(
  () => [props.localId, props.visible] as const,
  () => {
    if (!props.visible || !props.localId) {
      draft.value = null;
      return;
    }
    const src = store.fields.find((f) => f._localId === props.localId);
    draft.value = src ? JSON.parse(JSON.stringify(src)) : null;
    if (draft.value && draft.value.fieldCategory === 'CUSTOM' && !draft.value.validation) {
      draft.value.validation = {};
    }
    errors.value = {};
  },
  { immediate: true }
);

const isCustom = computed(() => draft.value?.fieldCategory === 'CUSTOM');
const isTextType = computed(
  () => draft.value?.fieldType === 'TEXT' || draft.value?.fieldType === 'TEXTAREA'
);

const can = (attr: string) => draft.value?.editableAttributes?.includes(attr) ?? false;

const onSelectType = (item: { name: string; value: string }) => {
  if (!draft.value) return;
  const next = item.value as CustomFieldType;
  const prev = draft.value.fieldType;
  if (next === prev) return;

  const hadOptions = (draft.value.options?.length ?? 0) > 0;
  if (hadOptions && !needsOptions(next)) {
    const ok = window.confirm(
      'Mengubah tipe akan menghapus daftar pilihan yang sudah dibuat. Lanjutkan?'
    );
    if (!ok) return;
  }
  draft.value.fieldType = next;
  draft.value.options = needsOptions(next) ? draft.value.options ?? [] : null;
};

const setOptions = (opts: any) => {
  if (draft.value) draft.value.options = opts;
};

const toNum = (v: any): number | undefined => {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = Number(v);
  return Number.isNaN(n) ? undefined : n;
};

function validate(): boolean {
  const e: Record<string, string> = {};
  const d = draft.value;
  if (!d) return false;

  const label = (d.label || '').trim();
  if (!label) e.label = 'Label field wajib diisi.';
  else if (label.length > 150) e.label = 'Label maksimum 150 karakter.';

  if ((d.placeholder || '').length > 200) e.placeholder = 'Placeholder maksimum 200 karakter.';

  if (isCustom.value) {
    if (!d.fieldType) e.fieldType = 'Tipe field wajib dipilih.';

    if (needsOptions(d.fieldType)) {
      const opts = d.options || [];
      if (opts.length < 1) e.options = 'Minimal satu pilihan wajib diisi.';
      else {
        const incomplete = opts.some((o) => !o.label.trim() || !o.value.trim());
        if (incomplete) e.options = 'Label dan nilai pilihan wajib diisi.';
        const values = opts.map((o) => o.value.trim().toLowerCase());
        if (new Set(values).size !== values.length)
          e.options = 'Nilai pilihan tidak boleh sama.';
      }
      if (d.defaultValue) {
        const inOpts = (d.options || []).some((o) => o.value === d.defaultValue);
        if (!inOpts) e.defaultValue = 'Nilai bawaan harus salah satu pilihan yang tersedia.';
      }
    }

    if (isTextType.value && d.validation) {
      const min = toNum(d.validation.minLength);
      const max = toNum(d.validation.maxLength);
      const cap = maxValueLength(d.fieldType);
      if (min !== undefined && max !== undefined && min > max)
        e.validation = 'Panjang minimum tidak boleh lebih besar dari maksimum.';
      if (max !== undefined && max > cap)
        e.validation = `Panjang maksimum untuk tipe ini adalah ${cap}.`;
    }
  }

  errors.value = e;
  return Object.keys(e).length === 0;
}

function apply() {
  if (!validate() || !draft.value) return;
  const d = draft.value;
  // Normalisasi validation kosong menjadi null
  if (d.validation) {
    const min = toNum(d.validation.minLength);
    const max = toNum(d.validation.maxLength);
    d.validation =
      min === undefined && max === undefined && !d.validation.pattern
        ? null
        : { ...(min !== undefined ? { minLength: min } : {}), ...(max !== undefined ? { maxLength: max } : {}), ...(d.validation.pattern ? { pattern: d.validation.pattern } : {}) };
  }
  const i = store.fields.findIndex((f) => f._localId === d._localId);
  if (i >= 0) store.fields[i] = { ...d, _dirty: true };
  emit('close', true);
}
</script>

<template>
  <Modal :visible="visible" size="medium" position="center" overflow="auto">
    <template #header="{ class: cls }">
      <div :class="cls" class="d-flex align-items-center justify-content-space-between">
        <span class="fw-bold">{{ isCustom ? 'Ubah Field' : 'Detail Field Sistem' }}</span>
        <closeIcon class="cursor-pointer neutral-900" @click="emit('close')" />
      </div>
    </template>

    <template #content="{ class: cls }">
      <div v-if="draft" :class="cls" class="d-flex flex-direction-column gap-16 p-8-y">
        <!-- SYSTEM: sebagian baca-saja -->
        <div
          v-if="!isCustom"
          class="neutral-100-bg card d-flex flex-direction-column gap-8">
          <div class="d-flex align-items-center gap-8">
            <lock-outline class="w-16 h-16 neutral-900" />
            <span class="fz-px-12 neutral-900">
              Sebagian atribut field sistem tidak dapat diubah.
            </span>
          </div>
          <div class="d-flex gap-16 fz-px-14">
            <div><span class="neutral-900">Kunci:</span> <b>{{ draft.fieldKey }}</b></div>
            <div><span class="neutral-900">Tipe:</span> <b>{{ fieldTypeLabel(draft.fieldType) }}</b></div>
          </div>
        </div>

        <InputCustom
          v-model="draft.label"
          label="Label"
          required
          :disabled="!can('label')"
          :error="!!errors.label"
          :message="errors.label"
          :message-type="'error'"
          placeholder="Masukkan label field" />

        <InputCustom
          :model-value="draft.placeholder || ''"
          label="Placeholder"
          :disabled="!can('placeholder')"
          :error="!!errors.placeholder"
          :message="errors.placeholder"
          :message-type="'error'"
          placeholder="Teks bantuan di dalam input"
          @update:model-value="draft.placeholder = $event" />

        <!-- Wajib Diisi: tersedia untuk semua field (aktif bila diizinkan editableAttributes) -->
        <div class="d-flex gap-24 align-items-center">
          <SwitchButton
            :value="draft.isRequired"
            label="Wajib Diisi"
            :disabled="!can('isRequired')"
            @input="draft.isRequired = $event" />
          <SwitchButton
            v-if="isCustom"
            :value="draft.isActive"
            label="Aktif"
            :disabled="!can('isActive')"
            @input="draft.isActive = $event" />
        </div>
        <p v-if="!can('isRequired')" class="fz-px-12 neutral-900 m-0">
          Status wajib field ini dikelola sistem dan tidak dapat diubah.
        </p>

        <!-- CUSTOM saja -->
        <template v-if="isCustom">
          <SelectCustom
            label="Tipe Field"
            required
            :list="selectableFieldTypes"
            :selected="draft.fieldType"
            :ro-value="fieldTypeLabel(draft.fieldType)"
            :disabled="!can('fieldType')"
            :error="!!errors.fieldType"
            :message="errors.fieldType"
            :message-type="'error'"
            placeholder="Pilih tipe field"
            @select="onSelectType($event)" />

          <OptionsEditor
            v-if="needsOptions(draft.fieldType)"
            :model-value="draft.options"
            :max-options="100"
            :disabled="!can('options')"
            @update:model-value="setOptions" />
          <p v-if="errors.options" class="danger fz-px-12">{{ errors.options }}</p>

          <InputCustom
            v-if="needsOptions(draft.fieldType)"
            :model-value="draft.defaultValue || ''"
            label="Nilai Bawaan (opsional)"
            :disabled="!can('defaultValue')"
            :error="!!errors.defaultValue"
            :message="errors.defaultValue"
            :message-type="'error'"
            placeholder="Salah satu value pilihan"
            @update:model-value="draft.defaultValue = $event" />

          <template v-if="isTextType && draft.validation">
            <div class="d-flex gap-16">
              <div class="flex-1">
                <InputCustom
                  v-model="draft.validation.minLength"
                  type="number"
                  label="Panjang Minimum"
                  :min="0"
                  placeholder="0" />
              </div>
              <div class="flex-1">
                <InputCustom
                  v-model="draft.validation.maxLength"
                  type="number"
                  label="Panjang Maksimum"
                  :min="0"
                  placeholder="—" />
              </div>
            </div>
            <p v-if="errors.validation" class="danger fz-px-12">{{ errors.validation }}</p>
          </template>
        </template>
      </div>
    </template>

    <template #action="{ class: cls }">
      <div :class="cls" class="d-flex justify-content-end gap-10">
        <ButtonCustom color="danger" type="outline" @click="emit('close')">Batal</ButtonCustom>
        <ButtonCustom color="primary" @click="apply">Terapkan</ButtonCustom>
      </div>
    </template>
  </Modal>
</template>
