<script setup lang="ts">
import { computed } from 'vue';
import type { EditableField } from '../../types/formConfig';
import { useFormConfigStore } from '../../stores/formConfigStore';
import { effectivePlaceholder } from '../../utils/fieldTypeMeta';

const store = useFormConfigStore();
// Setelan tampilan hidup di produkStore, bukan di formConfigStore — dibaca
// langsung agar tidak perlu meneruskan props berlapis (TDD §4.5).
const produkStore = useProdukStore();

const activeFields = computed(() =>
  store.fields.filter((f) => f.isActive)
);

const hideFormLabel = computed(() => !!produkStore.item.hideFormLabel);

const optionList = (f: EditableField) =>
  (f.options || []).map((o) => ({ name: o.label, value: o.value }));

const isLocation = (t: string) => t === 'PROVINCE' || t === 'CITY' || t === 'DISTRICT';

const placeholderOf = (f: EditableField) =>
  effectivePlaceholder(f, hideFormLabel.value);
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
      <label v-if="!hideFormLabel" class="fz-px-14 fw-bold d-block m-4-bottom">
        {{ f.label || '(tanpa label)' }}
        <span v-if="f.isRequired" class="danger">*</span>
      </label>

      <TextAreaCustom
        v-if="f.fieldType === 'TEXTAREA'"
        :model-value="f.defaultValue || ''"
        :placeholder="placeholderOf(f)"
        disabled
        :with-message="false" />

      <SelectCustom
        v-else-if="f.fieldType === 'SELECT'"
        :list="optionList(f)"
        :selected="f.defaultValue || ''"
        :placeholder="placeholderOf(f) || 'Pilih salah satu'"
        disabled
        :with-message="false" />

      <SelectCustom
        v-else-if="isLocation(f.fieldType)"
        :list="[]"
        :selected="''"
        :placeholder="placeholderOf(f) || 'Pilih ' + f.label"
        disabled
        :with-message="false" />

      <InputCustom
        v-else
        :model-value="f.defaultValue || ''"
        :placeholder="placeholderOf(f)"
        disabled
        :with-message="false" />

      <p v-if="f.helpText" class="fz-px-12 neutral-900 m-4-top">{{ f.helpText }}</p>
    </div>
  </div>
</template>
