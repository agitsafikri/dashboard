<script setup lang="ts">
import {
  PURPOSE_LABEL,
  buttonParamEntries,
  isMarketing,
  renderTemplateText,
  sampleValue,
  VARIABLE_FALLBACK_LABEL,
} from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import type {
  BindingPurpose,
  TemplateBinding,
  TemplateVariable,
  WorkspaceTemplate,
} from '~/modules/pengaturan/workspace-management/whatsapp/types';

interface Props {
  visible: boolean;
  purpose: BindingPurpose | null;
  binding: TemplateBinding | null;
  templates: WorkspaceTemplate[];
  variables: TemplateVariable[];
  loading: boolean;
  /** pesan error dari server, tampil inline di modal */
  serverError?: string;
}
const props = defineProps<Props>();
const emits = defineEmits<{
  (e: 'close'): void;
  (e: 'save', payload: any): void;
}>();

const templateId = ref('');
const header = ref<string[]>([]);
const body = ref<string[]>([]);
const buttons = ref<Record<string, string[]>>({});
const touched = ref(false);

const template = computed(
  () => props.templates.find((t) => t.id === templateId.value) ?? null
);
const templateOptions = computed(() =>
  props.templates.map((t) => ({
    name: `${t.name} (${t.language}) · ${t.category}`,
    value: t.id,
  }))
);
const variableOptions = computed(() =>
  props.variables.map((v) => ({
    name: v.label || VARIABLE_FALLBACK_LABEL[v.key] || v.key,
    value: v.key,
  }))
);
const labelOf = (key: string) =>
  variableOptions.value.find((o) => o.value === key)?.name ?? key;

const btnEntries = computed(() => buttonParamEntries(template.value));

const resetMapping = (t: WorkspaceTemplate | null, existing?: any) => {
  const fill = (n: number, src?: string[]) =>
    Array.from({ length: n }, (_, i) => src?.[i] ?? '');
  header.value = fill(t?.headerParamCount ?? 0, existing?.header);
  body.value = fill(t?.bodyParamCount ?? 0, existing?.body);
  const next: Record<string, string[]> = {};
  buttonParamEntries(t).forEach((b) => {
    const prev = (existing?.buttons ?? []).find(
      (x: any) => String(x.index) === b.index
    );
    next[b.index] = fill(b.count, prev?.params);
  });
  buttons.value = next;
};

watch(
  () => props.visible,
  (v) => {
    if (!v) return;
    touched.value = false;
    const id = props.binding?.everproTemplateId ?? '';
    templateId.value = props.templates.some((t) => t.id === id) ? id : '';
    resetMapping(template.value, props.binding?.paramMapping);
  },
  { immediate: true }
);

const handleSelectTemplate = (item: any) => {
  if (item.value === templateId.value) return;
  templateId.value = item.value;
  resetMapping(template.value);
};

const allMapped = computed(
  () =>
    [
      ...header.value,
      ...body.value,
      ...Object.values(buttons.value).flat(),
    ].every(Boolean) && !!template.value
);

// Preview body: placeholder disorot, terisi dengan contoh data.
const bodyPreview = computed(() => {
  const text = template.value?.bodyText;
  if (!text) return [];
  const labels = props.variables;
  return renderTemplateText(
    text,
    body.value.map((k) =>
      k ? sampleValue(k, labels.find((v) => v.key === k)?.label) : ''
    )
  );
});

const submit = () => {
  touched.value = true;
  if (!allMapped.value || !props.purpose || !template.value) return;
  emits('save', {
    purpose: props.purpose,
    everproTemplateId: template.value.id,
    paramMapping: {
      header: header.value,
      body: body.value,
      buttons: btnEntries.value.map((b) => ({
        index: b.index,
        params: buttons.value[b.index],
      })),
    },
  });
};
</script>

<template>
  <Modal
    :visible="visible"
    size="medium"
    position="center"
    overflow="auto"
    @close-modal="emits('close')">
    <template #header="{ class: cls }">
      <div :class="cls">
        <span class="fw-bold">
          Atur Template {{ purpose ? PURPOSE_LABEL[purpose] : '' }}
        </span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls" class="p-16">
        <div
          v-if="serverError"
          role="alert"
          class="inline-error p-12 m-8-bottom"
          data-test="binding-error">
          {{ serverError }}
        </div>

        <p
          v-if="templates.length === 0"
          class="neutral-500 m-8-bottom"
          data-test="no-template">
          Belum ada template disetujui. Buat template di dashboard Everpro lalu
          sinkronkan dari halaman detail akun Everpro.
        </p>

        <SelectCustom
          label="Template"
          field-id="binding-template"
          field-name="binding-template"
          placeholder="Pilih template disetujui"
          is-search
          :list="templateOptions"
          :selected="templateId"
          :ro-value="
            templateOptions.find((o) => o.value === templateId)?.name ?? ''
          "
          :message="touched && !template ? 'Pilih template' : ''"
          :message-type="touched && !template ? 'error' : 'info'"
          @select="handleSelectTemplate" />

        <template v-if="template">
          <div
            v-if="isMarketing(template.category)"
            role="alert"
            class="warn p-8 m-8-y"
            data-test="marketing-warning">
            ⚠ Biaya kategori Marketing lebih tinggi dari Utility.
          </div>

          <div v-if="template.bodyText" class="preview p-12 m-8-y">
            <p class="fz-px-12 neutral-500">Isi template</p>
            <p data-test="body-preview">
              <template v-for="(p, i) in bodyPreview" :key="i">
                <mark v-if="p.variable">{{ p.text }}</mark>
                <span v-else>{{ p.text }}</span>
              </template>
            </p>
          </div>

          <div v-if="header.length" class="m-8-y">
            <p class="fw-bold m-4-bottom">Variabel Header</p>
            <SelectCustom
              v-for="(_, i) in header"
              :key="`h${i}`"
              :label="`{{${i + 1}}}`"
              :field-id="`map-h-${i}`"
              :field-name="`map-h-${i}`"
              placeholder="Pilih variabel order"
              :list="variableOptions"
              :selected="header[i]"
              :ro-value="header[i] ? labelOf(header[i]) : ''"
              :message="touched && !header[i] ? 'Wajib dipetakan' : ''"
              :message-type="touched && !header[i] ? 'error' : 'info'"
              @select="(v: any) => (header[i] = v.value)" />
          </div>
          <div v-if="body.length" class="m-8-y">
            <p class="fw-bold m-4-bottom">Variabel Body</p>
            <SelectCustom
              v-for="(_, i) in body"
              :key="`b${i}`"
              :label="`{{${i + 1}}}`"
              :field-id="`map-b-${i}`"
              :field-name="`map-b-${i}`"
              placeholder="Pilih variabel order"
              :list="variableOptions"
              :selected="body[i]"
              :ro-value="body[i] ? labelOf(body[i]) : ''"
              :message="touched && !body[i] ? 'Wajib dipetakan' : ''"
              :message-type="touched && !body[i] ? 'error' : 'info'"
              @select="(v: any) => (body[i] = v.value)" />
          </div>
          <div v-for="b in btnEntries" :key="`btn${b.index}`" class="m-8-y">
            <p class="fw-bold m-4-bottom">Variabel Tombol #{{ b.index }}</p>
            <SelectCustom
              v-for="(_, i) in buttons[b.index]"
              :key="`btn${b.index}-${i}`"
              :label="`{{${i + 1}}}`"
              :field-id="`map-btn-${b.index}-${i}`"
              :field-name="`map-btn-${b.index}-${i}`"
              placeholder="Pilih variabel order"
              :list="variableOptions"
              :selected="buttons[b.index][i]"
              :ro-value="
                buttons[b.index][i] ? labelOf(buttons[b.index][i]) : ''
              "
              :message="touched && !buttons[b.index][i] ? 'Wajib dipetakan' : ''"
              :message-type="
                touched && !buttons[b.index][i] ? 'error' : 'info'
              "
              @select="(v: any) => (buttons[b.index][i] = v.value)" />
          </div>
        </template>

        <p class="fz-px-12 neutral-500 m-8-top">
          Dipakai saat follow-up/konfirmasi harus dikirim di luar sesi 24 jam
          (berbayar). Di dalam sesi, sistem memakai Template Chat biasa
          (gratis).
        </p>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          :disabled="loading"
          @click="emits('close')">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom color="primary" :loading="loading" @click="submit">
          <span>Simpan</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.inline-error {
  background: #fdecea;
  color: #b71c1c;
  border-radius: 6px;
}
.warn {
  background: #fff4e5;
  border: 1px solid #f0c27b;
  border-radius: 6px;
}
.preview {
  background: #f5f7f8;
  border-radius: 6px;
  white-space: pre-wrap;
}
mark {
  background: #fff3a3;
  padding: 0 2px;
  border-radius: 3px;
}
</style>
