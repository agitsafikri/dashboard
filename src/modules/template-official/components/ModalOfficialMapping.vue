<script setup lang="ts">
import {
  buildDraft,
  draftComplete,
  draftHasOrderVariable,
  renderDraftPreview,
  variableGroups,
} from '~/modules/template-official/logic';
import { isMarketing } from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import type { OfficialTemplate } from '~/modules/template-official/types';
import type { TemplateVariable } from '~/modules/pengaturan/workspace-management/whatsapp/types';

const props = defineProps<{
  visible: boolean;
  workspaceId: string;
  template: OfficialTemplate;
  variables: TemplateVariable[];
  canManage: boolean;
}>();
const emits = defineEmits<{ (e: 'close'): void; (e: 'saved'): void }>();

const store = useOfficialTemplateStore();
const draft = ref(buildDraft(null));
const serverError = ref('');
const confirmDelete = ref(false);

const readOnly = computed(() => !props.canManage);
const groups = computed(() => variableGroups(props.variables));

// Opsi dengan penanda grup di label (SelectCustom tidak punya optgroup).
const options = computed(() => [
  ...groups.value.order.map((v) => ({
    name: `Dari Order · ${v.label || v.key}`,
    value: v.key,
  })),
  ...groups.value.contact.map((v) => ({
    name: `Dari Kontak · ${v.label || v.key}`,
    value: v.key,
  })),
]);
const roLabel = (key: string) =>
  options.value.find((o) => o.value === key)?.name ?? '';

watch(
  () => props.template,
  (t) => {
    draft.value = buildDraft(t, t?.mapping);
    serverError.value = '';
    confirmDelete.value = false;
  },
  { immediate: true }
);

const complete = computed(() => draftComplete(draft.value));
const needsOrder = computed(() =>
  draftHasOrderVariable(draft.value, props.variables)
);
const canSave = computed(
  () => props.canManage && complete.value && !store.saving
);
const hasMapping = computed(
  () => !!props.template.setupStatus && props.template.setupStatus !== 'NOT_CONFIGURED'
);
const preview = computed(() =>
  props.template.bodyText
    ? renderDraftPreview(props.template.bodyText, draft.value.body)
    : []
);

const save = async () => {
  if (!canSave.value) return;
  serverError.value = '';
  const res = await store.saveMapping(props.workspaceId, props.template.id, {
    header: draft.value.header,
    body: draft.value.body,
    buttons: draft.value.buttons.map((b) => ({
      index: b.index,
      params: b.params,
    })),
  });
  if (res.success) {
    useAlertStore().setAlert('Pemetaan variabel tersimpan', 'success');
    emits('saved');
  } else {
    serverError.value = res.message || 'Gagal menyimpan pemetaan';
  }
};

const remove = async () => {
  serverError.value = '';
  const res = await store.deleteMapping(props.workspaceId, props.template.id);
  if (res.success) {
    useAlertStore().setAlert('Pemetaan dihapus', 'success');
    emits('saved');
  } else {
    confirmDelete.value = false;
    serverError.value = res.message || 'Gagal menghapus pemetaan';
  }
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
          {{ readOnly ? 'Variabel' : 'Atur Variabel' }} ·
          {{ template.name }} ({{ template.language }})
        </span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls" class="p-16">
        <div
          v-if="serverError"
          role="alert"
          class="inline-error p-12 m-8-bottom"
          data-test="mapping-error">
          {{ serverError }}
        </div>
        <div
          v-if="template.setupStatus === 'OUTDATED'"
          role="status"
          class="warn p-8 m-8-bottom"
          data-test="outdated-note">
          Jumlah variabel template berubah setelah sinkron. Atur ulang
          pemetaan.
        </div>
        <div
          v-if="isMarketing(template.category)"
          role="alert"
          class="warn p-8 m-8-bottom"
          data-test="marketing-warning">
          ⚠ Biaya kategori Marketing lebih tinggi dari Utility.
        </div>
        <p v-if="readOnly" class="neutral-500 fz-px-12 m-8-bottom">
          Mode baca-saja. Hanya OWNER dan ADMIN yang dapat mengubah.
        </p>

        <div v-if="template.bodyText" class="preview p-12 m-8-y">
          <p class="fz-px-12 neutral-500">Pratinjau isi</p>
          <p data-test="body-preview">
            <template v-for="(p, i) in preview" :key="i">
              <mark v-if="p.variable">{{ p.text }}</mark>
              <span v-else>{{ p.text }}</span>
            </template>
          </p>
        </div>

        <p
          v-if="draft.header.length + draft.body.length + draft.buttons.length === 0"
          class="neutral-500 m-8-y">
          Template ini tidak memiliki variabel.
        </p>

        <div v-if="draft.header.length" class="m-8-y">
          <p class="fw-bold m-4-bottom">Variabel Header</p>
          <SelectCustom
            v-for="(_, i) in draft.header"
            :key="`h${i}`"
            :label="`{{${i + 1}}}`"
            :field-id="`map-h-${i}`"
            :field-name="`map-h-${i}`"
            placeholder="Pilih variabel"
            :list="options"
            :selected="draft.header[i]"
            :ro-value="roLabel(draft.header[i])"
            :disabled="readOnly"
            @select="(v: any) => (draft.header[i] = v.value)" />
        </div>
        <div v-if="draft.body.length" class="m-8-y">
          <p class="fw-bold m-4-bottom">Variabel Body</p>
          <SelectCustom
            v-for="(_, i) in draft.body"
            :key="`b${i}`"
            :label="`{{${i + 1}}}`"
            :field-id="`map-b-${i}`"
            :field-name="`map-b-${i}`"
            placeholder="Pilih variabel"
            :list="options"
            :selected="draft.body[i]"
            :ro-value="roLabel(draft.body[i])"
            :disabled="readOnly"
            @select="(v: any) => (draft.body[i] = v.value)" />
        </div>
        <div v-for="b in draft.buttons" :key="`btn${b.index}`" class="m-8-y">
          <p class="fw-bold m-4-bottom">Variabel Tombol #{{ b.index }}</p>
          <SelectCustom
            v-for="(_, i) in b.params"
            :key="`btn${b.index}-${i}`"
            :label="`{{${i + 1}}}`"
            :field-id="`map-btn-${b.index}-${i}`"
            :field-name="`map-btn-${b.index}-${i}`"
            placeholder="Pilih variabel"
            :list="options"
            :selected="b.params[i]"
            :ro-value="roLabel(b.params[i])"
            :disabled="readOnly"
            @select="(v: any) => (b.params[i] = v.value)" />
        </div>

        <p
          v-if="needsOrder || template.requiresOrder"
          class="note fz-px-12 m-8-top"
          data-test="order-note">
          Butuh order aktif pada percakapan: variabel “Dari Order” hanya
          terisi bila percakapan punya order aktif.
        </p>
        <p v-if="draft.header.length + draft.body.length + draft.buttons.length > 0 && !complete && !readOnly"
          class="fz-px-12 neutral-500 m-4-top" data-test="incomplete-hint">
          Isi semua variabel untuk menyimpan.
        </p>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div
        class="d-flex justify-content-space-between align-items-center gap-10"
        :class="cls">
        <div>
          <template v-if="canManage && hasMapping">
            <ButtonCustom
              v-if="!confirmDelete"
              type="outline"
              color="danger"
              data-test="btn-delete-mapping"
              @click="confirmDelete = true">
              <span>Hapus Pemetaan</span>
            </ButtonCustom>
            <div v-else class="d-flex align-items-center gap-8">
              <span class="fz-px-12">Hapus pemetaan ini?</span>
              <ButtonCustom
                color="danger"
                :loading="store.deleting"
                data-test="btn-confirm-delete"
                @click="remove">
                <span>Ya, hapus</span>
              </ButtonCustom>
              <ButtonCustom
                type="outline"
                color="primary"
                :disabled="store.deleting"
                @click="confirmDelete = false">
                <span>Batal</span>
              </ButtonCustom>
            </div>
          </template>
        </div>
        <div class="d-flex gap-10">
          <ButtonCustom
            type="outline"
            color="danger"
            :disabled="store.saving"
            @click="emits('close')">
            <span>{{ readOnly ? 'Tutup' : 'Batal' }}</span>
          </ButtonCustom>
          <ButtonCustom
            v-if="canManage"
            color="primary"
            :loading="store.saving"
            :disabled="!canSave"
            data-test="btn-save-mapping"
            @click="save">
            <span>Simpan</span>
          </ButtonCustom>
        </div>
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
.note {
  background: #e8f1fb;
  color: #174a7c;
  padding: 8px;
  border-radius: 6px;
}
mark {
  background: #fff3a3;
  padding: 0 2px;
  border-radius: 3px;
}
</style>
