<script setup lang="ts">
import { computed } from 'vue';
import type { EditableField } from '../../types/formConfig';
import { useFormConfigStore } from '../../stores/formConfigStore';

const store = useFormConfigStore();

const activeFields = computed(() =>
  store.fields.filter((f) => f.isActive)
);

const optionList = (f: EditableField) =>
  (f.options || []).map((o) => ({ name: o.label, value: o.value }));

const isLocation = (t: string) => t === 'PROVINCE' || t === 'CITY' || t === 'DISTRICT';
</script>

<template>
  <div class="card">
    <p class="primary fw-bold m-8-bottom">Pratinjau Form</p>
    <p class="fz-px-12 neutral-900 m-16-bottom">
      Pratinjau bersifat indikatif — tampilan pada halaman checkout dapat sedikit berbeda.
    </p>

    <div v-if="activeFields.length === 0" class="neutral-900 fz-px-14">
      Belum ada field aktif untuk dipratinjau.
    </div>

    <div v-for="f in activeFields" :key="f._localId" class="m-16-bottom">
      <label class="fz-px-14 fw-bold d-block m-4-bottom">
        {{ f.label || '(tanpa label)' }}
        <span v-if="f.isRequired" class="danger">*</span>
      </label>

      <TextAreaCustom
        v-if="f.fieldType === 'TEXTAREA'"
        :model-value="f.defaultValue || ''"
        :placeholder="f.placeholder || ''"
        disabled
        :with-message="false" />

      <SelectCustom
        v-else-if="f.fieldType === 'SELECT'"
        :list="optionList(f)"
        :selected="f.defaultValue || ''"
        :placeholder="f.placeholder || 'Pilih salah satu'"
        disabled
        :with-message="false" />

      <SelectCustom
        v-else-if="isLocation(f.fieldType)"
        :list="[]"
        :selected="''"
        :placeholder="f.placeholder || 'Pilih ' + f.label"
        disabled
        :with-message="false" />

      <InputCustom
        v-else
        :model-value="f.defaultValue || ''"
        :placeholder="f.placeholder || ''"
        disabled
        :with-message="false" />

      <p v-if="f.helpText" class="fz-px-12 neutral-900 m-4-top">{{ f.helpText }}</p>
    </div>
  </div>
</template>
