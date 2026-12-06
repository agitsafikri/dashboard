<script setup lang="ts">
import {
  buttonParamEntries,
  isMarketing,
  renderTemplateText,
} from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import type { WorkspaceTemplate } from '~/modules/pengaturan/workspace-management/whatsapp/types';

interface Props {
  visible: boolean;
  conversationId: string;
  workspaceId: string;
  /** nama kontak, dipakai sebagai isian awal variabel pertama */
  contactName?: string;
}
const props = defineProps<Props>();
const emits = defineEmits<{
  (e: 'close'): void;
  (e: 'sent'): void;
}>();

import { useChatStore } from '~/modules/chat/store/chatStore';
const waStore = useWorkspaceWhatsappStore();
const chatStore = useChatStore();
const alertStore = useAlertStore();

const loadingList = ref(false);
const sending = ref(false);
const touched = ref(false);
const error = ref('');
const templateId = ref('');
const header = ref<string[]>([]);
const body = ref<string[]>([]);
const buttons = ref<Record<string, string[]>>({});

const template = computed<WorkspaceTemplate | null>(
  () => waStore.templates.find((t) => t.id === templateId.value) ?? null
);
const options = computed(() =>
  waStore.templates.map((t) => ({
    name: `${t.name} (${t.language})`,
    value: t.id,
  }))
);
const btnEntries = computed(() => buttonParamEntries(template.value));

const resetValues = () => {
  const t = template.value;
  header.value = Array(t?.headerParamCount ?? 0).fill('');
  body.value = Array(t?.bodyParamCount ?? 0).fill('');
  const next: Record<string, string[]> = {};
  buttonParamEntries(t).forEach((b) => (next[b.index] = Array(b.count).fill('')));
  buttons.value = next;
};

const select = (item: any) => {
  templateId.value = item.value;
  touched.value = false;
  error.value = '';
  resetValues();
};

const load = async () => {
  loadingList.value = true;
  error.value = '';
  templateId.value = '';
  resetValues();
  const res = await waStore.fetchTemplates(props.workspaceId);
  if (!res.success) error.value = res.message || 'Gagal memuat template';
  loadingList.value = false;
};

watch(
  () => props.visible,
  (v) => v && load(),
  { immediate: true }
);

const preview = computed(() => {
  const text = template.value?.bodyText;
  return text ? renderTemplateText(text, body.value) : [];
});

const allFilled = computed(() =>
  [...header.value, ...body.value, ...Object.values(buttons.value).flat()].every(
    (v) => v.trim().length > 0
  )
);

const submit = async () => {
  touched.value = true;
  error.value = '';
  if (!template.value || !allFilled.value) return;
  sending.value = true;
  const res: any = await chatStore.sendTemplate({
    conversationId: props.conversationId,
    everproTemplateId: template.value.id,
    parameters: {
      header: header.value.map((v) => v.trim()),
      body: body.value.map((v) => v.trim()),
      buttons: btnEntries.value.map((b) => ({
        index: b.index,
        values: buttons.value[b.index].map((v) => v.trim()),
      })),
    },
  });
  sending.value = false;
  if (res?.success) {
    alertStore.setAlert('Template terkirim', 'success');
    emits('sent');
    return;
  }
  // Pesan sudah dipetakan dari data.code; tetap di modal agar isian tidak hilang.
  error.value = res?.message || 'Jaringan Bermasalah';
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
        <span class="fw-bold">Kirim Template</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls" class="p-16">
        <p class="fz-px-12 neutral-500 m-8-bottom">
          Sesi 24 jam sudah berakhir. Hanya template yang disetujui yang bisa
          dikirim ke customer ini.
        </p>
        <div v-if="error" role="alert" class="inline-error p-12 m-8-bottom" data-test="send-template-error">
          {{ error }}
        </div>
        <p v-if="loadingList" class="neutral-500">Memuat template...</p>
        <p
          v-else-if="waStore.templates.length === 0"
          class="neutral-500"
          data-test="no-template">
          Belum ada template disetujui untuk workspace ini.
        </p>
        <template v-else>
          <SelectCustom
            label="Template"
            field-id="send-template"
            field-name="send-template"
            placeholder="Pilih template"
            is-search
            :list="options"
            :selected="templateId"
            :ro-value="options.find((o) => o.value === templateId)?.name ?? ''"
            :message="touched && !template ? 'Pilih template' : ''"
            :message-type="touched && !template ? 'error' : 'info'"
            @select="select" />

          <template v-if="template">
            <div
              v-if="isMarketing(template.category)"
              class="warn p-8 m-8-y"
              role="status">
              Template kategori Marketing.
            </div>

            <template v-for="(_, i) in header" :key="`h${i}`">
              <InputCustom
                v-model="header[i]"
                :label="`Header {{${i + 1}}}`"
                :field-name="`tpl-h-${i}`"
                :message="touched && !header[i].trim() ? 'Wajib diisi' : ''"
                :message-type="touched && !header[i].trim() ? 'error' : 'info'" />
            </template>
            <template v-for="(_, i) in body" :key="`b${i}`">
              <InputCustom
                v-model="body[i]"
                :label="`Variabel {{${i + 1}}}`"
                :field-name="`tpl-b-${i}`"
                :placeholder="i === 0 && contactName ? contactName : ''"
                :message="touched && !body[i].trim() ? 'Wajib diisi' : ''"
                :message-type="touched && !body[i].trim() ? 'error' : 'info'" />
            </template>
            <template v-for="b in btnEntries" :key="`btn${b.index}`">
              <InputCustom
                v-for="(_, i) in buttons[b.index]"
                :key="`btn${b.index}-${i}`"
                v-model="buttons[b.index][i]"
                :label="`Tombol #${b.index} {{${i + 1}}}`"
                :field-name="`tpl-btn-${b.index}-${i}`"
                :message="touched && !buttons[b.index][i].trim() ? 'Wajib diisi' : ''"
                :message-type="touched && !buttons[b.index][i].trim() ? 'error' : 'info'" />
            </template>

            <div v-if="template.bodyText" class="preview p-12 m-8-top">
              <p class="fz-px-12 neutral-500">Pratinjau</p>
              <p data-test="send-preview">
                <template v-for="(p, i) in preview" :key="i">
                  <mark v-if="p.variable">{{ p.text }}</mark>
                  <span v-else>{{ p.text }}</span>
                </template>
              </p>
            </div>
          </template>
        </template>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          :disabled="sending"
          @click="emits('close')">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          :loading="sending"
          :disabled="!template"
          @click="submit">
          <span>Kirim</span>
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
