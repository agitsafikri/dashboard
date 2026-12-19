<script setup lang="ts">
import { SETUP_LABEL } from '~/modules/template-official/logic';
import {
  PURPOSES,
  PURPOSE_LABEL,
  templateParamTotal,
} from '~/modules/pengaturan/workspace-management/whatsapp/labels';
import type {
  BindingPurpose,
  TemplateBinding,
  WorkspaceTemplate,
} from '~/modules/pengaturan/workspace-management/whatsapp/types';

interface Props {
  bindings: TemplateBinding[];
  templates: WorkspaceTemplate[];
  /** hanya aktif bila device Everpro terpasang */
  enabled: boolean;
  warnings?: string[];
}
const props = defineProps<Props>();
const emits = defineEmits<{ (e: 'edit', purpose: BindingPurpose): void }>();

const rows = computed(() =>
  PURPOSES.map((purpose) => {
    const b = props.bindings.find((x) => x.purpose === purpose) ?? null;
    const t = b?.everproTemplateId
      ? props.templates.find((x) => x.id === b.everproTemplateId)
      : null;
    const total = t ? templateParamTotal(t) : null;
    return { purpose, b, t, total };
  })
);
const setupText = (s?: string | null) => SETUP_LABEL[s || ''] ?? SETUP_LABEL.NOT_CONFIGURED;
</script>

<template>
  <div class="card p-16 m-16-top" id="wa-section-binding">
    <h3 class="primary m-8-bottom">Template Everpro untuk Follow-up</h3>
    <p class="fz-px-12 neutral-500 m-8-bottom">
      Dipakai saat follow-up harus dikirim di luar sesi 24 jam
      (berbayar). Di dalam sesi, sistem memakai Template Chat biasa (gratis).
    </p>
    <p v-if="!enabled" class="neutral-500" data-test="binding-disabled">
      Pasang nomor Everpro terlebih dahulu untuk mengatur template.
    </p>
    <div v-if="warnings?.length" role="alert" class="warn p-8 m-8-bottom">
      <p v-for="w in warnings" :key="w">⚠ {{ w }}</p>
    </div>
    <div class="table-scroll">
      <table class="table-custom" data-test="binding-table">
        <thead>
          <tr>
            <th>Tujuan</th>
            <th>Template</th>
            <th>Kategori</th>
            <th>Status</th>
            <th>Variabel</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.purpose">
            <td>{{ PURPOSE_LABEL[r.purpose] }}</td>
            <td>{{ r.b?.templateName || '–' }}</td>
            <td>{{ r.t?.category || '–' }}</td>
            <td>
              <template v-if="r.b?.everproTemplateId">
                <ChipCustom
                  :text="r.b.templateStatus || '-'"
                  :type="r.b.valid ? 'success' : 'danger'" />
                <p v-if="!r.b.valid" class="danger fz-px-12">
                  Template tidak dapat dipakai
                </p>
              </template>
              <template v-else>–</template>
            </td>
            <td>
              <template v-if="r.b?.everproTemplateId">
                <template v-if="r.t">{{ setupText(r.t.setupStatus) }}</template>
                <template v-else>–</template>
              </template>
              <template v-else>–</template>
            </td>
            <td>
              <ButtonCustom
                type="outline"
                :disabled="!enabled"
                @click="emits('edit', r.purpose)">
                <span>Atur</span>
              </ButtonCustom>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="fz-px-12 neutral-500 m-8-top" data-test="binding-note">
      Pesan konfirmasi dikirim sebagai teks biasa dan tidak memerlukan template Meta.
    </p>
  </div>
</template>

<style scoped>
.table-scroll {
  overflow-x: auto;
}
.warn {
  background: #fff4e5;
  border: 1px solid #f0c27b;
  border-radius: 6px;
}
th,
td {
  text-align: left;
  padding: 8px;
  vertical-align: top;
}
</style>
