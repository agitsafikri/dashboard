import type { FormFieldType, CustomFieldType } from '../types/formConfig';

interface FieldTypeMeta {
  label: string; // label ramah untuk pemilih & badge
  icon: string; // nama komponen vue-material-design-icons
  needsOptions: boolean;
  maxOptions: number;
  systemOnly: boolean;
  maxValueLength: number;
}

export const FIELD_TYPE_META: Record<FormFieldType, FieldTypeMeta> = {
  TEXT: { label: 'Teks Singkat', icon: 'FormTextbox', needsOptions: false, maxOptions: 0, systemOnly: false, maxValueLength: 500 },
  TEXTAREA: { label: 'Teks Panjang', icon: 'FormTextarea', needsOptions: false, maxOptions: 0, systemOnly: false, maxValueLength: 2000 },
  SELECT: { label: 'Pilihan', icon: 'FormDropdown', needsOptions: true, maxOptions: 100, systemOnly: false, maxValueLength: 500 },

  PHONE: { label: 'Nomor WhatsApp', icon: 'Whatsapp', needsOptions: false, maxOptions: 0, systemOnly: true, maxValueLength: 500 },
  PROVINCE: { label: 'Provinsi', icon: 'MapMarker', needsOptions: false, maxOptions: 0, systemOnly: true, maxValueLength: 500 },
  CITY: { label: 'Kota', icon: 'MapMarker', needsOptions: false, maxOptions: 0, systemOnly: true, maxValueLength: 500 },
  DISTRICT: { label: 'Kecamatan', icon: 'MapMarker', needsOptions: false, maxOptions: 0, systemOnly: true, maxValueLength: 500 },
};

/** Daftar untuk SelectCustom pada editor — hanya tiga tipe Custom Field. */
export const selectableFieldTypes = (['TEXT', 'TEXTAREA', 'SELECT'] as CustomFieldType[]).map(
  (value) => ({ name: FIELD_TYPE_META[value].label, value })
);

export const fieldTypeLabel = (t: FormFieldType) => FIELD_TYPE_META[t]?.label ?? t;
export const needsOptions = (t: FormFieldType) => FIELD_TYPE_META[t]?.needsOptions ?? false;
export const maxOptionsOf = (t: FormFieldType) => FIELD_TYPE_META[t]?.maxOptions ?? 0;
export const maxValueLength = (t: FormFieldType) => FIELD_TYPE_META[t]?.maxValueLength ?? 500;

/**
 * Placeholder yang benar-benar dilihat pelanggan (TDD produk-display-config §5.1).
 *
 * Ketika `hideFormLabel` aktif, placeholder menjadi satu-satunya petunjuk, maka:
 * - field wajib mendapat sufiks ` *` sebagai pengganti tanda `*` pada label;
 * - placeholder kosong jatuh ke `label` — kotak isian tanpa petunjuk sama sekali
 *   lebih buruk daripada label yang berpindah tempat.
 */
export const effectivePlaceholder = (
  field: { placeholder?: string | null; label: string; isRequired: boolean },
  hideFormLabel: boolean
): string => {
  const base = field.placeholder?.trim() || '';
  if (!hideFormLabel) return base;
  const hint = base || field.label;
  return field.isRequired ? `${hint} *` : hint;
};

/** Atribut yang boleh diubah pada Custom Field yang belum dipakai order. */
export const CUSTOM_EDITABLE = [
  'label', 'placeholder', 'helpText', 'sortOrder',
  'isRequired', 'isActive', 'defaultValue', 'options', 'validation', 'fieldType',
];
