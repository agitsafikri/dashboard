import type { FormFieldType, FormFieldConfig, EditableField } from '../types/formConfig';

/**
 * Cerminan `SystemFormField` di backend. HANYA dipakai untuk menampilkan System Field
 * di editor pada mode Tambah, sebelum produk tersimpan.
 *
 * Yang bersifat kontraktual dan dijamin tidak berubah hanyalah `fieldKey` dan `fieldType`.
 * `label`/`placeholder` di sini adalah nilai tampilan — nilai yang benar-benar tersimpan
 * ditentukan server saat seeding, dan frontend tidak mengirimkannya kecuali pengguna
 * mengubahnya (lihat §6.1).
 */
export const SYSTEM_FIELD_DEFAULTS: {
  fieldKey: string;
  fieldType: FormFieldType;
  label: string;
  placeholder: string;
}[] = [
  { fieldKey: 'customer_name', fieldType: 'TEXT', label: 'Nama', placeholder: 'Masukkan nama lengkap' },
  { fieldKey: 'phone_number', fieldType: 'PHONE', label: 'Nomor WhatsApp', placeholder: 'Contoh: 08123456789' },
  { fieldKey: 'address', fieldType: 'TEXTAREA', label: 'Alamat', placeholder: 'Masukkan alamat lengkap' },
  { fieldKey: 'province', fieldType: 'PROVINCE', label: 'Provinsi', placeholder: 'Pilih provinsi' },
  { fieldKey: 'city', fieldType: 'CITY', label: 'Kota', placeholder: 'Pilih kota' },
  { fieldKey: 'district', fieldType: 'DISTRICT', label: 'Kecamatan', placeholder: 'Pilih kecamatan' },
];

export const SYSTEM_EDITABLE = ['label', 'placeholder', 'helpText', 'sortOrder'];

const genId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `local-${Math.random().toString(36).slice(2)}-${Date.now()}`;

/** Field dari server → EditableField. */
export function toEditable(f: FormFieldConfig): EditableField {
  return { ...f, _localId: genId(), _isNew: false, _dirty: false };
}

/** Mode Tambah: bangun EditableField dari konstanta lokal. */
export function toEditableSystemDefault(
  d: (typeof SYSTEM_FIELD_DEFAULTS)[number]
): EditableField {
  return {
    _localId: genId(),
    _isNew: false,
    _dirty: false,
    fieldKey: d.fieldKey,
    fieldCategory: 'SYSTEM',
    fieldType: d.fieldType,
    label: d.label,
    placeholder: d.placeholder,
    helpText: null,
    isRequired: true,
    isActive: true,
    defaultValue: null,
    options: null,
    sortOrder: 0,
    validation: null,
    dataSource: null,
    usageCount: null,
    editableAttributes: SYSTEM_EDITABLE,
    deletable: false,
  };
}

export { genId as localId };
