# TDD — Conversation Label (Frontend / Dashboard)

| Field | Value |
|---|---|
| Feature | **Conversation Label** — UI di Saktiform Dashboard (ekstensi modul `chat`) |
| Dokumen induk | [PRD Frontend](../prd/conversation-label-frontend.md) (Ready for Implementation), [PRD Backend](../prd/conversation-label.md), [TDD Backend](./conversation-label.md), [API Reference §6.13](../api-reference.md) |
| Stack | Vue 3 `<script setup>` + TypeScript, Vite, Pinia (Options API `defineStore`), Axios, SCSS utility classes |
| Referensi FE | [architecture.md](../frontend/architecture.md), [component-inventory.md](../frontend/component-inventory.md), [business-modules.md](../frontend/business-modules.md), [ui-flow.md](../frontend/ui-flow.md) |
| Status | Draft for Implementation |
| Last updated | 2026-07-08 (revisi: halaman `/chat/label` + sub-menu; serialisasi labelId lokal; sinkron dengan kode aktual) |

> TDD ini menerjemahkan PRD Frontend menjadi desain teknis konkret **selaras konvensi dashboard existing**: ekstensi modul `src/modules/chat/`, store Pinia Options-API, helper `apiConfig/method.ts`, komponen `common/`. Snippet TypeScript/Vue = acuan (skeleton), bukan kode final; nama simbol final mengikuti review kode & lint dashboard.

> **Revisi keputusan (2026-07-08) — disinkronkan dengan kode aktual:**
> 1. **Manajemen master label = halaman `/chat/label`** (komponen `LabelManager.vue` + sub-menu sidebar Chat), **bukan** `LabelManagerModal`.
> 2. **Serialisasi `labelId` = Opsi B (lokal)** — dibangun manual di action chatStore; **tanpa** mengubah `apiConfig/client.ts` global. Lihat §6.
> 3. **`ChatItem` aktual** dibentuk oleh `mapToChatItem()` (`id:number, name, message, time, status, chatStatus, unreadCount`) — bukan bentuk hipotetis di §3 versi awal. Tambah `labels` di sana.
> 4. **Tidak ada interface `ConversationDetail`** di kode; detail digabung ke objek `selectedChat` secara inline di `pages/chat/index.vue`. Simpan `labels` di `selectedChat`.
> 5. **Filter tab & fetch** memakai argumen `ChatQueryParams` (dari `getFilters()` di halaman), **bukan** state `chatStore.filter.labelIds`. Tambah `labelId` ke `ChatQueryParams`.
> 6. **`ChipCustom` tidak mendukung warna hex kustom** → `LabelChips` standalone.
> 7. **Tombol "+ Label"** tampil untuk semua percakapan yang dibuka (Assigned/Unassigned, termasuk `closed`).

---

## Daftar Isi
1. [Konvensi yang Diwarisi](#1-konvensi-yang-diwarisi)
2. [Struktur File (ekstensi modul chat)](#2-struktur-file-ekstensi-modul-chat)
3. [TypeScript Types](#3-typescript-types)
4. [`labelStore.ts` (baru)](#4-labelstorets-baru)
5. [Perubahan `chatStore.ts`](#5-perubahan-chatstorets)
6. [Serialisasi query `labelId` (repeatable)](#6-serialisasi-query-labelid-repeatable)
7. [Pemetaan API (helper calls)](#7-pemetaan-api-helper-calls)
8. [Util Warna (`labelColor.ts`)](#8-util-warna-labelcolorts)
9. [Desain Komponen](#9-desain-komponen)
10. [Integrasi ke `ChatList` & `ChatDetail`](#10-integrasi-ke-chatlist--chatdetail)
11. [Validasi Client](#11-validasi-client)
12. [Error, Loading, Empty State](#12-error-loading-empty-state)
13. [Lifecycle & Edge Case](#13-lifecycle--edge-case)
14. [Rencana Implementasi & Checklist QA](#14-rencana-implementasi--checklist-qa)

---

## 1. Konvensi yang Diwarisi

| Aspek | Konvensi (dipakai apa adanya) |
|---|---|
| Store | `defineStore('labelStore', { state, getters, actions })` (Options API). Auto-import (tanpa `import`). |
| API helper | `getData(type,url,params)`, `postData(type,url,data)`, `putData(type,url,data)`, `destroyData(type,url)` — arg pertama `type='api_url'`. `errorHelper(err)`. |
| Pola action | `try { const res = await getData('api_url', url, params); return res.data } catch(err){ alertStore.setAlert(msg,'danger'); return errorHelper(err) }`. Sukses aksi tulis → `alertStore.setAlert(msg,'success')`. |
| Auth/scope | `useAuthStore().user.activeWorkspace.id` → query `workspaceId`. Token via interceptor otomatis. |
| Envelope | `{ success, message, data }`. List paginated = Spring `Page` di `data` (`content[]`, `totalElements`, `totalPages`, `number` 0-idx). Master label = **array biasa** di `data` (bukan Page). **Kirim `page` 1-indexed** untuk list conversation. |
| Modal | `Modal` (`#content` + `#action` slot). `ConfirmModal` (`title/action/actionVerb/visible/loading`, emit `closeModal`,`onAction`). |
| Chip/tag | `ChipCustom` (basis) — dibungkus `LabelChips` untuk latar warna kustom + kontras. |
| Format | `functions/moment.ts`, `functions/formHelper.ts` (`validateForm`), `functions/formater.ts`. |
| Toast | `useAlertStore().setAlert(message, 'success'|'danger')`. |

`errMsg(err)` = `err.response?.data?.message || 'Jaringan Bermasalah'`.

---

## 2. Struktur File (ekstensi modul chat)

```
src/pages/chat/
└── label.vue                        # (baru) route /chat/label (name: chat-label); render <LabelManager/> dlm DashboardContent

src/stores/
└── sidebarStore.ts                  # (ubah) tambah child { label:'Label', route:{name:'chat-label'} } di grup Chat

src/modules/chat/
├── store/
│   ├── chatStore.ts                 # (ubah) mapToChatItem+ChatItem labels; ChatQueryParams+labelId; fetch* serialisasi labelId (lokal); patchChatLabels
│   └── labelStore.ts                # (baru)
├── types.ts                         # (ubah) tambah LabelDto, LabelRequest, AssignLabelRequest; ChatItem.labels
├── utils/
│   └── labelColor.ts                # (baru)
└── components/
    ├── ChatList.vue                 # (ubah) LabelChips per baris + filter label (MultipleSelectCustom) di modal "Filter Chat"
    ├── ChatDetail.vue               # (ubah) LabelChips + tombol "+ Label" (LabelAssignDropdown) di header
    └── label/                       # (baru)
        ├── LabelChips.vue
        ├── LabelAssignDropdown.vue
        ├── LabelManager.vue         # isi halaman /chat/label (list + form Modal + hapus ConfirmModal)
        └── LabelColorPicker.vue
```
`src/pages/chat/label.vue` = **route baru** (`name: chat-label`, `parent: chat`, breadcrumb Chat › Label, `requiredAuth: 1`, tanpa `rolePermission`). `src/pages/chat/index.vue` juga berubah (thread `labelId` via `getFilters()`, simpan `labels` di `selectedChat`, `onMounted` panggil `labelStore.fetchList()`).

---

## 3. TypeScript Types

Tambahan di `src/modules/chat/types.ts`:

```ts
export interface LabelDto {
  id: number
  name: string
  colorHex: string        // selalu #rrggbb dari backend
}

export interface LabelRequest {
  name: string
  colorHex: string        // #RRGGBB (dinormalisasi client → #rrggbb)
}

export interface AssignLabelRequest {
  labelIds: number[]
}

// ChatItem AKTUAL (src/modules/chat/types.ts) — dibentuk oleh mapToChatItem(); tambah field labels
export interface ChatItem {
  id: number
  name: string
  phone: string
  product: string
  message: string
  time: string
  handledBy: string
  status: 'open' | 'pending' | 'closed'
  chatStatus: 'open' | 'pending'
  history: MessageItem[]
  unreadCount?: number
  labels: LabelDto[]       // (baru) default [] bila tidak ada
}
```

> **Catatan sinkron kode:** Tidak ada interface `ConversationDetail` di kode. Respons `/conversation/detail` (`namaKontak`, `phoneNumber`, `handledBy`, `status`, `selectedOrder`, dan kini `labels`) digabung inline ke objek `selectedChat` di `pages/chat/index.vue` (`handleSelectChat`). Karena itu, simpan `labels` dari `detailRes.data.labels` ke `selectedChat.labels` (bukan interface terpisah).
>
> `mapToChatItem` di `chatStore.ts` harus menambah `labels: raw.labels || []` agar chip pada baris list terisi dari respons `/conversation/assigned|unassigned`. Backend sudah mengirim `labels` pada list & detail — cukup dipetakan; tidak perlu fetch tambahan untuk read.

---

## 4. `labelStore.ts` (baru)

Options-API `defineStore`. Menyimpan master label workspace + flag loading; action CRUD master + assign/unassign.

```ts
export const useLabelStore = defineStore('labelStore', {
  state: () => ({
    list: [] as LabelDto[],       // master label workspace (picker, filter, manager)
    loadingList: false,
    actionLoading: false,         // assign/unassign/create/update/delete in-flight
  }),

  getters: {
    workspaceId: () => useAuthStore().user.activeWorkspace.id,
  },

  actions: {
    // ---- master label ----
    async fetchList() {
      this.loadingList = true
      try {
        const res = await getData('api_url', '/chat/label', { workspaceId: this.workspaceId })
        this.list = res.data.data ?? []
        return res.data
      } catch (err) { useAlertStore().setAlert(errMsg(err), 'danger'); return errorHelper(err) }
      finally { this.loadingList = false }
    },

    async create(payload: LabelRequest) {
      const alert = useAlertStore(); this.actionLoading = true
      try {
        const res = await postData('api_url', `/chat/label?workspaceId=${this.workspaceId}`, payload)
        alert.setAlert('Label dibuat', 'success')
        await this.fetchList()
        return res.data.data as LabelDto
      } catch (err) { alert.setAlert(errMsg(err), 'danger'); return null }
      finally { this.actionLoading = false }
    },

    async update(id: number, payload: LabelRequest) {
      const alert = useAlertStore(); this.actionLoading = true
      try {
        const res = await putData('api_url', `/chat/label/${id}?workspaceId=${this.workspaceId}`, payload)
        alert.setAlert('Label diperbarui', 'success')
        await this.fetchList()
        return res.data.data as LabelDto
      } catch (err) { alert.setAlert(errMsg(err), 'danger'); return null }
      finally { this.actionLoading = false }
    },

    async remove(id: number) {
      const alert = useAlertStore(); this.actionLoading = true
      try {
        await destroyData('api_url', `/chat/label/${id}?workspaceId=${this.workspaceId}`)
        alert.setAlert('Label dihapus', 'success')
        await this.fetchList()
        return true
      } catch (err) { alert.setAlert(errMsg(err), 'danger'); return false }
      finally { this.actionLoading = false }
    },

    // ---- assignment ----
    async assign(conversationId: string, labelIds: number[]) {
      const alert = useAlertStore(); this.actionLoading = true
      try {
        const body: AssignLabelRequest = { labelIds }
        const res = await postData('api_url',
          `/chat/conversation/${conversationId}/label?workspaceId=${this.workspaceId}`, body)
        return res.data.data as LabelDto[]   // label terpasang setelah assign
      } catch (err) { alert.setAlert(errMsg(err), 'danger'); return null }
      finally { this.actionLoading = false }
    },

    async unassign(conversationId: string, labelId: number) {
      const alert = useAlertStore(); this.actionLoading = true
      try {
        await destroyData('api_url',
          `/chat/conversation/${conversationId}/label/${labelId}?workspaceId=${this.workspaceId}`)
        return true
      } catch (err) { alert.setAlert(errMsg(err), 'danger'); return false }
      finally { this.actionLoading = false }
    },

    async listForConversation(conversationId: string) {   // opsional (detail sudah bawa labels)
      const res = await getData('api_url',
        `/chat/conversation/${conversationId}/label`, { workspaceId: this.workspaceId })
      return res.data.data as LabelDto[]
    },

    reset() { this.list = []; this.loadingList = false; this.actionLoading = false },
  },
})
```

> Master label `GET /chat/label` mengembalikan **array**, bukan Page — akses `res.data.data` langsung.
> Panggil `reset()` + `fetchList()` saat workspace aktif berganti.

---

## 5. Perubahan `chatStore.ts`

Minimal-invasif, **selaras kode aktual** (filter via argumen `ChatQueryParams`, bukan state `filter`):

```ts
// 1) ChatQueryParams (chatStore.ts) — tambah labelId:
export interface ChatQueryParams {
  isUnread?: boolean; agent?: string; startDate?: string; endDate?: string;
  statusOrder?: string; statusPesan?: string; keyword?: string;
  labelId?: number[]   // (baru) — array; diserialisasi manual (lihat §6)
}

// 2) mapToChatItem — tambah labels:
return { /* …field existing… */, labels: raw.labels || [] }

// 3) fetchAssignedChats / fetchUnassignedChats — serialisasi labelId LOKAL (Opsi B §6):
//    - keluarkan labelId dari objek params (agar tidak ikut diserialisasi Axios sbg labelId[]=..)
//    - susun query string manual & tempel ke URL
const { labelId, ...rest } = filters
const params: any = { workspaceId, page, limit, ...rest }
// bersihkan '' / null / undefined seperti kode existing …
let url = `${prefix}/assigned`
if (Array.isArray(labelId) && labelId.length) {
  const qs = labelId.map((id) => `labelId=${encodeURIComponent(id)}`).join('&')
  url += (url.includes('?') ? '&' : '?') + qs
}
const response = await getData('api_url', url, params)  // params sisanya tetap sbg query biasa

// 4) Helper patch label pada item tertentu (optimistic setelah assign/unassign).
//    id ChatItem = number; conversationId dari detail = string → bandingkan via String().
patchChatLabels(conversationId: string | number, labels: LabelDto[]) {
  const patch = (arr: any[]) => {
    const it = arr.find((c) => String(c.id) === String(conversationId))
    if (it) it.labels = labels
  }
  patch(this.assignedChats); patch(this.unassignedChats)
}
```

> **Threading dari halaman:** `pages/chat/index.vue` → `getFilters()` menambah `labelId: selectedLabelIds.value.length ? selectedLabelIds.value : undefined`. Nilai berasal dari `MultipleSelectCustom` di modal "Filter Chat" (`handleApplyFilter`). Reset ke page 1 (sudah default `fetchAssigned/Unassigned(1, …)`).
> `patchChatLabels` dipanggil oleh `ChatDetail`/halaman setelah assign/unassign sukses agar chip di baris list ikut ter-update tanpa full refetch. `selectedChat.labels` juga diperbarui langsung.
> **Catatan:** `getData(type,url,params)` menggabungkan `params` sebagai query — karena `labelId` sudah ditaruh di `url`, jangan sertakan lagi di `params` (hindari duplikasi).

---

## 6. Serialisasi query `labelId` (repeatable)

Backend mem-bind `@RequestParam(required=false) List<Long> labelId` dari `?labelId=1&labelId=2`. **Axios v1 default** menserialisasi array sebagai `labelId[]=1&labelId[]=2` (dengan `[]`) yang **tidak** cocok.

**KEPUTUSAN (2026-07-08): Opsi B — bangun query `labelId` manual di action chatStore.** Alasan: **nol risiko** terhadap endpoint lain (tidak menyentuh `apiConfig/client.ts` global yang dipakai seluruh app), tanpa dependency baru.

```ts
// di fetchAssignedChats / fetchUnassignedChats:
const { labelId, ...rest } = filters
const params: any = { workspaceId, page, limit, ...rest }   // param non-array normal via Axios
let url = `${prefix}/assigned`                                // atau `${prefix}/unassigned`
if (Array.isArray(labelId) && labelId.length) {
  const qs = labelId.map((id) => `labelId=${encodeURIComponent(id)}`).join('&')
  url += (url.includes('?') ? '&' : '?') + qs                // → ?labelId=1&labelId=2
}
const response = await getData('api_url', url, params)
```

**Opsi A (ditolak untuk MVP):** `paramsSerializer: { indexes: null }` global di `client.ts` lebih ringkas namun memengaruhi SEMUA request; disimpan sebagai catatan bila kelak banyak endpoint butuh array-repeatable.

> Verifikasi: query akhir menjadi `labelId=1&labelId=2` (bukan `labelId[]`). Uji dengan 1 dan >1 label.

---

## 7. Pemetaan API (helper calls)

| Store action | Helper | URL |
|---|---|---|
| `labelStore.fetchList` | `getData` | `/chat/label?workspaceId` |
| `labelStore.create` | `postData` | `/chat/label?workspaceId` (body `{name,colorHex}`) |
| `labelStore.update` | `putData` | `/chat/label/{id}?workspaceId` (body `{name,colorHex}`) |
| `labelStore.remove` | `destroyData` | `/chat/label/{id}?workspaceId` |
| `labelStore.assign` | `postData` | `/chat/conversation/{convId}/label?workspaceId` (body `{labelIds}`) |
| `labelStore.unassign` | `destroyData` | `/chat/conversation/{convId}/label/{labelId}?workspaceId` |
| `labelStore.listForConversation` | `getData` | `/chat/conversation/{convId}/label?workspaceId` |
| `chatStore.fetchAssignedChats` | `getData` | `/conversation/assigned?workspaceId&…&labelId=` |
| `chatStore.fetchUnassignedChats` | `getData` | `/conversation/unassigned?workspaceId&…&labelId=` |
| `chatStore.fetchConversationDetail` | `getData` | `/conversation/detail?conversationId` (respons kini bawa `labels`) |

---

## 8. Util Warna (`labelColor.ts`)

```ts
const PRESET = [
  '#ef4444','#f97316','#f59e0b','#eab308','#22c55e','#10b981',
  '#3b82f6','#6366f1','#8b5cf6','#ec4899','#64748b','#111827',
] as const

const HEX6 = /^#?[0-9a-fA-F]{6}$/

export function isValidHex(raw: string): boolean {
  return !!raw && HEX6.test(raw.trim())
}

export function normalizeHex(raw: string): string {
  const t = (raw ?? '').trim()
  if (!HEX6.test(t)) throw new Error('Warna harus format #RRGGBB (6 digit heksadesimal)')
  return (t.startsWith('#') ? t : `#${t}`).toLowerCase()
}

/** Warna teks kontras (hitam/putih) untuk latar hex. */
export function textColorOn(hex: string): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const lum = 0.299 * r + 0.587 * g + 0.114 * b
  return lum < 140 ? '#ffffff' : '#111827'
}

export const presetColors = PRESET
```

> `normalizeHex` konsisten dengan `HexColor.normalize` backend (6-digit, `#` opsional, output lowercase). Client menolak `#RGB`/`#RRGGBBAA` lebih awal.

---

## 9. Desain Komponen

### 9.1 `LabelChips.vue`
- **Props:** `{ labels: LabelDto[]; max?: number }` (default `max = 3`). **Emits:** —.
- Render chip untuk tiap label (hingga `max`), sisanya jadi chip `+N`.
- Tiap chip: `:style="{ backgroundColor: l.colorHex, color: textColorOn(l.colorHex) }"`, teks `l.name`, kelas kecil (padding/rounded). Non-interaktif (read-only).
- Bila `labels.length === 0` → render nihil.

```vue
<template>
  <span class="label-chips">
    <span v-for="l in shown" :key="l.id" class="label-chip"
          :style="{ backgroundColor: l.colorHex, color: textColorOn(l.colorHex) }">{{ l.name }}</span>
    <span v-if="hidden > 0" class="label-chip label-chip--more">+{{ hidden }}</span>
  </span>
</template>
```

### 9.2 `LabelAssignDropdown.vue`
- **Props:** `{ conversationId: string | number; assigned: LabelDto[] }`. **Emits:** `changed(labels: LabelDto[])`.
- Sumber daftar: `labelStore.list` (panggil `fetchList()` bila kosong). Tandai tercentang bila `assigned.some(a => a.id === l.id)`.
- Interaksi baris:
  - **Centang** (belum terpasang) → `await labelStore.assign(String(conversationId), [l.id])` → hasil = daftar label terkini → `emit('changed', labels)`.
  - **Uncentang** (terpasang) → `await labelStore.unassign(String(conversationId), l.id)` → hitung `labels = assigned.filter(x => x.id !== l.id)` → `emit('changed', labels)`.
- Field search (filter `list` by nama), link **"+ Tambah Label"** → `router.push({ name: 'chat-label' })` (redirect ke halaman manajemen), empty state bila `list` kosong ("Belum ada label. Buat dulu di menu Label.").
- Bungkus dalam `DropdownCustom`; disable interaksi saat `labelStore.actionLoading`.

### 9.3 Halaman `/chat/label` + `LabelManager.vue`

**`src/pages/chat/label.vue`** (route baru):
```vue
<script setup lang="ts">
// page
</script>
<template>
  <DashboardContent>
    <LabelManager />
  </DashboardContent>
</template>
<route lang="yaml">
name: chat-label
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  breadcrumb:
    - name: Chat
      route: { name: 'chat' }
    - name: Label
      route: null
</route>
```

**`LabelManager.vue`** (isi halaman — menggantikan `LabelManagerModal`):
- **Props/Emits:** — (halaman mandiri; baca/tulis via `labelStore`).
- `onMounted` → `labelStore.fetchList()`.
- **List:** `Table` (kolom: Warna [swatch], Nama, Aksi) atau daftar sederhana; tombol **"Tambah Label"** → buka `Modal` form (`editing=null`).
- **Form (Modal):** `InputCustom` name + `<LabelColorPicker v-model="colorHex" />`. Simpan → validasi (`name` non-kosong, `isValidHex`) → `labelStore.create` / `labelStore.update(editing.id)` → tutup modal (store sudah `fetchList()` ulang).
- **Hapus:** `ConfirmModal` (peringatan cascade "Label akan dilepas dari semua percakapan.") → `labelStore.remove(id)`.
- **Empty state:** "Belum ada label di workspace ini." + CTA "Buat label pertama".
- Semua tombol disable saat `labelStore.actionLoading`; list skeleton/spinner saat `labelStore.loadingList`.

### 9.4 `LabelColorPicker.vue`
- **Props/`v-model`:** `modelValue: string` (hex). **Emits:** `update:modelValue`.
- Render grid `presetColors` sebagai swatch (klik → set + emit). Swatch terpilih diberi ring.
- Input hex opsional (`InputCustom`): on blur/enter → bila `isValidHex` → `normalizeHex` → emit; bila invalid → tampilkan pesan error kecil.
- Preview chip contoh (`backgroundColor` + `textColorOn`).

---

## 10. Integrasi ke `ChatList` & `ChatDetail`

### 10.1 `ChatList.vue` + `pages/chat/index.vue` (ubah)
- **Per baris (`ChatList`):** tambahkan `<LabelChips :labels="chat.labels" :max="3" />` di area meta baris (mis. baris ketiga, di bawah `message`).
- **Filter label (di modal "Filter Chat"):** tambah kontrol `MultipleSelectCustom` "Label" pada `filterForm` di modal existing, opsi dari `labelStore.list.map(l => ({ name: l.name, value: l.id }))`. `filterForm.labelIds: number[]`; ikut terkirim via `emit('apply-filter', payload)` → `handleApplyFilter` di halaman.
- **Tanpa tombol "Kelola Label" di header `ChatList`** (manajemen master kini via sub-menu **Label**/`/chat/label`). `ChatList` cukup baca `labelStore.list` untuk opsi filter.
- **`pages/chat/index.vue`:**
  - `onMounted` → tambah `labelStore.fetchList()` (untuk filter & picker) selain `initData()`.
  - `getFilters()` → tambah `labelId: labelIds.value.length ? labelIds.value : undefined` (state lokal `labelIds` di halaman, diisi dari `handleApplyFilter`).
  - `handleApplyFilter(filters)` → simpan `filters.labelIds` ke state lokal, lalu refetch kedua tab (page 1) seperti sekarang.
  - Simpan `labels` dari detail: di `handleSelectChat`, setelah `detailRes`, set `actualChat.labels = detailRes.data.labels || actualChat.labels || []`.

### 10.2 `ChatDetail.vue` (ubah)
- **Header** ([sekitar `chat?.name` + `<Badge>`]): render `<LabelChips :labels="chat.labels" />` + tombol **"+ Label"** (di grup ikon kanan header, dekat `cartPlus`/`Dropdown`) → toggle `LabelAssignDropdown`:
  ```vue
  <LabelAssignDropdown v-if="showAssign" :conversation-id="chat.id" :assigned="chat.labels || []"
     @changed="onLabelsChanged" />
  ```
- Tombol muncul untuk **semua percakapan yang dibuka** (tak bergantung tab/status).
- `onLabelsChanged(labels)`:
  ```ts
  chat.labels = labels                       // objek chat = selectedChat (reaktif)
  chatStore.patchChatLabels(chat.id, labels) // sinkron chip di baris list
  ```
- Optimistic + rollback: simpan snapshot `chat.labels` sebelum toggle; bila `assign`/`unassign` gagal (return null/false) → kembalikan snapshot + toast (toast sudah di-handle store).
- Tombol/dropdown disable saat `labelStore.actionLoading`.

> **Catatan `conversationId`:** `chat.id` (number) = id percakapan; endpoint assign pakai `String(chat.id)`. `selectedChat` di halaman adalah objek yang sama dengan `chat` prop di `ChatDetail` (diteruskan by-ref), sehingga update `chat.labels` langsung tampak di header.

---

## 11. Validasi Client

Pakai `functions/formHelper.ts` atau guard inline:
- **Create/Update label:** `name` required (trim non-kosong); `colorHex` → `isValidHex` sebelum submit; normalisasi `normalizeHex` saat kirim. Tombol Simpan `:disabled` bila invalid atau `actionLoading`.
- **Assign:** minimal 1 `labelId` (dropdown hanya mengirim 1 id per toggle).
- **Duplikat nama** ditangani server (case-insensitive) → tampilkan `message` backend & fokus ulang field nama.

---

## 12. Error, Loading, Empty State
- **Error server** → toast `alertStore` (`data.message`). Kasus khas: 400 duplikat nama, 400 all-or-nothing assign, 400 hex invalid (backstop).
- **Loading:** `labelStore.loadingList` (spinner di manager/picker), `labelStore.actionLoading` (disable tombol assign/simpan/hapus). Chip list tidak butuh loading tersendiri (menyatu di list).
- **Empty:** picker/manager tanpa label → empty state + CTA "Buat label pertama"; filter tanpa hasil → empty state inbox existing.
- **401** → interceptor existing hapus token (redirect saat navigasi berikutnya).

---

## 13. Lifecycle & Edge Case
- **Ganti workspace:** `labelStore.reset()` + `fetchList()`; bersihkan state lokal `labelIds` di `pages/chat/index.vue` (dan `filterForm.labelIds` di `ChatList`) agar tidak membawa id label workspace lain.
- **Optimistic + rollback:** bila `assign`/`unassign` gagal, kembalikan `detail.labels` & item list ke kondisi sebelum toggle (simpan snapshot sebelum request) + toast.
- **Rename/Hapus master saat percakapan terbuka:** setelah `mutated`, refetch list conversation & (bila detail terbuka) `fetchConversationDetail` agar chip mencerminkan nama baru / hilang.
- **Serialisasi labelId:** verifikasi query jadi `labelId=1&labelId=2` (bukan `labelId[]`) — lihat §6. Uji dengan 1 dan >1 label.
- **Idempotensi:** assign ulang label yang sudah ada / unassign yang tak terpasang → aman (backend idempotent); UI tetap konsisten.
- **Kontras warna:** untuk warna sangat terang (mis. kuning) pastikan `textColorOn` mengembalikan teks gelap (uji `#eab308`).

---

## 14. Rencana Implementasi & Checklist QA

**Urutan implementasi:**
1. `types.ts` (LabelDto/LabelRequest/AssignLabelRequest + `labels` di `ChatItem`) + `utils/labelColor.ts`.
2. `labelStore.ts` (fetchList + CRUD + assign/unassign).
3. `chatStore.ts`: `mapToChatItem` tambah `labels`; `ChatQueryParams.labelId`; serialisasi `labelId` **lokal** (§6) di `fetchAssigned/UnassignedChats`; `patchChatLabels`.
4. `LabelChips.vue` → pasang di `ChatList` (read baris) & `ChatDetail` header.
5. `LabelColorPicker.vue` + halaman `pages/chat/label.vue` + `LabelManager.vue` (CRUD master) + **sidebar** child "Label" (`sidebarStore.ts`).
6. `LabelAssignDropdown.vue` (+ link "+ Tambah Label" → `/chat/label`) + tombol "+ Label" di `ChatDetail` + wiring `patchChatLabels`/`selectedChat.labels`.
7. Filter label: `MultipleSelectCustom` di modal "Filter Chat" (`ChatList`) → `getFilters().labelId` di `pages/chat/index.vue`.
8. Poles: empty/loading/error, label ID (Bahasa), responsive, kontras warna.

**Checklist QA (manual — tidak ada test infra):**
- [ ] Sub-menu **Label** muncul di grup Chat (semua role) → membuka halaman `/chat/label`.
- [ ] Chip label tampil di baris list & header detail; warna teks kontras; overflow "+N" bekerja.
- [ ] Halaman `/chat/label`: buat (nama+warna), ubah, hapus (konfirmasi cascade) — daftar/picker/filter ikut update.
- [ ] Link "+ Tambah Label" di dropdown assign redirect ke `/chat/label`.
- [ ] Duplikat nama (case-insensitive) ditolak dengan pesan jelas; hex invalid dicegah di client.
- [ ] "+ Label" menampilkan seluruh label workspace; terpasang tercentang; centang→assign, uncentang→unassign; chip list ikut update (patchChatLabels).
- [ ] Assign/unassign idempotent (ulang tak menduplikasi / tak error).
- [ ] Filter label (multi-select) menyaring inbox (OR); kosongkan → list penuh; query jadi `labelId=1&labelId=2`.
- [ ] Ganti workspace mereset label & filter; label workspace lain tak tampak.
- [ ] Semua aksi memunculkan toast; tombol disable saat in-flight; rollback saat gagal.
- [ ] Rename/hapus master mencerminkan ke percakapan setelah refetch.

---

*TDD ini turunan langsung dari [PRD Frontend](../prd/conversation-label-frontend.md). Seluruh endpoint tersedia di backend (Fase 1–6, terverifikasi — lihat [API Reference §6.13](../api-reference.md)). Snippet = acuan; nama simbol final mengikuti review kode & lint dashboard.*
