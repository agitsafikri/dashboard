import { defineStore } from 'pinia';
import { getData, putData, errorHelper } from '~/apiConfig/method';
import { useAuthStore } from '~/modules/auth/stores/authStore';
import { useAlertStore } from '~/stores/alertStore';
import type {
  FormConfigResponse,
  FormConfigSaveResponse,
  FormFieldRequest,
  EditableField,
  ApiFieldError,
  CustomFieldType,
} from '../types/formConfig';
import {
  SYSTEM_FIELD_DEFAULTS,
  toEditable,
  toEditableSystemDefault,
  localId,
} from '../utils/systemFieldDefaults';
import { needsOptions, CUSTOM_EDITABLE } from '../utils/fieldTypeMeta';

const errMsg = (err: any) => err?.response?.data?.message || 'Jaringan Bermasalah';

/** Daftar lengkap payload dari larik field (dipakai getter & action). */
function payloadFull(fields: EditableField[]): FormFieldRequest[] {
  return fields.map((f, i) => buildRequest(f, i + 1));
}

/** Susun satu FormFieldRequest dari EditableField. */
function buildRequest(f: EditableField, sortOrder: number): FormFieldRequest {
  const base: FormFieldRequest = {
    fieldCategory: f.fieldCategory,
    label: f.label,
    placeholder: f.placeholder,
    helpText: null, // input help text dihapus dari UI — selalu kirim null
    sortOrder,
  };
  if (f.fieldKey) base.fieldKey = f.fieldKey;
  if (f.fieldCategory === 'CUSTOM') {
    base.fieldType = f.fieldType;
    base.isRequired = f.isRequired;
    base.isActive = f.isActive;
    base.defaultValue = f.defaultValue;
    base.options = f.options;
    base.validation = f.validation;
  } else if (f.editableAttributes?.includes('isRequired')) {
    // System Field: kirim isRequired hanya bila backend mengizinkannya
    base.isRequired = f.isRequired;
  }
  return base;
}

/** System Field dianggap "diubah" bila pengguna menyentuh atribut yang boleh diubah. */
function isSystemFieldModified(f: EditableField): boolean {
  const d = SYSTEM_FIELD_DEFAULTS.find((s) => s.fieldKey === f.fieldKey);
  if (!d) return true;
  return (
    f.label !== d.label ||
    (f.placeholder ?? '') !== (d.placeholder ?? '') ||
    (f.helpText ?? '') !== ''
  );
}

export const useFormConfigStore = defineStore('formConfigStore', {
  state: () => ({
    loading: false,
    saving: false,
    /** '' saat mode Tambah (produk belum punya id) */
    idProduk: '' as string,
    customFieldLimit: 50,
    fields: [] as EditableField[],
    /** salinan bersih hasil fetch terakhir — untuk deteksi perubahan */
    pristine: '' as string,
    /** galat per _localId, hasil pemetaan respons 400 */
    fieldErrors: {} as Record<string, ApiFieldError[]>,
    /** daftar galat mentah dari respons terakhir (untuk pemeriksaan code, mis. FIELD_IN_USE) */
    serverErrorList: [] as ApiFieldError[],
    formError: '' as string,
  }),

  getters: {
    systemFields: (s) => s.fields.filter((f) => f.fieldCategory === 'SYSTEM'),
    customFields: (s) => s.fields.filter((f) => f.fieldCategory === 'CUSTOM'),
    activeCustomCount: (s) =>
      s.fields.filter((f) => f.fieldCategory === 'CUSTOM' && f.isActive).length,
    canAddCustomField(): boolean {
      return this.activeCustomCount < this.customFieldLimit;
    },
    isDirty(): boolean {
      return this.pristine !== JSON.stringify(payloadFull(this.fields));
    },
  },

  actions: {
    /** Mode Tambah: susun state awal secara lokal, tanpa memanggil API. */
    initForCreate() {
      this.idProduk = '';
      this.fields = SYSTEM_FIELD_DEFAULTS.map(toEditableSystemDefault);
      this.fields.forEach((f, i) => (f.sortOrder = i + 1));
      this.pristine = JSON.stringify(this.toPayloadFull());
      this.fieldErrors = {};
      this.formError = '';
    },

    /** Mode Edit: muat dari server. */
    async onGetFormConfig(idProduk: string) {
      const alertStore = useAlertStore();
      const authStore = useAuthStore();
      this.loading = true;
      // Ditandai sinkron, sebelum await: penjaga di FormConfigTab memakai nilai ini
      // untuk memutuskan perlu-tidaknya memuat, dan tanpa penandaan awal komponen
      // yang mount saat permintaan masih berjalan akan memicu fetch kedua.
      // Tidak diambil dari `data.idProduk` agar penjaga tidak bergantung pada
      // server mengembalikan format id yang persis sama.
      this.idProduk = idProduk;
      try {
        const res: any = await getData('api_url', `/produk/${idProduk}/form-config`, {
          workspaceId: authStore.user.activeWorkspace.id,
        });
        const data = res.data.data as FormConfigResponse;
        this.customFieldLimit = data.customFieldLimit ?? 50;
        this.fields = data.fields.map(toEditable);
        this.pristine = JSON.stringify(this.toPayloadFull());
        this.fieldErrors = {};
        this.serverErrorList = [];
        this.formError = '';
        return data;
      } catch (err: any) {
        // Penanda dilepas agar pemuatan dapat dicoba ulang — bila dibiarkan
        // terisi, penjaga menganggap konfigurasi sudah dimuat dan editor
        // menampilkan daftar field kosong tanpa cara memuat ulang.
        this.idProduk = '';
        alertStore.setAlert(errMsg(err), 'danger');
        return errorHelper(err);
      } finally {
        this.loading = false;
      }
    },

    /** Mode Edit: simpan penuh (mendukung penghapusan). */
    async onSaveFormConfig() {
      const alertStore = useAlertStore();
      const authStore = useAuthStore();
      this.saving = true;
      this.fieldErrors = {};
      this.serverErrorList = [];
      this.formError = '';
      try {
        const res: any = await putData(
          'api_url',
          `/produk/${this.idProduk}/form-config?workspaceId=${authStore.user.activeWorkspace.id}`,
          { fields: this.toPayloadFull() }
        );
        const data = res.data.data as FormConfigSaveResponse;
        // fieldKey field baru datang dari server — sinkronkan, jangan menebak
        this.fields = data.fields.map(toEditable);
        this.pristine = JSON.stringify(this.toPayloadFull());
        alertStore.setAlert('Konfigurasi form berhasil disimpan', 'success');
        return data;
      } catch (err: any) {
        this.applyServerErrors(err);
        alertStore.setAlert(errMsg(err), 'danger');
        return errorHelper(err);
      } finally {
        this.saving = false;
      }
    },

    // ── Penyusunan payload ───────────────────────────────────────────────

    /** Daftar lengkap — dipakai PUT (replace) dan deteksi perubahan. */
    toPayloadFull(): FormFieldRequest[] {
      return payloadFull(this.fields);
    },

    /**
     * Payload ringkas untuk POST /produk (merge). Hanya mengirim Custom Field dan
     * System Field yang benar-benar diubah — sisanya memakai nilai bawaan seeding server.
     */
    toPayloadMerge(): FormFieldRequest[] {
      const out: FormFieldRequest[] = [];
      this.fields.forEach((f, i) => {
        if (f.fieldCategory === 'CUSTOM' || isSystemFieldModified(f)) {
          out.push(buildRequest(f, i + 1));
        }
      });
      return out;
    },

    /** Tandai state saat ini sebagai bersih (mis. setelah create ikut POST /produk). */
    syncPristine() {
      this.pristine = JSON.stringify(this.toPayloadFull());
    },

    // ── Mutasi ───────────────────────────────────────────────────────────

    addCustomField(fieldType: CustomFieldType) {
      this.fields.push({
        _localId: localId(),
        _isNew: true,
        _dirty: true,
        fieldKey: '',
        fieldCategory: 'CUSTOM',
        fieldType,
        label: '',
        placeholder: null,
        helpText: null,
        isRequired: false,
        isActive: true,
        defaultValue: null,
        options: needsOptions(fieldType) ? [] : null,
        sortOrder: this.fields.length + 1,
        validation: null,
        dataSource: null,
        usageCount: 0,
        editableAttributes: CUSTOM_EDITABLE,
        deletable: true,
      });
    },

    updateField(localIdVal: string, patch: Partial<EditableField>) {
      const i = this.fields.findIndex((f) => f._localId === localIdVal);
      if (i >= 0) this.fields[i] = { ...this.fields[i], ...patch, _dirty: true };
    },

    removeField(localIdVal: string) {
      const i = this.fields.findIndex((f) => f._localId === localIdVal);
      if (i >= 0) this.fields.splice(i, 1);
    },

    reorder(from: number, to: number) {
      if (to < 0 || to >= this.fields.length) return;
      const [moved] = this.fields.splice(from, 1);
      this.fields.splice(to, 0, moved);
      this.fields.forEach((f, i) => (f.sortOrder = i + 1));
    },

    // ── Galat ────────────────────────────────────────────────────────────

    applyServerErrors(err: any) {
      const payload = err?.response?.data;
      // RestResponse.data dipakai untuk muatan sukses maupun daftar galat —
      // periksa bentuknya sebelum memperlakukannya sebagai galat.
      const list: ApiFieldError[] = Array.isArray(payload?.data) ? payload.data : [];
      this.serverErrorList = list;
      if (!list.length) {
        this.formError = errMsg(err);
        return;
      }
      const byField: Record<string, ApiFieldError[]> = {};
      for (const e of list) {
        const key = this.resolveErrorTarget(e.field);
        if (!key) {
          this.formError = e.message;
          continue;
        }
        (byField[key] ||= []).push(e);
      }
      this.fieldErrors = byField;
    },

    /** `field` bisa berupa fieldKey (`ukuran_baju`) atau path (`fields[3].isRequired`). */
    resolveErrorTarget(field: string): string | null {
      const m = field?.match(/^fields\[(\d+)\]/);
      if (m) return this.fields[Number(m[1])]?._localId ?? null;
      return this.fields.find((f) => f.fieldKey === field)?._localId ?? null;
    },

    reset() {
      this.$reset();
    },
  },
});
