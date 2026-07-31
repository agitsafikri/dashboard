<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import plus from 'icons/Plus.vue';
import eyeOutline from 'icons/EyeOutline.vue';
import eyeOffOutline from 'icons/EyeOffOutline.vue';
import type { EditableField, ApiFieldError } from '../../types/formConfig';
import { useFormConfigStore } from '../../stores/formConfigStore';

const props = defineProps<{
  idProduk: string | null;
}>();

const store = useFormConfigStore();

const showPreview = ref(false);
const editingLocalId = ref<string | null>(null);

// delete / deactivate
const confirmDelete = ref(false);
const deleteTarget = ref<EditableField | null>(null);
const deletedSnapshots = ref<Record<string, EditableField>>({});

// FIELD_IN_USE recovery
const showFieldInUse = ref(false);
const fieldInUseErrors = ref<ApiFieldError[]>([]);

// nav guard
const confirmLeave = ref(false);
let pendingNav: null | ((v?: boolean) => void) = null;

const isEditMode = computed(() => !!props.idProduk);

/**
 * Konfigurasi sudah dimuat lebih dahulu oleh FormProduk agar pratinjau terisi
 * sejak step 1. Komponen ini hanya memuat bila store belum memuat produk yang
 * sedang dibuka.
 *
 * Penjaga ini juga mencegah kehilangan data: komponen ini berada di dalam
 * `v-if="formPage === 2"`, sehingga step 2 → Kembali → step 2 me-mount ulang
 * komponen. Tanpa penjaga, `onGetFormConfig` menimpa `fields` dan seluruh
 * perubahan yang belum disimpan hilang.
 */
const load = () => {
  if (props.idProduk) {
    if (store.idProduk !== props.idProduk) store.onGetFormConfig(props.idProduk);
  } else if (store.fields.length === 0) {
    store.initForCreate();
  }
};

onMounted(load);
watch(() => props.idProduk, load);

// ── ordering helpers ────────────────────────────────────────────────
const indexOf = (localId: string) => store.fields.findIndex((f) => f._localId === localId);
const orderOf = (localId: string) => indexOf(localId) + 1;
const isFirst = (localId: string) => indexOf(localId) === 0;
const isLast = (localId: string) => indexOf(localId) === store.fields.length - 1;

const moveUp = (localId: string) => {
  const i = indexOf(localId);
  store.reorder(i, i - 1);
};
const moveDown = (localId: string) => {
  const i = indexOf(localId);
  store.reorder(i, i + 1);
};

const errorsFor = (localId: string) => store.fieldErrors[localId];

// ── add ─────────────────────────────────────────────────────────────
// Tanpa memilih tipe dulu — tambah field default (TEXT) lalu langsung buka drawer "Ubah Field".
const addField = () => {
  store.addCustomField('TEXT');
  const last = store.fields[store.fields.length - 1];
  if (last) editingLocalId.value = last._localId;
};

// ── edit ────────────────────────────────────────────────────────────
const openEdit = (localId: string) => (editingLocalId.value = localId);
const closeEdit = (applied?: boolean) => {
  const id = editingLocalId.value;
  editingLocalId.value = null;
  // Batal pada field yang baru ditambah & belum pernah diisi → buang dari daftar
  if (!applied && id) {
    const f = store.fields.find((x) => x._localId === id);
    if (f && f._isNew && !f.label.trim()) store.removeField(id);
  }
};

// ── delete / deactivate ─────────────────────────────────────────────
const askDelete = (f: EditableField) => {
  deleteTarget.value = f;
  confirmDelete.value = true;
};
const doDelete = () => {
  const f = deleteTarget.value;
  if (!f) return;
  if (f.fieldKey) deletedSnapshots.value[f.fieldKey] = JSON.parse(JSON.stringify(f));
  store.removeField(f._localId);
  confirmDelete.value = false;
  deleteTarget.value = null;
};
const doDeactivate = (f: EditableField) => store.updateField(f._localId, { isActive: false });

// ── save (edit mode) ────────────────────────────────────────────────
const onSave = async () => {
  const res: any = await store.onSaveFormConfig();
  if (res && res.success === false) {
    const inUse = store.serverErrorList.filter((e) => e.code === 'FIELD_IN_USE');
    if (inUse.length) {
      fieldInUseErrors.value = inUse;
      showFieldInUse.value = true;
    }
  }
};

const confirmDeactivateInUse = async () => {
  for (const e of fieldInUseErrors.value) {
    const snap = deletedSnapshots.value[e.field];
    if (snap) {
      store.fields.push({ ...snap, isActive: false, _dirty: true });
    } else {
      const f = store.fields.find((x) => x.fieldKey === e.field);
      if (f) store.updateField(f._localId, { isActive: false });
    }
  }
  store.fields.forEach((f, i) => (f.sortOrder = i + 1));
  showFieldInUse.value = false;
  fieldInUseErrors.value = [];
  await onSave();
};

const cancelFieldInUse = () => {
  showFieldInUse.value = false;
  fieldInUseErrors.value = [];
};

// ── nav guard ───────────────────────────────────────────────────────
onBeforeRouteLeave((_to, _from, next) => {
  if (!store.isDirty) return next();
  pendingNav = next;
  confirmLeave.value = true;
});
const leaveStay = () => {
  confirmLeave.value = false;
  pendingNav?.(false);
  pendingNav = null;
};
const leaveConfirm = () => {
  confirmLeave.value = false;
  pendingNav?.();
  pendingNav = null;
};

defineExpose({ store });
</script>

<template>
  <div class="form-config-tab">
    <!-- loading skeleton (edit) -->
    <div v-if="store.loading" class="d-flex flex-direction-column gap-8">
      <div v-for="n in 6" :key="n" class="skeleton" style="height: 56px; border-radius: 8px" />
    </div>

    <template v-else>
      <!-- Bawaan Sistem -->
      <div class="card m-16-bottom">
        <div class="d-flex align-items-center justify-content-space-between m-12-bottom">
          <p class="primary fw-bold m-0">Field Bawaan Sistem</p>
          <ButtonCustom color="neutral" type="outline" @click="showPreview = !showPreview">
            <eyeOutline v-if="!showPreview" class="w-16 h-16" />
            <eyeOffOutline v-else class="w-16 h-16" />
            <span>{{ showPreview ? 'Sembunyikan' : 'Pratinjau' }}</span>
          </ButtonCustom>
        </div>
        <FieldRow
          v-for="f in store.systemFields"
          :key="f._localId"
          :field="f"
          :order="orderOf(f._localId)"
          :is-first="isFirst(f._localId)"
          :is-last="isLast(f._localId)"
          :errors="errorsFor(f._localId)"
          @edit="openEdit(f._localId)"
          @move-up="moveUp(f._localId)"
          @move-down="moveDown(f._localId)" />
      </div>

      <!-- Field Tambahan -->
      <div class="card">
        <div class="d-flex align-items-center justify-content-space-between m-12-bottom">
          <p class="primary fw-bold m-0">Field Tambahan</p>
          <span class="fz-px-12 neutral-900">
            {{ store.activeCustomCount }} / {{ store.customFieldLimit }} aktif
          </span>
        </div>

        <template v-if="store.customFields.length > 0">
          <FieldRow
            v-for="f in store.customFields"
            :key="f._localId"
            :field="f"
            :order="orderOf(f._localId)"
            :is-first="isFirst(f._localId)"
            :is-last="isLast(f._localId)"
            :errors="errorsFor(f._localId)"
            @edit="openEdit(f._localId)"
            @delete="askDelete(f)"
            @deactivate="doDeactivate(f)"
            @move-up="moveUp(f._localId)"
            @move-down="moveDown(f._localId)" />
        </template>
        <div v-else class="neutral-100-bg card text-align-center p-24">
          <p class="fw-bold m-4-bottom">Belum ada field tambahan</p>
          <p class="fz-px-12 neutral-900 m-0">
            Tambahkan field untuk mengumpulkan data khusus produk ini, misalnya ukuran, warna, atau catatan.
          </p>
        </div>

        <!-- add field — langsung buka drawer "Ubah Field" -->
        <div class="m-12-top">
          <ButtonCustom
            color="primary"
            type="outline"
            class="w-p-100"
            :disabled="!store.canAddCustomField"
            @click="addField">
            <plus class="w-16 h-16" />
            <span>Tambah Field</span>
          </ButtonCustom>
          <p v-if="!store.canAddCustomField" class="fz-px-12 neutral-900 m-4-top">
            Batas {{ store.customFieldLimit }} field aktif tercapai.
          </p>
        </div>
      </div>

      <!-- form-level error -->
      <p v-if="store.formError" class="danger fz-px-14 m-12-top">{{ store.formError }}</p>

      <!-- save / hint -->
      <div class="m-16-top d-flex justify-content-end align-items-center gap-12">
        <template v-if="isEditMode">
          <span v-if="store.isDirty" class="fz-px-12 warning">• Perubahan belum disimpan</span>
          <ButtonCustom
            color="primary"
            :min-width="180"
            :disabled="!store.isDirty || store.saving"
            :loading="store.saving"
            @click="onSave">
            Simpan Konfigurasi
          </ButtonCustom>
        </template>
        <span v-else class="fz-px-12 neutral-900">
          Konfigurasi form akan tersimpan bersama produk saat menekan "Simpan".
        </span>
      </div>

      <!-- preview -->
      <div v-if="showPreview" class="m-16-top">
        <FormPreview />
      </div>
    </template>

    <!-- editor drawer -->
    <FieldEditorDrawer
      :visible="editingLocalId !== null"
      :local-id="editingLocalId"
      @close="closeEdit" />

    <!-- delete confirm -->
    <ConfirmModal
      title="Field"
      action="Hapus"
      action-verb="menghapus"
      next-status=""
      :variable="deleteTarget?.label || ''"
      :visible="confirmDelete"
      :loading="store.saving"
      :show-tooltip="false"
      @close-modal="confirmDelete = false"
      @on-action="doDelete">
      <template #tooltip>
        Field <b>{{ deleteTarget?.label }}</b> akan dihapus dari konfigurasi. Perubahan berlaku setelah disimpan.
      </template>
    </ConfirmModal>

    <!-- FIELD_IN_USE recovery -->
    <ConfirmModal
      title="Field Dipakai Pesanan"
      action=""
      action-verb="menonaktifkan"
      next-status=""
      variable="field ini"
      :visible="showFieldInUse"
      :loading="store.saving"
      :show-tooltip="false"
      @close-modal="cancelFieldInUse"
      @on-action="confirmDeactivateInUse">
      <template #tooltip>
        <div v-for="(e, i) in fieldInUseErrors" :key="i">{{ e.message }}</div>
        <div class="m-8-top">
          Nonaktifkan field agar tidak lagi tampil pada checkout baru? Data pesanan lama tetap tersimpan.
        </div>
      </template>
    </ConfirmModal>

    <!-- leave guard -->
    <ConfirmModal
      title="Perubahan Belum Disimpan"
      action=""
      action-verb="meninggalkan halaman"
      next-status=""
      variable="tanpa menyimpan konfigurasi"
      :visible="confirmLeave"
      :loading="false"
      :show-tooltip="false"
      @close-modal="leaveStay"
      @on-action="leaveConfirm">
      <template #tooltip>
        Konfigurasi form yang belum disimpan akan hilang bila Anda meninggalkan halaman ini.
      </template>
    </ConfirmModal>
  </div>
</template>

