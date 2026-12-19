<script setup lang="ts">
import {
  OFFICIAL_TEMPLATE_PATH,
  PURPOSE_LABEL,
  buildTemplateOptions,
  isMarketing,
  renderTemplateText,
} from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import type {
  BindingPurpose,
  TemplateBinding,
  WorkspaceTemplate,
} from '~/modules/pengaturan/workspace-management/whatsapp/types';

interface Props {
  visible: boolean;
  purpose: BindingPurpose | null;
  binding: TemplateBinding | null;
  templates: WorkspaceTemplate[];
  loading: boolean;
  /** pesan error dari server, tampil inline di modal (termasuk TEMPLATE_MAPPING_NOT_SET) */
  serverError?: string;
}
const props = defineProps<Props>();
const emits = defineEmits<{
  (
    e: 'save',
    payload: { purpose: BindingPurpose; everproTemplateId: string }
  ): void;
  (e: 'close'): void;
}>();

const templateId = ref('');
const touched = ref(false);

const template = computed(
  () => props.templates.find((t) => t.id === templateId.value) ?? null
);
// APPROVED non-AUTHENTICATION; setupStatus != READY tampil nonaktif "Belum di-setup"
const templateOptions = computed(() =>
  buildTemplateOptions(props.templates, true)
);

watch(
  () => props.visible,
  (v) => {
    if (!v) return;
    touched.value = false;
    const id = props.binding?.everproTemplateId ?? '';
    templateId.value = props.templates.some((t) => t.id === id) ? id : '';
  },
  { immediate: true }
);

const handleSelectTemplate = (item: any) => {
  if (item.disabled) return;
  templateId.value = item.value;
};

const bodyPreview = computed(() => {
  const text = template.value?.bodyText;
  return text ? renderTemplateText(text, []) : [];
});

// binding hanya menyimpan pilihan template; pemetaan di Template Official
const submit = () => {
  touched.value = true;
  if (!props.purpose || !template.value) return;
  emits('save', {
    purpose: props.purpose,
    everproTemplateId: template.value.id,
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
          v-if="templateOptions.length === 0"
          class="neutral-500 m-8-bottom"
          data-test="no-template">
          Belum ada template disetujui. Buat template di dashboard Everpro lalu
          sinkronkan dari halaman Template Official.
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

        <p class="fz-px-12 m-8-top" data-test="setup-link">
          <router-link :to="OFFICIAL_TEMPLATE_PATH" class="primary">
            Atur variabel di Template Official
          </router-link>
          <span class="neutral-500">
            — template yang belum di-setup tidak dapat dipilih.
          </span>
        </p>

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
