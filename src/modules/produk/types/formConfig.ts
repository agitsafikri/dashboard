// Tipe untuk fitur Konfigurasi Form Produk (TDD produk-form-config §4)

export type FieldCategory = 'SYSTEM' | 'CUSTOM';

/** Tipe yang boleh dipilih untuk Custom Field. */
export type CustomFieldType = 'TEXT' | 'TEXTAREA' | 'SELECT';

/** Tipe khusus System Field — hanya untuk render, tidak pernah dipilih pengguna. */
export type SystemFieldType = 'PHONE' | 'PROVINCE' | 'CITY' | 'DISTRICT';

export type FormFieldType = CustomFieldType | SystemFieldType;

export interface FieldOption {
  label: string;
  value: string;
}

/** Hanya tiga aturan yang relevan untuk TEXT / TEXTAREA / SELECT. */
export interface ValidationRule {
  minLength?: number;
  maxLength?: number;
  /** Tidak diekspos di UI — lihat §9.4. */
  pattern?: string;
}

/** Item pada GET /produk/{id}/form-config */
export interface FormFieldConfig {
  fieldKey: string;
  fieldCategory: FieldCategory;
  fieldType: FormFieldType;
  label: string;
  placeholder: string | null;
  helpText: string | null;
  isRequired: boolean;
  isActive: boolean;
  defaultValue: string | null;
  options: FieldOption[] | null;
  sortOrder: number;
  validation: ValidationRule | null;
  dataSource: string | null;
  usageCount: number | null; // null bila backend gagal menghitung
  editableAttributes: string[]; // KONTRAK IZIN — jangan disimpulkan sendiri
  deletable: boolean;
}

export interface FormConfigResponse {
  idProduk: string;
  namaProduk: string;
  totalField: number;
  totalCustomFieldActive: number;
  customFieldLimit: number;
  fields: FormFieldConfig[];
}

/** Item payload — dipakai pada POST /produk maupun PUT .../form-config */
export interface FormFieldRequest {
  fieldKey?: string; // kosong = field baru; server membangkitkan
  fieldCategory?: FieldCategory; // opsional pada POST /produk
  fieldType?: FormFieldType; // wajib untuk CUSTOM
  label: string;
  placeholder?: string | null;
  helpText?: string | null;
  isRequired?: boolean;
  isActive?: boolean;
  defaultValue?: string | null;
  options?: FieldOption[] | null;
  validation?: ValidationRule | null;
  sortOrder?: number;
}

export interface FormConfigSaveResponse {
  idProduk: string;
  totalField: number;
  created: string[];
  updated: string[];
  deleted: string[];
  fields: FormFieldConfig[];
}

/** Bentuk galat dari backend */
export interface ApiFieldError {
  field: string;
  message: string;
  code?: string;
  meta?: Record<string, any>;
}

/** State lokal editor — FormFieldConfig + penanda UI */
export interface EditableField extends FormFieldConfig {
  _localId: string; // identitas stabil untuk v-for; field baru belum punya fieldKey
  _isNew: boolean;
  _dirty: boolean;
}

/** Item customFields pada GET /order/{id} (kartu Informasi Tambahan) */
export interface OrderCustomFieldItem {
  fieldKey: string;
  fieldLabel: string; // SNAPSHOT saat order dibuat
  fieldType: FormFieldType;
  value: string;
  sortOrder: number;
}
