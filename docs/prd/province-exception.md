# PRD — Fitur Disable Provinsi

| Field | Value |
|---|---|
| **Status** | In Review |
| **Feature** | Disable Provinsi |
| **Placement** | Pengaturan → Disable Provinsi |
| **Role Access** | `OWNER` only |

---

## 1. Background

Saktiform adalah platform e-commerce berbasis WhatsApp yang mengelola pengiriman pesanan ke seluruh wilayah Indonesia. Data provinsi, kota, dan kecamatan digunakan di berbagai titik: form pembuatan pesanan dari Chat, form edit pesanan, dan halaman checkout publik yang diakses pelanggan.

Backend memiliki mekanisme "province blocking" yang bersifat global: provinsi yang diblokir akan dihilangkan dari semua endpoint lokasi publik (`GET /location/province`, `/location/city`, `/location/district`) secara cascade. Artinya, memblokir satu provinsi secara otomatis menyembunyikan seluruh kota dan kecamatannya di seluruh sistem — termasuk pada form pemesanan oleh agen dan halaman checkout publik pelanggan.

Saat ini, mekanisme ini hanya dapat dioperasikan langsung melalui API. Belum ada antarmuka di dashboard untuk menggunakannya.

---

## 2. Problem Statement

OWNER tidak memiliki cara untuk mengelola provinsi mana saja yang aktif di sistem tanpa mengakses API secara langsung. Tidak ada UI untuk:

- Melihat provinsi mana yang sedang diblokir.
- Menambahkan satu atau beberapa provinsi ke daftar blokir sekaligus.
- Menghapus provinsi dari daftar blokir.

Kebutuhan ini muncul misalnya ketika bisnis tidak melayani pengiriman ke provinsi tertentu, atau ketika ada kebijakan operasional yang membatasi area layanan.

---

## 3. Goal

Menyediakan halaman manajemen di menu Pengaturan yang memungkinkan OWNER untuk:

1. Melihat daftar provinsi yang sedang diblokir.
2. Memblokir beberapa provinsi sekaligus melalui sebuah modal dengan multi-select.
3. Membuka blokir provinsi satu per satu dari baris tabel.

Perubahan berdampak segera ke seluruh sistem karena efeknya dikendalikan oleh backend.

---

## 4. Scope

- Halaman list provinsi yang diblokir di bawah menu Pengaturan, dengan pola layout yang sama seperti Block IP.
- Aksi **block** secara bulk: modal dengan `MultipleSelectCustom` untuk memilih beberapa provinsi, submit satu kali ke `POST /master/province/block`.
- Aksi **unblock** per baris: menggunakan `POST /master/province/unblock` dengan id provinsi yang dipilih.
- Integrasi dengan empat endpoint:
  - `GET /master/province/blocked` — daftar provinsi yang sedang diblokir.
  - `GET /location/province` — daftar provinsi yang tersedia untuk diblokir (sudah mengecualikan yang diblokir).
  - `POST /master/province/block` — memblokir satu atau beberapa provinsi.
  - `POST /master/province/unblock` — membuka blokir satu atau beberapa provinsi.
- Entri kartu baru di halaman `/pengaturan`.
- Akses dibatasi ke role `OWNER` melalui `rolePermission` di route guard.

---

## 5. Out of Scope

- Manajemen kota atau kecamatan secara langsung (cascade ditangani otomatis oleh backend).
- Notifikasi ke pelanggan yang terdampak ketika sebuah provinsi diblokir.
- Riwayat perubahan (audit log) pemblokiran provinsi.
- Pemblokiran sementara (dengan tanggal kadaluarsa).
- Fitur preview dampak sebelum memblokir (jumlah order/pelanggan aktif yang terdampak).
- Bulk unblock (unblock tetap dilakukan satu provinsi per baris).

---

## 6. User Stories

**US-01 — Melihat daftar provinsi yang diblokir**
> Sebagai OWNER, saya ingin melihat daftar provinsi yang saat ini diblokir, agar saya tahu wilayah mana yang tidak aktif di sistem.

**US-02 — Memblokir beberapa provinsi sekaligus**
> Sebagai OWNER, saya ingin memblokir beberapa provinsi dalam satu aksi, agar saya tidak perlu mengulangi proses satu per satu ketika ingin menonaktifkan banyak wilayah sekaligus.

**US-03 — Membuka blokir provinsi**
> Sebagai OWNER, saya ingin membuka blokir provinsi dari baris tabel, agar wilayah tersebut kembali aktif dan dapat dipilih di seluruh sistem.

---

## 7. Functional Requirements

### FR-01 — Halaman daftar provinsi yang diblokir

- Halaman mengambil data dari `GET /master/province/blocked` saat `onMounted`.
- Tabel menampilkan dua kolom: **Nama Provinsi** (`provinceName`) dan **Aksi**.
- Jika tidak ada data, tabel menampilkan empty state.
- Tidak ada pagination karena data tidak di-page oleh backend (response adalah flat array).

### FR-02 — Modal tambah: block bulk

- Tombol **"Tambah"** membuka modal.
- Modal mengambil daftar provinsi tersedia dari `GET /location/province` saat modal dibuka.
- Modal berisi komponen `MultipleSelectCustom` yang menampilkan provinsi yang belum diblokir sebagai pilihan.
- Setiap provinsi yang dipilih dari dropdown muncul sebagai chip/tag di dalam field input, mengikuti pola yang sama dengan pemilihan variabel di modal Add Chat Template.
- Pengguna dapat memilih lebih dari satu provinsi sebelum submit.
- Tombol **"Blokir"** mengirim `POST /master/province/block` dengan body `List<Integer>` berisi semua id provinsi yang dipilih.
- Tombol **"Batal"** menutup modal tanpa aksi.
- Submit tidak bisa dilakukan jika tidak ada provinsi yang dipilih (tombol disabled).

### FR-03 — Aksi unblock per baris

- Setiap baris memiliki ikon hapus yang membuka modal konfirmasi.
- Modal konfirmasi menampilkan nama provinsi yang akan di-unblock.
- Konfirmasi mengirim `POST /master/province/unblock` dengan body `[id]`.
- Setelah berhasil, baris tersebut hilang dari tabel dan tabel di-refresh.

### FR-04 — Feedback aksi

- Setiap aksi (block/unblock) menampilkan toast sukses atau gagal melalui `alertStore`.
- Selama request berlangsung, tombol menampilkan loading state dan tidak bisa diklik ulang.
- Jika `GET /location/province` gagal saat modal dibuka, dropdown kosong dan tombol "Blokir" dinonaktifkan.

### FR-05 — Navigasi

- Halaman dapat diakses dari kartu menu di `/pengaturan`.
- Breadcrumb: **Pengaturan → Disable Provinsi**.
- Role selain `OWNER` yang mencoba akses langsung diredirect ke `/not-found`.

---

## 8. Non-Functional Requirements

- **Konsistensi UI**: Layout halaman utama mengikuti pola Block IP (`Table` + tombol "Tambah" + modal). Pola multi-select di modal mengikuti pola Add Chat Template (multi-select chips).
- **Komponen yang digunakan**: `Table`, `Modal`, `MultipleSelectCustom`, `ButtonCustom` — semua sudah tersedia, tidak perlu komponen baru.
- **Responsif**: Mengikuti pola `responsiveStore.isMobile` yang sudah ada di komponen lain.
- **Tidak ada duplikasi store**: Store baru di `src/modules/pengaturan/province-exception/stores/provinceExceptionStore.ts`, mengikuti pola Pinia yang sudah ada (Options API, `initX()` functions, `errorHelper`).
- **Keamanan**: Akses halaman dibatasi oleh `rolePermission: ['OWNER']` di route meta, bukan hanya disembunyikan dari UI.

---

## 9. Acceptance Criteria

**AC-01**: Membuka `/pengaturan` menampilkan kartu "Disable Provinsi" yang mengarah ke `/pengaturan/disable-provinsi`.

**AC-02**: Halaman memuat dan menampilkan daftar provinsi yang diblokir dari `GET /master/province/blocked`. Jika kosong, empty state ditampilkan.

**AC-03**: Menekan "Tambah" membuka modal. Modal memanggil `GET /location/province` dan hasilnya ditampilkan di `MultipleSelectCustom`.

**AC-04**: Memilih satu atau lebih provinsi di modal menyebabkan mereka muncul sebagai chip/tag di dalam field. Tombol "Blokir" aktif.

**AC-05**: Submit pada modal berhasil memanggil `POST /master/province/block` dengan array id yang benar, modal tertutup, dan tabel di-refresh dengan provinsi baru yang muncul.

**AC-06**: Menekan ikon hapus di baris provinsi membuka modal konfirmasi yang menampilkan nama provinsi tersebut.

**AC-07**: Konfirmasi unblock berhasil memanggil `POST /master/province/unblock` dengan `[id]`, modal tertutup, dan baris tersebut hilang dari tabel.

**AC-08**: Jika request `block` atau `unblock` gagal, toast error ditampilkan dan data tabel tidak berubah.

**AC-09**: Seluruh tombol aksi tidak bisa diklik ulang selama request berlangsung (loading state aktif).

**AC-10**: Login sebagai `ADMIN` atau `CUSTOMER_SERVICE` lalu akses `/pengaturan/disable-provinsi` langsung → diredirect ke `/not-found`.

---

## 10. Edge Cases

| # | Skenario | Ekspektasi |
|---|---|---|
| EC-01 | `GET /location/province` mengembalikan array kosong (semua provinsi sudah diblokir) | Field `MultipleSelectCustom` di modal kosong, tombol "Blokir" tetap disabled, tampilkan pesan informatif |
| EC-02 | `GET /location/province` gagal saat modal dibuka | Dropdown kosong, tombol "Blokir" disabled, toast error ditampilkan |
| EC-03 | `POST /master/province/unblock` mengembalikan 404 | Toast error dari response backend ditampilkan, tabel tidak berubah |
| EC-04 | `POST /master/province/block` mengembalikan 404 (salah satu id tidak dikenal) | Toast error ditampilkan, modal tetap terbuka sehingga pengguna bisa memeriksa pilihan |
| EC-05 | Network error / timeout saat `GET /master/province/blocked` di halaman utama | Tabel tidak tampil, ditampilkan pesan error — bukan empty state yang menyesatkan |
| EC-06 | Pengguna membuka modal "Tambah" lalu ada session lain yang memblokir provinsi yang sama sebelum submit | Backend menangani duplikat; frontend menampilkan pesan error dari response |

---

## 11. Open Questions

Pertanyaan berikut masih belum terjawab dan perlu dikonfirmasi sebelum atau selama implementasi.

| # | Pertanyaan | Dampak terhadap implementasi |
|---|---|---|
| **OQ-07** | Apakah perlu fitur search/filter di tabel daftar provinsi yang diblokir? | Menentukan apakah prop `search` di `Table` perlu diaktifkan dan apakah store perlu mendukung filter lokal |
| **OQ-09** | Apakah modal konfirmasi unblock perlu menampilkan peringatan bahwa kota dan kecamatan juga akan aktif kembali? | Menentukan copy teks di modal konfirmasi |
| **OQ-10** | Apakah memblokir provinsi berdampak pada pesanan yang sudah ada sebelumnya (dengan alamat di provinsi tersebut)? | Bukan blocker implementasi frontend, tapi penting untuk menentukan apakah perlu warning copy di modal block |

---

## 12. API & Data Reference

### Endpoint ringkasan

| Method | Endpoint | Kapan dipanggil | Body / Params |
|---|---|---|---|
| `GET` | `/master/province/blocked` | `onMounted` halaman | — |
| `GET` | `/location/province` | Saat modal "Tambah" dibuka | — |
| `POST` | `/master/province/block` | Submit modal "Tambah" | `List<Integer>` (province ids) |
| `POST` | `/master/province/unblock` | Konfirmasi hapus per baris | `List<Integer>` (satu id) |

### Response shape `GET /master/province/blocked`

```json
{
  "success": true,
  "message": "Success",
  "data": [
    { "id": 11, "provinceName": "Aceh" },
    { "id": 32, "provinceName": "Jawa Barat" }
  ]
}
```

`data` adalah flat array — **bukan** Spring Page, tidak ada `content` atau `pageable`.

### Response shape `GET /location/province`

```json
{
  "success": true,
  "message": "Success",
  "data": [
    { "id": 1, "provinceName": "DKI Jakarta" },
    { "id": 2, "provinceName": "Jawa Timur" }
  ]
}
```

Hanya mengembalikan provinsi yang **belum** diblokir — digunakan langsung sebagai sumber data picker.

---

## 13. UI Flow

```
/pengaturan
  └── Kartu "Disable Provinsi" → /pengaturan/disable-provinsi

/pengaturan/disable-provinsi  (OWNER only)
  ├── onMounted → provinceExceptionStore.onGetBlocked()
  │     └── GET /master/province/blocked → isi tabel
  │
  ├── Tabel: kolom [Nama Provinsi | Aksi]
  │
  ├── Tombol "Tambah"
  │     └── Buka modal
  │           ├── onOpen → provinceExceptionStore.onGetAvailable()
  │           │     └── GET /location/province → isi dropdown
  │           ├── MultipleSelectCustom
  │           │     └── Pilih satu atau lebih provinsi → muncul sebagai chips
  │           ├── "Blokir" (disabled jika tidak ada pilihan)
  │           │     └── POST /master/province/block → reload tabel
  │           └── "Batal" → tutup modal
  │
  └── Row action: ikon hapus
        └── Modal konfirmasi nama provinsi
              ├── "Hapus"
              │     └── POST /master/province/unblock → baris hilang dari tabel
              └── "Batal" → tutup modal
```
