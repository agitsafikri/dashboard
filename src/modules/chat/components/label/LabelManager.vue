<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import pencilOutline from 'icons/PencilOutline.vue';
import trashCanOutline from 'icons/TrashCanOutline.vue';
import plus from 'icons/Plus.vue';
import tagOutline from 'icons/TagOutline.vue';
import type { LabelDto } from '~/modules/chat/types';
import { useLabelStore } from '~/modules/chat/store/labelStore';
import { isValidHex, normalizeHex, textColorOn } from '~/modules/chat/utils/labelColor';

const labelStore = useLabelStore();

// ---- form modal ----
const showForm = ref(false);
const editing = ref<LabelDto | null>(null);
const form = ref<{ name: string; colorHex: string }>({ name: '', colorHex: '' });
const nameError = ref('');

const isFormValid = computed(
  () => form.value.name.trim().length > 0 && isValidHex(form.value.colorHex)
);

const openCreate = () => {
  editing.value = null;
  form.value = { name: '', colorHex: '' };
  nameError.value = '';
  showForm.value = true;
};

const openEdit = (label: LabelDto) => {
  editing.value = label;
  form.value = { name: label.name, colorHex: label.colorHex };
  nameError.value = '';
  showForm.value = true;
};

const closeForm = () => {
  showForm.value = false;
  editing.value = null;
};

const submitForm = async () => {
  if (!form.value.name.trim()) {
    nameError.value = 'Nama label wajib diisi';
    return;
  }
  if (!isValidHex(form.value.colorHex)) return;

  const payload = {
    name: form.value.name.trim(),
    colorHex: normalizeHex(form.value.colorHex),
  };

  const res = editing.value
    ? await labelStore.update(editing.value.id, payload)
    : await labelStore.create(payload);

  if (res) closeForm();
};

// ---- delete confirm ----
const showDelete = ref(false);
const deleting = ref<LabelDto | null>(null);

const openDelete = (label: LabelDto) => {
  deleting.value = label;
  showDelete.value = true;
};

const closeDelete = () => {
  showDelete.value = false;
  deleting.value = null;
};

const confirmDelete = async () => {
  if (!deleting.value) return;
  const ok = await labelStore.remove(deleting.value.id);
  if (ok) closeDelete();
};

onMounted(() => {
  labelStore.fetchList();
});
</script>

<template>
  <div>
    <div class="d-flex align-items-center justify-content-space-between m-16-bottom flex-wrap-wrap gap-8">
      <p class="fw-bold fz-px-18 m-0">Label Percakapan</p>
      <ButtonCustom color="primary" @click="openCreate">
        <plus />
        <span>Tambah Label</span>
      </ButtonCustom>
    </div>

    <!-- Loading -->
    <div v-if="labelStore.loadingList" class="card p-24 d-flex justify-content-center">
      <div class="spinner w-30 h-30" />
    </div>

    <!-- Empty -->
    <div
      v-else-if="labelStore.list.length === 0"
      class="card p-32 d-flex flex-direction-column align-items-center justify-content-center text-align-center gap-10">
      <tag-outline class="neutral-900" style="width: 48px; height: 48px" />
      <p class="fw-bold fz-px-16 m-0">Belum ada label di workspace ini</p>
      <p class="neutral-900 fz-px-14 m-0">Buat label pertama untuk mengategorikan percakapan.</p>
      <ButtonCustom color="primary" class="m-8-top" @click="openCreate">
        <span>Buat label pertama</span>
      </ButtonCustom>
    </div>

    <!-- List -->
    <div v-else class="card p-0 overflow-hidden">
      <table class="w-p-100" style="border-collapse: collapse;">
        <thead>
          <tr class="neutral-100-bg">
            <th class="text-align-left p-12">Warna</th>
            <th class="text-align-left p-12">Nama Label</th>
            <th class="text-align-center p-12" style="width: 120px;">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="label in labelStore.list"
            :key="label.id"
            class="border-top-1-solid-neutral">
            <td class="p-12">
              <span
                class="label-chip"
                :style="{ backgroundColor: label.colorHex, color: textColorOn(label.colorHex) }">
                {{ label.colorHex }}
              </span>
            </td>
            <td class="p-12 fw-bold">{{ label.name }}</td>
            <td class="p-12">
              <div class="d-flex align-items-center justify-content-center gap-12">
                <pencil-outline
                  class="cursor-pointer primary"
                  v-tooltip="'Ubah'"
                  @click="openEdit(label)" />
                <trash-can-outline
                  class="cursor-pointer danger"
                  v-tooltip="'Hapus'"
                  @click="openDelete(label)" />
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create / Edit form -->
    <Modal :visible="showForm" size="small" position="center" overflow="visible">
      <template #header="{ class: cls }">
        <div :class="cls">
          <span class="fw-bold">{{ editing ? 'Ubah Label' : 'Tambah Label' }}</span>
        </div>
      </template>
      <template #content="{ class: cls }">
        <div :class="cls" class="d-flex flex-direction-column gap-16 p-10-y">
          <InputCustom
            label="Nama Label"
            placeholder="mis. Prospek, Komplain, VIP"
            required
            v-model="form.name"
            :error="!!nameError"
            :message="nameError"
            :message-type="'error'"
            @input="nameError = ''" />
          <LabelColorPicker v-model="form.colorHex" />
        </div>
      </template>
      <template #action="{ class: cls }">
        <div :class="cls" class="d-flex justify-content-end gap-10">
          <ButtonCustom color="danger" type="outline" @click="closeForm">
            Batal
          </ButtonCustom>
          <ButtonCustom
            color="primary"
            :disabled="!isFormValid || labelStore.actionLoading"
            :loading="labelStore.actionLoading"
            @click="submitForm">
            Simpan
          </ButtonCustom>
        </div>
      </template>
    </Modal>

    <!-- Delete confirm -->
    <ConfirmModal
      title="Label"
      action="Hapus"
      action-verb="menghapus"
      next-status=""
      :variable="deleting?.name || ''"
      :visible="showDelete"
      :loading="labelStore.actionLoading"
      :show-tooltip="false"
      @close-modal="closeDelete"
      @on-action="confirmDelete">
      <template #tooltip>
        Label <b>{{ deleting?.name }}</b> akan dilepas dari semua percakapan yang memilikinya.
      </template>
    </ConfirmModal>
  </div>
</template>

<style scoped lang="scss">
.label-chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
}
</style>
