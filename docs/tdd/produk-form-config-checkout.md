# TDD — Konfigurasi Form Produk (Checkout / Landing Page) — As-Built

| Field | Value |
|---|---|
| Feature | **Konfigurasi Form Produk** — *renderer* form dinamis pada halaman Checkout pelanggan |
| Dokumen induk | [TDD Frontend — Bagian II §15–§18](./produk-form-config-frontend.md), [PRD](../prd/produk-form-config.md) |
| Aplikasi | **Repositori terpisah** `landing-page/` — Nuxt 4 + Vue 3, `ssr: false` |
| Stack | Nuxt 4, Vue 3 `<script setup>` + TypeScript, Pinia (Options API), Axios, SCSS utility classes |
| Status | **Terimplementasi** — belum diuji end-to-end terhadap produk sungguhan (lihat §5) |
| Last updated | 2026-07-30 |
| Target pembaca | Frontend Developer, QA, Backend |

Dokumen ini melengkapi Bagian II TDD induk, yang ditulis sebagai **kontrak** karena
penulisnya tidak memiliki akses ke repositori checkout (§0). Berkas ini mencatat
implementasi nyatanya beserta **penyimpangan dan koreksi terhadap kontrak** —
termasuk tiga hal pada kontrak yang ternyata tidak sesuai backend yang berjalan.

---

## 1. Berkas

**Baru**

| Berkas | Peran |
|---|---|
| `app/types/formConfig.ts` | `FormFieldCheckout`, `FormFieldType`, `ValidationRule`, `ApiFieldError`, `FieldInfo` (§15.3) |
| `app/functions/formConfig.ts` | Registry tipe, pemetaan payload System Field, validasi, penyusun payload, pemetaan galat (§16–§18) |
| `app/components/dynamicField.vue` | Merender **satu** field sesuai registry tipe |
| `app/components/dynamicForm.vue` | Merender daftar field terurut + orkestrasi cascading lokasi |

**Diubah**

| Berkas | Perubahan |
|---|---|
| `app/pages/[slug]/index.vue` | Seksi "Data Penerima" berupa markup tetap → `<DynamicForm>`; payload & penanganan galat mengikuti §18 |
| `app/stores/produkStore.ts` | Getter `formConfig`, state `loading` & `error` untuk ketahanan §18.6 |
| `app/stores/pesananStore.ts` | `onStore` mengembalikan `{ success, message, errors }` agar galat per field dapat dipetakan ke input |
| `app/components/bases/InputCustom.vue`, `TextAreaCustom.vue` | `aria-required` / `aria-invalid` / `aria-describedby` (§20.4) |

---

## 2. Penyimpangan dari kontrak — beserta bukti

| # | Kontrak (TDD induk) | As-built | Alasan |
|---|---|---|---|
| 1 | Opsi lokasi dimuat dari `dataSource` bertemplat, mis. `/location/city?idProvince={province}` (§17.1) | **`dataSource` tidak dipakai.** Cascading digerakkan `fieldType` (`PROVINCE`→`CITY`→`DISTRICT`) melalui `locationStore` yang sudah ada | TDD §17.1 sendiri meminta verifikasi nama parameter. Hasil verifikasi terhadap backend berjalan: parameter sebenarnya **`provinceId`** dan **`cityId`**, bukan `idProvince`/`idCity`. Memakai nama dugaan membuat backend **mengabaikan filter dan mengembalikan seluruh kota** — bukan galat, melainkan bug senyap yang berujung `LOCATION_HIERARCHY_MISMATCH` setelah pelanggan memilih kota di luar provinsinya |
| 2 | `source: 'CHECKOUT'` pada payload (§18.2) | **`source: 'FORM'`** (dan `'ABANDON'` pada jalur abandon) dipertahankan | Nilai existing dipakai backend untuk memisahkan pesanan dari abandoned cart, yang menjadi sumber halaman `/pesanan/abandoned-cart` di dashboard. Mengubahnya memutus pelaporan tersebut |
| 3 | `DISTRICT` dipilih → hitung & tampilkan ongkir (§17.1); kecamatan tanpa ongkir → `SHIPPING_RATE_NOT_FOUND` (§17.3) | **Tidak ada tampilan ongkir.** Kode galat `SHIPPING_RATE_NOT_FOUND` tetap dipetakan secara defensif | Tidak ada endpoint ongkir di backend — diverifikasi terhadap `GET /v3/api-docs`: tidak ada *path* maupun skema terkait ongkir/*shipping*, dan `CreateOrderDto` tidak memuat atribut ongkir |
| 4 | Field `PHONE` memakai mask `+62 #### #### ####` seperti markup lama | **Mask digit saja + normalisasi saat blur** | Mask lama memaksa awalan literal `+62`, sehingga pelanggan yang mengetik `08…` menghasilkan `6208…` saat dikirim. Normalisasi §16.1 sekaligus memperbaiki ini, dan sejalan dengan placeholder yang di-*seed* backend (`Contoh: 08123456789`) |
| 5 | — | Custom Field juga disertakan pada payload `ABANDON` | Satu penyusun payload untuk kedua jalur; menghindari dua bentuk payload yang harus dipelihara terpisah |

### 2.1 Catatan tambahan: urutan pemulihan galat

`VALUE_NOT_IN_OPTIONS` (muat ulang konfigurasi) dan `LOCATION_HIERARCHY_MISMATCH`
(setel ulang rantai lokasi) **wajib dijalankan sebelum** pemasangan tanda galat
per field. Keduanya membangun ulang state field, sehingga bila dijalankan
sesudahnya justru menghapus tanda galat yang baru dipasang — pelanggan melihat
submit gagal tanpa satu pun keterangan. Implementasi memisahkan deteksi kode
(`hasErrorCode`) dari pemasangan tanda (`applyApiErrors`) khusus untuk ini.

---

## 3. Kepatuhan terhadap larangan §15.5

| Larangan | Bagaimana dipenuhi |
|---|---|
| Jangan bercabang atas `fieldKey` untuk memilih komponen | Pemilihan kontrol hanya lewat `controlOf(fieldType)`. `fieldKey` dikenali di **satu** tempat saja: `SYSTEM_FIELD_PAYLOAD_MAP` untuk penamaan atribut payload, sebagaimana diizinkan §18.1 |
| Jangan menganggap System Field berurutan di awal | Render mengikuti urutan larik apa adanya; cascading mencari field berdasarkan `fieldType`, bukan posisi |
| Jangan menyimpan konfigurasi di `localStorage` | Konfigurasi hanya hidup di `produkStore` selama halaman terbuka; dimuat ulang saat `VALUE_NOT_IN_OPTIONS` |
| Jangan memakai `innerHTML` untuk `label`/`helpText` | Keduanya dirender lewat interpolasi teks Vue |
| Jangan mempercayai validasi client sebagai penjaga | Validasi client murni UX; seluruh galat backend dipetakan kembali ke input |

Tipe yang tidak dikenal jatuh ke `TEXT` (bukan dilewatkan), sesuai §16.

---

## 4. Catatan CSS yang mudah terlewat

Jarak antar field pada form checkout **tidak** berasal dari kelas pembungkus
mana pun — `.receipent-form` dan `.receipent-form-item` tidak memiliki style —
melainkan dari selector adjacency `.input-group + .input-group { margin-top: 8px }`
di `bases/input.scss`.

Karena itu `DynamicForm` dan `DynamicField` sengaja **tidak merender elemen
pembungkus**: `DynamicForm` berupa *fragment* dan `DynamicField` langsung
me-*root* pada komponen `bases/*`. Menambahkan satu `<div>` saja di antaranya
memutus adjacency dan menghilangkan seluruh jarak antar field. Anchor untuk
`scrollToFirstError` dipasang sebagai atribut `data-field-key` yang diteruskan
ke elemen root komponen, bukan lewat pembungkus baru.

---

## 5. Status verifikasi

**Sudah diverifikasi terhadap backend berjalan (`http://localhost:8081`)**

- `CreateOrderDto.customFields` ada, `maxItems: 56`, item `{ fieldKey, value }`
- `idProvinsi` / `idKota` / `idKecamatan` bertipe `integer/int32` → payload wajib mengirim angka (§18.2)
- Enum `fieldType` backend tepat tujuh nilai, sesuai §15.3
- `ValidationRuleDto` hanya `minLength`, `maxLength`, `pattern` (§2.2)
- Parameter `/location/city` = `provinceId`, `/location/district` = `cityId` (lihat penyimpangan #1)
- Tidak ada endpoint ongkir (lihat penyimpangan #3)

**Sudah diverifikasi lewat pemeriksaan logika terhadap kode sesungguhnya** (40 kasus, seluruhnya lulus)

Penyusunan payload (System vs Custom, lokasi sebagai angka, `customFields`
selalu terkirim, nilai `0` tidak terbuang, tidak ada `field_key` System yang
bocor ke `customFields`), `isBlank`, `normalizePhone`, *fallback* tipe tak
dikenal, validasi (`required`/`maxLength`/`pattern`, `pattern` rusak tidak
menghalangi pesanan, field opsional kosong tidak digalatkan), dan pemetaan
kode galat.

**Belum diverifikasi — wajib dijalankan di staging**

Perilaku runtime terhadap produk sungguhan belum diuji karena tidak tersedia
`urlCheckout` produk berkonfigurasi di lingkungan pengembangan. Butir checklist
QA §20.3 yang menunggu pengujian tersebut: **31, 32, 33, 35, 36, 37, 42, 43, 44,
45, 47**. Butir **38** tidak berlaku dan **39** hanya sebagian (penyimpangan #3).

### 5.1 Risiko rilis yang perlu diketahui

Bila backend pada suatu lingkungan **belum** mengirim `formConfig` pada
`GET /produk/checkout`, halaman kini menampilkan pesan galat beserta tombol
"Muat ulang" dan **menonaktifkan tombol pesan**, alih-alih merender form kosong
yang mengirim payload tanpa data penerima (§18.6). Konsekuensinya: **checkout
tidak dapat dipakai sampai backend yang mengirim `formConfig` ter-*deploy*.**
Urutan rilis wajib backend lebih dahulu.

---

## 6. Celah yang diketahui

| Celah | Catatan |
|---|---|
| ARIA combobox pada `SelectCustom` | `aria-required`/`aria-invalid`/`aria-describedby` sudah terpasang lewat `InputCustom` di dalamnya, tetapi dropdown-nya `<div>` bukan `<select>` — belum ada `role="combobox"`, `aria-expanded`, maupun navigasi panah. Perbaikan menyentuh komponen bersama dan berada di luar cakupan fitur ini |
| `helpText` | Dirender pada slot pesan yang sama dengan galat; galat mengalahkan `helpText`. Konsekuensinya `helpText` tersembunyi selama field bergalat |
| Tanpa test runner | Repositori landing-page belum memiliki Vitest; pemeriksaan logika §5 dijalankan sebagai skrip sekali pakai, belum menjadi test yang berjalan di CI |
