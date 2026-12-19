<script setup lang="ts">
import {
  OFFICIAL_TEMPLATE_PATH,
  buildTemplateOptions,
  isMarketing,
} from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import {
  canOpenSetup,
  canSendTemplate,
  needsSetupLink,
  previewNotice,
} from '~/modules/chat/sendTemplateLogic';
import type { WorkspaceTemplate } from '~/modules/pengaturan/workspace-management/whatsapp/types';

interface Props {
  visible: boolean;
  conversationId: string;
  workspaceId: string;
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
const authStore = useAuthStore();

const loadingList = ref(false);
const sending = ref(false);
const touched = ref(false);
const error = ref('');
const errorCode = ref('');
const templateId = ref('');
const preview = ref<any>(null);
const previewLoading = ref(false);
const previewError = ref('');
const previewErrorCode = ref('');

const template = computed<WorkspaceTemplate | null>(
  () => waStore.templates.find((t) => t.id === templateId.value) ?? null
);
const options = computed(() => buildTemplateOptions(waStore.templates));
const unsetupOptions = computed(() => options.value.filter((o) => o.disabled));
const notice = computed(() => previewNotice(preview.value));
const canSend = computed(() =>
  canSendTemplate({
    hasTemplate: !!template.value,
    setupStatus: template.value?.setupStatus,
    preview: preview.value,
    previewLoading: previewLoading.value,
    previewError: previewError.value,
    sending: sending.value,
  })
);
const showSetupLink = computed(
  () =>
    canOpenSetup(authStore.user.role) &&
    (unsetupOptions.value.length > 0 ||
      needsSetupLink(errorCode.value) ||
      needsSetupLink(previewErrorCode.value))
);

const clearPreview = () => {
  preview.value = null;
  previewError.value = '';
  previewErrorCode.value = '';
};

const select = async (item: any) => {
  if (item.disabled) return;
  const id = item.value;
  templateId.value = id;
  touched.value = false;
  error.value = '';
  errorCode.value = '';
  clearPreview();
  previewLoading.value = true;
  const res: any = await chatStore.previewSendTemplate(
    props.conversationId,
    id
  );
  // abaikan respons usang bila user sudah memilih template lain
  if (templateId.value !== id) return;
  previewLoading.value = false;
  if (res.success) preview.value = res.data;
  else {
    previewError.value = res.message || 'Gagal memuat pratinjau';
    previewErrorCode.value = res.code || '';
  }
};

const load = async () => {
  loadingList.value = true;
  error.value = '';
  errorCode.value = '';
  templateId.value = '';
  clearPreview();
  const res = await waStore.fetchTemplates(props.workspaceId);
  if (!res.success) error.value = res.message || 'Gagal memuat template';
  loadingList.value = false;
};

watch(
  () => props.visible,
  (v) => v && load(),
  { immediate: true }
);

const submit = async () => {
  touched.value = true;
  error.value = '';
  errorCode.value = '';
  if (!template.value || !canSend.value) return;
  sending.value = true;
  // tanpa `parameters`: server mengisi variabel dari pemetaan (spec §5.3)
  const res: any = await chatStore.sendTemplate({
    conversationId: props.conversationId,
    everproTemplateId: template.value.id,
  });
  sending.value = false;
  if (res?.success) {
    alertStore.setAlert('Template terkirim', 'success');
    emits('sent');
    return;
  }
  error.value = res?.message || 'Jaringan Bermasalah';
  errorCode.value = res?.code || '';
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
          Sesi 24 jam sudah berakhir. Hanya template yang disetujui dan sudah
          di-setup yang bisa dikirim. Isi template terisi otomatis.
        </p>
        <div
          v-if="error"
          role="alert"
          class="inline-error p-12 m-8-bottom"
          data-test="send-template-error">
          {{ error }}
        </div>
        <p v-if="loadingList" class="neutral-500">Memuat template...</p>
        <p
          v-else-if="options.length === 0"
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

          <p
            v-if="unsetupOptions.length"
            class="fz-px-12 neutral-500 m-8-top"
            data-test="unsetup-note">
            {{ unsetupOptions.length }} template belum di-setup dan tidak dapat
            dipilih.
          </p>
          <p
            v-if="showSetupLink"
            class="fz-px-12 m-8-top"
            data-test="setup-link">
            <router-link
              :to="OFFICIAL_TEMPLATE_PATH"
              class="primary"
              @click="emits('close')">
              Atur variabel di Template Official
            </router-link>
          </p>

          <template v-if="template">
            <div
              v-if="isMarketing(template.category)"
              class="warn p-8 m-8-y"
              role="status">
              Template kategori Marketing.
            </div>

            <p
              v-if="previewLoading"
              class="neutral-500 m-8-top"
              data-test="preview-loading">
              Memuat pratinjau...
            </p>
            <div
              v-else-if="previewError"
              role="alert"
              class="inline-error p-12 m-8-top"
              data-test="preview-error">
              {{ previewError }}
            </div>
            <template v-else-if="preview">
              <div
                v-if="notice"
                role="alert"
                class="warn p-8 m-8-y"
                data-test="order-required">
                {{ notice }}
              </div>
              <div class="preview p-12 m-8-top">
                <p class="fz-px-12 neutral-500">Pratinjau</p>
                <p data-test="send-preview">{{ preview.renderedBody }}</p>
              </div>
            </template>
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
          :disabled="!canSend"
          data-test="btn-send"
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
</style>
