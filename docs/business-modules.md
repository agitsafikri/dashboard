# Business Modules — Saktiform Dashboard

---

## 1. Auth

### Purpose
Handles user login, session persistence, and workspace selection. Provides the identity context (`token`, `user`, `activeWorkspace`) consumed by every other module.

### Main Pages
| Route | File |
|---|---|
| `/login` | [src/pages/login.vue](../src/pages/login.vue) |

### Components
- `InputCustom` — username and password fields
- `Modal` — "Forgot password" informational modal (no reset flow; directs user to contact admin)
- Eye / EyeOff icons — password visibility toggle

### Related APIs
| Action | Method | Endpoint |
|---|---|---|
| Login | POST | `/account/login` |

Login response shape: `{ nama, username, role, workspaces, token }`. After a successful login, `useAuthStore` stores all fields, selects `workspaces[0]` as the active workspace, and `useSidebarStore.setMenus(role)` populates the role-filtered navigation menu.

Logout is client-side only: clears Pinia state and removes `auth` and `sidebar` keys from `localStorage`. No server-side session invalidation call is made.

### Dependencies on Other Modules
- **Sidebar** — `useSidebarStore.setMenus(role)` is called immediately after login to populate navigation menus
- All modules — every module reads `useAuthStore` for `token`, `user.activeWorkspace.id`, and `user.role`

---

## 2. Dashboard (Beranda)

### Purpose
Displays workspace-level KPI summary and a time-series order chart for the active workspace. The period is user-selectable via a date-range picker.

### Main Pages
| Route | File |
|---|---|
| `/` | [src/pages/index.vue](../src/pages/index.vue) |

### Components
- `DateRangePicker` — selects the reporting period (defaults to current month)
- `BaseHighlightCard` — renders four metrics: Total Order, Total Bayar, Rasio Bayar, Unpaid Order
- `ChartComparison` — ApexCharts line chart comparing Total Order vs Total Bayar over time

### Related APIs
All called on `useWorkspaceStore`:

| Action | Method | Endpoint |
|---|---|---|
| Fetch KPI metrics | GET | `/workspace/{workspaceId}/dashboard-matrix` |
| Fetch chart data | GET | `/workspace/{workspaceId}/dashboard-order` |

Both endpoints accept `startDate` and `endDate` query parameters. A `watch` on the `dateRange` ref re-fetches both when the period changes.

### Dependencies on Other Modules
- **Auth** — reads `authStore.user.activeWorkspace.id` to scope requests to the correct workspace
- **Workspace Management** — uses `useWorkspaceStore` (defined in `pengaturan` module)

---

## 3. Chat (Inbox sub-menu — `/chat`)

> This section covers the **Inbox** sub-menu (`/chat`). The sidebar "Chat" entry is a parent group containing three sub-menus: **Inbox** (route: `chat`, path `/chat`), **Template Chat** (route: `template-chat`, path `/template-chat`), and **Campaign** (route: `campaign`, path `/campaign`).

### Purpose
Manages real-time WhatsApp conversations. Agents can view assigned and unassigned conversation queues, read message history, send text and file messages, use quick-chat templates, link orders to conversations, create new orders, edit existing orders, and take over unassigned chats.

### Main Pages
| Route | File | Description |
|---|---|---|
| `/chat` | [src/pages/chat/index.vue](../src/pages/chat/index.vue) | Split-panel: conversation list (30%) + message thread (70%) |
| `/chat/tambah-pesanan` | [src/pages/chat/tambah-pesanan/index.vue](../src/pages/chat/tambah-pesanan/index.vue) | Create a new order from a conversation |
| `/chat/edit-pesanan/:id` | [src/pages/chat/edit-pesanan/index.vue](../src/pages/chat/edit-pesanan/index.vue) | Edit an existing order linked to a conversation |
| `/chat/detail-pesanan/:id` | [src/pages/chat/[id].vue](../src/pages/chat/[id].vue) | Read-only order detail with history log |

### Components

#### Module components (`src/modules/chat/components/`)
| Component | Purpose |
|---|---|
| `ChatList` | Left panel: tabbed list of assigned/unassigned conversations with search, role filter, unread filter, and infinite scroll |
| `ChatDetail` | Right panel: message bubble thread, multi-attachment composer (up to 10 images or 1 document, preview strip, n/10 counter, sending lock), quick-chat template picker, order selector dropdown, Takeover button |
| `Dropdown` | Generic dropdown used in `ChatDetail` to render the linked-order selector |
| `form/AddOrder` | Pure presentational form used by both `tambah-pesanan` and `edit-pesanan` pages; emits all interactions upward |

#### Shared components used
`InputCustom`, `SelectCustom`, `Modal`, `ButtonCustom`, `Badge`, `TextAreaCustom`

### Real-Time Behaviour

> Ada **dua** koneksi STOMP per tab, dan itu disengaja. Yang satu milik Chat (dijelaskan di bawah), yang satu lagi milik notifikasi order di §4 Pesanan. Keduanya tidak boleh digabung apa adanya: `connectGlobal()` langsung `return` bila client-nya sudah aktif, jadi siapa pun yang menyalakannya lebih dulu membuat pihak lain gagal subscribe tanpa error.

- On mount of `/chat`, `useWebSocket().connectGlobal(workspaceId, cb)` opens a STOMP/SockJS connection and subscribes to:
  - `/topic/conversations/unassigned/{workspaceId}`
  - `/topic/conversations/assigned/{workspaceId}`
- When a chat is selected, `subscribeToChat(conversationId, cb)` subscribes to `/topic/chatroom/{conversationId}`
- On unmount of `/chat`, both subscriptions are cleaned up and the client is disconnected

`useWebSocket` keeps the *wanted* chatroom subscription in module state, separate from the STOMP subscription object, for two reasons:

1. `client.subscribe()` throws unless `client.connected` is true. `client.active` turns true the moment `activate()` is called, long before the socket opens — guarding on `active` means a chat opened right after page load silently gets no live messages.
2. stompjs reconnects on its own (`reconnectDelay: 5000`), and the new `onConnect` knows nothing about subscriptions made earlier. Without replaying it, the open conversation stops receiving messages permanently after a single network blip, while the list on the left keeps working (it rides the global topics).

So `subscribeToChat()` may be called before the connection is ready — it records the intent, returns a handle with `unsubscribe()`, and `onConnect` reinstates it on every connect, including reconnects.

WebSocket event types handled in `useChatStore.handleWebSocketEvent()`:
- `CONVERSATION_CREATED` — prepends a new chat item to the relevant list
- `CONVERSATION_UPDATED` — moves the updated chat to the top of the list, increments unread count. The list item object is **mutated in place, never replaced**: the page stores runtime fields on it (`isDetailLoaded`, `cachedOrders`, `handledBy`, `selectedOrder`, `history`) that `mapToChatItem()` does not produce, and `selectedChat` points at that same object. Each item keeps the raw payload it was built from (`_raw`) so updates merge raw-with-raw — merging a mapped item with a new payload re-processed text that already carried an `[IMAGE]` prefix.
- `CONVERSATION_REMOVED` — removes the chat from the list

WebSocket event types handled directly in the page's `subscribeToChat` callback:
- `NEW_MESSAGE` — appends the incoming message to `chat.history`. Scrolling is `ChatDetail`'s job: it watches `chat.history.length`, not the array. A `deep` watcher on an array mutated in place hands Vue the *same reference* as both new and old value, so a length comparison there can never be true.
- `CONVERSATION_DETAIL_UPDATED` / `CONVERSATION_UPDATED` — updates `handledBy`, `status`, `selectedOrder`, contact name/phone on the active chat object

### Tambah pesanan dari percakapan
Dropdown Produk di halaman `chat/tambah-pesanan` memuat opsinya dari `GET /produk/list-dropdown` halaman demi halaman (`limit=20`), dengan pencarian ke server (`is-find-external`, debounce 300 ms) dan tombol **"Muat lebih banyak"**.

Sebelumnya halaman ini menarik seluruh produk sekaligus lewat `produkStore.onIndex({ limit: 1000 })` dan dropdownnya tidak bisa diketik (`:is-combobox="false"`). Dua akibatnya: workspace dengan lebih dari 1000 produk kehilangan sisanya tanpa pemberitahuan, dan opsi produk disimpan di `produkStore.items` — state yang sama dengan daftar di menu Produk, sehingga membuka halaman ini menimpa daftar yang sedang digulir di sana. Opsinya kini dipegang halaman itu sendiri.

Hal yang sama berlaku di `chat/edit-pesanan` dan di modal **Ubah Pesanan** pada menu Pesanan. Modal itu dulu menarik seluruh produk lewat `onList()` lalu menyaringnya di browser; kini ia memakai `onDropdownPage()` dengan state opsinya sendiri, sehingga `availableProducts` tetap utuh — meski kini tidak ada lagi yang memakainya, karena modal ubah abandoned cart ikut berpindah ke `onDropdownPage()`.

Di modal abandoned cart, tiga select lokasi (Provinsi, Kota/Kabupaten, Kecamatan) juga diberi `is-combobox` supaya bisa diketik. Daftarnya dimuat penuh dari server, jadi penyaringannya cukup di browser — tanpa paginasi.

**Konfirmasi ganti produk.** Di ketiga layar ubah (ubah pesanan di menu Pesanan, `chat/edit-pesanan`, dan ubah abandoned cart), memilih produk yang berbeda memunculkan pop-up *"Apakah kamu yakin ingin merubah produk?"* sebelum perubahan diterapkan. Alasannya bukan basa-basi: mengganti produk ikut membuang variasi dan metode pembayaran yang sudah dipilih, dan pada pesanan yang sudah ada itu kerugian yang baru terlihat setelah terlambat. Pengisian pertama — ketika produk masih kosong — tidak menghapus apa pun, jadi tidak ditanya.

### Media in the chatroom

`ChatDetail` renders a message bubble per `msg.type`, which `mapMessageToUI` takes from `type` / `messageType`:

| Type | Rendering |
|---|---|
| `TEXT` | paragraph |
| `IMAGE` | thumbnail capped at 250×250, click opens the preview modal |
| `VIDEO` | inline `<video controls>` |
| `AUDIO` | inline `<audio controls>` |
| anything else | link showing the file name taken from the URL |

The thumbnail sets only `max-width` / `max-height`, never an explicit width. Forcing `width: 100%` while `max-height` clamps the height distorts tall images, and the `object-fit-cover` class that was meant to prevent it does not exist — the generated class is `object-cover` (see `bases/object.scss`).

Preview is the existing `Modal` at `size="extra-large"`, not a lightbox library. It walks the images of the open conversation (arrow keys and on-screen chevrons, Escape closes), and offers a download link. The key listener is bound only while the preview is open so the arrow keys stay usable in the composer.

`<img>`, `<video>` and `<audio>` report `@error`, which records the URL in `brokenMedia` and swaps the bubble for an explicit "Media tidak dapat dimuat" state with a direct link — an expired or deleted link used to render as a bare broken-image icon. The list resets when the conversation changes.

Bubbles assume `mediaLink` is a **single URL string**. Multi-image sends are stored as one `Chat` row per image (see the *Multiple images* note in [api-reference.md](./api-reference.md)), so history rows carry one URL each; an array would render as `url1,url2` in `src`.

### Attaching files

All three ways in — the paperclip picker, drag-and-drop onto the conversation panel, and pasting into the message box — go through one function, `addFiles()` in `ChatDetail`, so the type, size and quota rules cannot drift apart.

Accepted: images, video, audio, PDF and Office documents (`ACCEPT_FILE` in `utils/attachment.ts`). Video and audio were supported by `/send-message` and already mapped by `resolveMessageType()` all along — they were simply absent from the `accept` list, so they could never be picked.

Rules:

- images: up to `MAX_IMAGES` (10) per message, matching `chat.multi-image.max`
- video, audio, document: **exactly one, never mixed** with anything else, because `/send-message` accepts a single URL for those types
- per-file cap `MAX_FILE_BYTES` (10 MB)

`MAX_FILE_BYTES` is a **mirror of the server limit**, not a rule of its own: it exists to reject early instead of making the user wait for an upload that cannot succeed. It tracks `spring.servlet.multipart.max-file-size` (and `max-request-size`), so raising it here alone buys nothing — it only moves the failure from the browser to a 413 after the wait. If the server limit changes, change this with it. Should an upload still be rejected, `uploadChatFile()` turns a 413 into a readable message — a 413 body is usually HTML, so `errorHelper` alone would only ever say "Jaringan Bermasalah" — and `uploadChatFiles()` passes the first failure reason up, instead of only a count.

Type detection falls back to the file extension when `file.type` is empty or `application/octet-stream`, which happens for files dragged in from some applications and from network shares.

Paste is bound to the message input and only acts when `clipboardData` actually carries files — screenshots, images copied from a web page, files copied from a file explorer. It calls `preventDefault()` in that case, otherwise the file name pasted alongside ends up in the message box.

Drag-and-drop covers the whole conversation panel. `dragover` must call `preventDefault()` or `drop` never fires and the browser opens the file in the tab, losing the conversation and the unsent draft. A depth counter tracks `dragenter`/`dragleave` because both bubble from child elements, which otherwise makes the overlay flicker. Drops are ignored unless the drag actually carries files (`dataTransfer.types` includes `Files`) and the conversation can be replied to — assigned tab, not closed, not mid-send.

### Related APIs
All called through `useChatStore`, `useOrderStore`, or `useLocationStore`:

| Action | Method | Endpoint |
|---|---|---|
| Fetch unassigned conversations | GET | `/conversation/unassigned` |
| Fetch assigned conversations | GET | `/conversation/assigned` |
| Fetch message history | GET | `/conversation/message` |
| Fetch conversation detail | GET | `/conversation/detail` |
| Fetch conversation orders | GET | `/conversation/order` |
| Send message | POST | `/send-message` |
| Upload file attachment | POST | `/master/upload-file` |
| Takeover conversation | GET | `/conversation/takeover` |
| Select linked order | POST | `/conversation/select-order` |
| Fetch chat templates (quick chat) | GET | `/template` |
| Generate template message | POST | `/conversation/quick-chat` |
| Create order | POST | `/conversation/add-order` |
| Fetch order detail | GET | `/order/{id}` |
| Fetch order logs | GET | `/order/{id}/logs` |
| Update order | POST | `/order/update` |
| Fetch agents | GET | `/agent` |
| Fetch order statuses | GET | `/order/status` |
| Fetch provinces | GET | `/location/province` |
| Fetch cities by province | GET | `/location/city` |
| Fetch districts by city | GET | `/location/district` |

### Stores Used
| Store | Source |
|---|---|
| `useChatStore` | `src/modules/chat/store/chatStore.ts` |
| `useOrderStore` | `src/modules/chat/store/orderStore.ts` |
| `useLocationStore` (chat) | `src/modules/chat/store/locationStore.ts` |

`chatStore` holds the conversation lists and pagination state. `orderStore` handles order CRUD for the chat context. `locationStore` (chat) is a duplicate of the one in `gudang` — it provides province/city/district cascading dropdowns for the order address form.

### Dependencies on Other Modules
- **Auth** — reads `activeWorkspace.id` and `username` for scoping requests and determining `canTakeover`
- **Produk** — the create/edit order pages call `useProdukStore.onIndex`, `onGetProductAttribute`, and `onGetProductPayment` to populate the product, variant, and payment method selects
- **Chat Templates** (Pengaturan) — the quick-chat picker fetches templates from `/template`, which are managed under the Workspace Management module in Pengaturan

---

## 4. Pesanan (Orders)

### Purpose
Provides a full view of all orders and abandoned carts across the active workspace. Agents and admins can view, filter, edit, bulk-update status, and export orders.

**Akses per peran.** Menghapus pesanan dilakukan dengan mengubah statusnya menjadi `DELETE`. Status itu dibuang untuk `CUSTOMER_SERVICE` di setiap tempat yang bisa mengubah status pesanan: dropdown "Tindakan" (massal), dropdown "Ubah Status" (per baris), field Status di modal ubah pesanan, dan halaman `chat/edit-pesanan` yang dibuka dari daftar order di percakapan. Semuanya membaca getter `usePesananStore().actionStatus`, jadi daftarnya cukup disaring di satu tempat dan pilihannya selalu sama. Halaman `chat/edit-pesanan` sebelumnya memakai daftar hardcode (`PAID`/`UNPAID`/`CANCELLED`) yang tidak ikut daftar backend; kini ia memanggil `onGetStatus()` sendiri karena `availableStatus` tidak dipersist. Daftar filter tetap memakai `availableStatus` penuh, karena memfilter bersifat baca-saja. Hapus abandoned cart juga hanya untuk OWNER/ADMIN. Sama seperti Produk, ini penyembunyian di UI; backend tetap perlu menolak peran CS di endpoint terkait.

### Periode di filter chat
Filter chat memakai `DateRangePicker` mode panel yang sama dengan Pesanan, Beranda, dan daftar Produk, tetapi dengan `calendar-mode="date"` dan satu kolom bulan — modalnya hanya selebar 400px.

Mode `date` dipilih karena kolomnya memang menyimpan `YYYY-MM-DD` saja; jamnya baru dirakit `onConfirmSave` (` 00:00` dan ` 23:59`) ketika payload dibentuk. Mode `dateTime` akan menulis tanggal berjam ke kolom yang tidak bisa menampungnya, dan membuat sorotan pintasan aktif tidak pernah cocok.

### Filter produk
Filter **Produk** punya sectionnya sendiri di panel filter pesanan, tepat di atas Periode Pembayaran, dan memakai `ProdukFilterSelect` — bukan `MultipleSelectCustom` seperti filter multi lainnya. Satu workspace bisa punya ratusan produk, jadi daftarnya tidak dimuat sekaligus: opsi diminta `page=1&limit=20`, pencarian di dalam dropdown memakai debounce 300 ms dan memuat ulang dari halaman 1, dan halaman berikutnya diminta lewat tombol **"Muat lebih banyak"** sampai `last = true`. Opsinya dimuat saat panel filter **pertama kali dibuka**, bukan saat halaman dimuat.

Opsi tampil sebagai daftar checkbox dan **tidak hilang setelah dipilih** — tercentang di tempatnya, sehingga bisa dibatalkan tanpa mencari chipnya. Produk terpilih muncul sebagai chip di panel bawah, yang punya pencarian lokalnya sendiri dan tombol Clear All.

`idProduk` ikut lewat `buildOrderFilterParams()` seperti filter multi lainnya, sebagai satu string dipisah koma, jadi **export otomatis memakai filter yang sama** dengan yang tampil.

Tiga hal yang mudah salah dan sengaja dikerjakan begini:

- **Nama produk terpilih tidak di-cache.** Chip digambar dari `selected` dan tidak pernah dicari di daftar opsi, jadi label chip tetap utuh walaupun produknya tidak ada di hasil pencarian yang sedang tampil. Peta `id → nama` terpisah tidak diperlukan.
- **Respons lama yang datang belakangan diabaikan** lewat nomor urut permintaan, supaya hasil "ko" tidak menimpa hasil "kopi". `AbortController` tidak dipakai karena `getData()` tidak meneruskan opsi axios, sehingga menambahkannya berarti mengubah lapisan API yang dipakai seluruh aplikasi.
- **Batas 100 produk** ditegakkan backend; di sini baris yang belum tercentang dinonaktifkan begitu batasnya tercapai, dan pesannya tampil di panel terpilih — bukan membiarkan klik yang tidak berbuat apa-apa.

### Gulir tanpa henti
Daftar pesanan dan daftar produk memakai `isInfinite` pada `Table`, bukan nomor halaman. Satu batch berisi 25 baris (`request.show`); footer bernomor dan pemilih jumlah data tidak dirender, jadi `setShow`/`setPage` tidak lagi dipakai di kedua komponen.

Dua jalur pengambilan data yang sengaja dipisah:

- `getData()` — **baca ulang dari awal**. Memaksa `request.page = 1`, mengganti isi daftar, lalu `scrollListToTop()`. Dipakai oleh pencarian, sort, filter, ganti workspace/domain, dan **setiap mutasi** (hapus, duplikat, ubah status massal). Pada pesanan ia juga menutup modal dan melepas aksi terpilih — karena itu jalur muat-lanjutan tidak boleh memakainya.
- `loadMore()` — **menyambung**. Mengambil `page + 1` dan memanggil store dengan `append = true`; tidak pernah mengosongkan daftar dan tidak punya efek samping.

Daftar sengaja kembali ke awal setelah mutasi. Menyambung diam-diam di tengah daftar yang sudah digulir panjang membuat baris hasil perubahan muncul di tempat yang tidak sedang dilihat user, dan nomor halaman yang tersimpan tidak lagi cocok dengan isi server.

`onIndex(params, append)` di `produkStore` dan `pesananStore` menyambung lewat `appendUniqueById()`. Dedupe-nya wajib, bukan hiasan: data bergerak, sehingga antara permintaan halaman 1 dan 2 bisa ada pesanan baru yang menggeser isi halaman dan mengirim baris yang sama dua kali. Toast sukses pada kedua `onIndex` juga dibuang — satu daftar kini memanggilnya berkali-kali sambil user menggulir.

Yang bergulir di halaman dashboard adalah **dokumen**, bukan elemen tabel (`.dashboard-layout` tingginya mengikuti isi). Karena itu mekanismenya memakai `IntersectionObserver` pada sentinel, bukan event `@scroll` seperti `ChatList` yang memiliki kontainer gulirnya sendiri.

**Pilihan massal.** Dengan gulir tanpa henti, "pilih semua" berarti *semua baris yang sudah dimuat*, bukan semua baris di satu halaman. Baris yang menyusul dari gulir berikutnya masuk dalam keadaan tidak tercentang, dan centang di kepala kolom ikut lepas sendiri karena `isAllSelected` membaca ulang seluruh baris yang termuat — pilihan yang sudah ada tetap bertahan.

Jumlahnya ditampilkan sebagai chip `N Selected` di samping tombol Terapkan, karena pilihan kini bisa membentang jauh di luar layar dan payload `update-bulk` ikut membesar bersamanya.

Pilihan hidup di dalam `Table` dan hanya lepas lewat aksi yang melewatinya (cari, sort, ganti halaman). Membaca ulang daftar dari luar — setelah hapus, duplikat, atau ubah status massal — tidak melewatinya, sehingga centang lama akan tertinggal di baris yang sudah bukan baris yang sama. Karena itu `Table` membuka `resetSelection()` lewat `defineExpose`, dan `getData()` memanggilnya.

### Notifikasi order masuk

Backend mengirim `ORDER_CREATED` ke `/topic/orders/{workspaceId}` setiap kali ada order baru **dari halaman checkout**. Order yang dibuat agen lewat Chat, abandoned cart, edit order, dan konfirmasi order tidak mengirim event.

Dashboard hanya diberi tahu bahwa ada order baru. **Daftarnya tidak diperbarui sendiri** — baris, posisi gulir, dan centang untuk export tetap seperti apa adanya. User sendiri yang memutuskan kapan memuat ulang.

**Koneksi terpisah dari Chat.** `useOrderNotification()` (`src/modules/pesanan/utils/useOrderNotification.ts`) memegang client STOMP sendiri dan dipasang sekali di `dashboardLayout.vue`, bukan di halaman `/pesanan`: badge dan toast harus hidup di semua halaman. Memakai client Chat tidak bisa — `connectGlobal()` langsung `return` bila client-nya sudah aktif, dan keluar dari `/chat` memanggil `deactivate()` yang akan ikut mematikan langganan order. Menyatukan keduanya butuh registry langganan dan pembalikan kepemilikan koneksi ke layout; itu pekerjaan tersendiri.

**Titik reset hanya satu**, di `pesananStore.onIndex()` setelah respons sukses, supaya tidak ada jalur muat ulang yang terlewat. Dijaga `!append`: jalur gulir tanpa henti lewat fungsi yang sama, dan memuat halaman berikutnya bukan berarti user sudah melihat order barunya — order terbaru ada di puncak daftar, bukan di bawah. `GET /order/export` dan daftar abandoned cart memakai action lain, jadi keduanya tidak mereset penghitung.

Penghitungnya hidup di memori saja (`useOrderNotificationStore`), tidak di `localStorage` dan tidak di backend. Setelah reload peramban angkanya 0. Event yang terjadi saat koneksi putus tidak dikirim ulang, jadi angkanya bisa lebih kecil dari jumlah order sebenarnya — ini sudah disepakati.

De-duplikasi memakai `eventId`, dengan `data.orderId` sebagai cadangan; keduanya unik per order. Ingatannya dibatasi 500 entri supaya tab yang dibuka seharian tanpa pernah membuka daftar pesanan tidak tumbuh terus.

**Badge sidebar** bukan komponen `Badge`: komponen itu memetakan warna dari nama status dan tidak punya entri untuk notifikasi, sehingga jatuh ke abu-abu — warna yang salah untuk penanda ini. Dipakai `<span class="menu-count">` dengan gayanya sendiri di `sidebar.scss`. Span itu saudara dari `.label`, bukan anaknya: saat sidebar diciutkan `.label` disembunyikan, dan CSS menempelkan penghitungnya ke sudut ikon supaya tetap terlihat.

**Toast dan suara** sama-sama dibatasi satu per 10 detik (`TOAST_COOLDOWN_MS`). Order yang masuk selama cooldown dirangkum jadi satu toast "N order baru masuk" saat cooldown berakhir. Toast dilewati — bukan diantrekan — saat tab tidak terlihat atau saat ada alert error yang sedang tampil; badge dan banner tetap memegang angka yang lengkap.

Perbedaan penting antara keduanya: **suara tetap berbunyi walau tab sedang tidak terlihat**, karena justru saat user berada di tab lain itulah suara paling berguna. Yang dilewati hanya toast-nya. Jeda 10 detik tetap berlaku, jadi sepuluh order berturut-turut tidak berbunyi sepuluh kali — baik tab terlihat maupun tidak.

Suaranya **disintesis lewat Web Audio API** (`notificationSound.ts`), bukan memutar berkas audio: tidak ada aset suara di repo ini, dan menambah berkas biner membawa pertanyaan lisensi serta jalur pemuatan aset yang belum pernah dipakai. Kalau nanti ingin berkas audio sungguhan, yang perlu diganti hanya isi `playNotificationSound()`.

Ada lima preset di `SOUND_PRESETS`; yang dipakai ditentukan satu konstanta, `ACTIVE_PRESET` — sekarang `'trill'`. Yang membuat satu bunyi terdengar lebih keras bukan amplitudonya saja: gelombang kaya harmonik (square, sawtooth) jauh lebih nyaring daripada sine pada amplitudo yang sama, telinga paling peka di 2–4 kHz, dan nada berulang lebih sulit diabaikan daripada satu nada panjang. Jalur keluarnya melewati `DynamicsCompressorNode` sebagai limiter, supaya puncaknya tertahan dan amplitudo rata-ratanya bisa dinaikkan tanpa pecah — itu yang paling berpengaruh. Karena itu `peak` preset yang terdengar paling keras justru bukan yang angkanya paling besar.

Peramban menolak membunyikan audio sebelum halaman pernah diklik atau diketik, jadi `primeNotificationSound()` membangunkan `AudioContext` pada interaksi pertama — bukan saat order pertama masuk, yang sudah terlambat. Bunyi yang tetap ditolak tidak melempar error dan tidak memengaruhi penghitung.

Preferensi suara tersimpan di `localStorage` (`orderNotificationSound`) lewat `setSoundEnabled()`. Belum ada sakelarnya di UI; action itu tinggal dipasang ke sebuah `SwitchButton` kalau diperlukan.

Aturan "jangan menimpa alert error" tinggal di `alertStore.notify()`, bukan di pemanggil: begitu ada pemanggil kedua, aturan prioritas yang disalin akan mulai berbeda-beda.

### Susunan panel filter

Filter lokasi (provinsi, kota, kecamatan) dan status memakai `MultipleSelectCustom` dengan `chipsBelow`: chip pilihan duduk **di bawah** fieldnya, bukan di atas seperti bawaan komponen. Konsekuensinya chip tertutup selama daftar opsi terbuka — daftar itu melayang menutupi apa pun di bawah input — dan itu diterima demi urutan baca yang wajar: field dulu, lalu apa yang sudah dipilih.

Komponennya menukar urutan lewat `order` CSS, bukan dengan menggandakan markup; akar komponennya memang flex kolom. Lima layar lain yang memakai `MultipleSelectCustom` tidak diberi prop itu, jadi tetap menaruh chip di atas input.

**Jenis Pembayaran adalah pilihan tunggal**, bukan ganda: backend hanya menerima satu nilai `JenisPembayaran` per permintaan. Seperti Status Ekspor, daftarnya diawali pilihan `Semua` yang bernilai string kosong; `toFilterValue()` mengubahnya jadi `null` dan `removeEmptyParams()` membuangnya dari query, sehingga filternya benar-benar tidak terkirim. Nilainya memakai enum backend (`BANK_TRANSFER`), bukan label tampilannya.

### Pintasan periode
Kedua blok tanggal di modal Filter Pesanan — Periode Pembayaran dan Periode Pesanan — kini satu `DateRangePicker` mode panel, menggantikan susunan lama yang terdiri dari dropdown pintasan plus dua `DatePicker` terpisah.

Ada dua "Terapkan" bertingkat di sini, dan itu disengaja: yang di dalam panel hanya menutup panel sambil menyetorkan tanggal ke `request`, sedangkan yang di kaki modal yang benar-benar menjalankan filternya. Perilakunya sama dengan sebelumnya — pintasan hanya **mengisi** kedua kolom tanggal.

Rentangnya selalu dibulatkan ke awal dan akhir hari (00:00:00 – 23:59:59) karena kedua kolom bertipe `dateTime`: tanpa itu "Hari Ini" akan memotong pesanan yang masuk setelah pintasan dipilih. "N Hari Terakhir" menghitung hari ini sebagai salah satu dari N hari, jadi 7 Hari Terakhir berarti 7 hari — bukan 8.

Bawaan kedua blok berbeda dan disengaja:

- **Periode Pesanan** terisi `Bulan Ini` saat halaman dibuka (`resolveDateRangeShortcut('this-month')`), lewat pintasan yang sama supaya rentang bawaan dan pilihan di panel tidak pernah berbeda artinya.
- **Periode Pembayaran** dibiarkan kosong.

Kedua panel punya pilihan `Semua Periode` (prop `with-empty`) untuk mengosongkan rentangnya kembali. Nilai kosong dibuang `removeEmptyParams()` sebelum permintaan dikirim, jadi tanggalnya benar-benar tidak ikut memfilter.

Label periode di atas tabel dirangkai `orderPeriodLabel`, bukan dua `formatDateTime()` yang diapit tanda hubung: tanggal boleh kosong sekarang, dan `moment('')` menghasilkan `Invalid date`, bukan string kosong. Kosong seluruhnya tampil sebagai "Semua Periode", dan satu sisi saja sebagai "Mulai …"/"Sampai …" supaya tidak ada tanda hubung menggantung.

Pilihan kosong itu bernilai `none`, bukan string kosong. String kosong sudah berarti "tidak ada pintasan yang cocok" — rentang yang disusun manual lewat kalender — dan kalau keduanya disamakan, rentang kustom akan menyorot `Semua Periode` seolah filternya tidak aktif.

Pintasan yang sedang aktif **tidak disimpan** sebagai state tersendiri; `matchDateRangeShortcut()` menghitungnya ulang dari sepasang tanggal. Akibatnya begitu user menggeser salah satu tanggal lewat kalender, sorotannya hilang sendiri dan tidak pernah ada pilihan yang menyorot rentang yang sudah tidak berlaku.

### Di mana panel periode dipakai

| Layar | `calendar-mode` | `columns` | `with-empty` |
|---|---|---|---|
| Beranda | `dateTime` | 2 (1 di mobile) | tidak — `required`, lihat di bawah |
| Filter Pesanan (dua blok) | `dateTime` | 2 (1 di mobile) | ya |
| Filter Chat | `date` | 1 | ya |
| Daftar Produk | `dateTime` | 2 (1 di mobile) | ya |

Beranda sengaja tanpa `with-empty` dan memakai `required`: seluruh angkanya dihitung dari rentang ini, dan watcher-nya membaca `dateRange.value.start` tanpa penjaga — rentang kosong akan melemparkan error, bukan menampilkan "semua waktu". `required` sekaligus menyembunyikan tombol pengosong di dalam field.

Tombol Terapkan juga mati selama draft belum lengkap pada panel tanpa `with-empty`, supaya rentang setengah jadi tidak pernah terkirim sebagai `null`.

### Main Pages
| Route | File | Description |
|---|---|---|
| `/pesanan` | [src/pages/pesanan/index.vue](../src/pages/pesanan/index.vue) | Paginated order list with status filter and export |
| `/pesanan/abandoned-cart` | [src/pages/pesanan/abandoned-cart.vue](../src/pages/pesanan/abandoned-cart.vue) | List of abandoned (incomplete) carts with edit/delete |

### Components

#### Module components (`src/modules/pesanan/components/`)
| Component | Purpose |
|---|---|
| `listPesanan` | Order data table with search, multi-select filters (produk, provinsi, kota, kecamatan, status), single-select filters (jenis pembayaran, status ekspor), date range filter, export, bulk status update, and infinite scroll |
| `ModalDetailPesanan` | Modal showing full order details inline |
| `ModalEditPesanan` | Modal form for editing an existing order |
| `ListAbandonedCart` | Paginated table of abandoned carts |
| `ModalEditAbandonedCart` | Modal form for editing an abandoned cart entry |

#### Shared components used
`TableCustom`, `PaginationCustom`, `Modal`, `SelectCustom`, `MultipleSelectCustom`, `DatePicker`, `DateRangePicker`, `ButtonCustom`, `Badge`, `ChipCustom`

### Related APIs
All called through `usePesananStore`:

| Action | Method | Endpoint |
|---|---|---|
| Fetch orders (paginated) | GET | `/order` |
| Fetch order detail | GET | `/order/{id}` |
| Fetch order logs | GET | `/order/{id}/logs` |
| Update single order | POST | `/order/update` |
| Bulk update order status | POST | `/order/update-bulk` |
| Fetch available statuses | GET | `/order/status` |
| Fetch abandoned carts | GET | `/order/abandoned` |
| Fetch abandoned cart detail | GET | `/order/abandoned/{id}` |
| Delete abandoned cart(s) | POST | `/order/abandoned/delete` |
| Export orders | GET | `/order/export` (returns blob) |

### Dependencies on Other Modules
- **Auth** — reads `activeWorkspace.id` to scope all order queries

---

## 5. Produk (Products)

### Purpose
Manages the product catalogue for the active workspace. Products have multiple variants (attributes) each with their own price and weight, multiple accepted payment methods, feature bullet points, images, testimonials, checkout configuration, and optional tracking integrations (Facebook Pixel, Google GTM).

### Main Pages
| Route | File | Description |
|---|---|---|
| `/produk` | [src/pages/produk/index.vue](../src/pages/produk/index.vue) | Product list with search and delete |
| `/produk/tambah-produk` | [src/pages/produk/tambah-produk.vue](../src/pages/produk/tambah-produk.vue) | Create a new product |
| `/produk/:id` | [src/pages/produk/[id].vue](../src/pages/produk/[id].vue) | Edit an existing product |

### Components

#### Module components (`src/modules/produk/components/`)
| Component | Purpose |
|---|---|
| `ListProduk` | Product table with search, infinite scroll, multi-select delete, and copy — mekanismenya sama dengan daftar pesanan, lihat **Gulir tanpa henti** di §4. Punya filter **Tanggal Pesanan**, lihat di bawah |
| `FormProduk` | Multi-section product form: basic info, images (multi-upload), feature points, product variants (atributProduk array), payment methods, warehouse, checkout form config, extra fields, CTA text, testimonials, pixel/GTM IDs, embedded scripts |

#### Shared components used
`TableCustom`, `PaginationCustom`, `InputCustom`, `SelectCustom`, `MultipleFileUpload`, `TextAreaCustom`, `ButtonCustom`, `SwitchButton`, `Modal`

### Filter Tanggal Pesanan

Satu `DateRangePicker` di atas tabel produk, bermode `dateTime` dengan
`withShortcuts` — panel berisi daftar pintasan periode di kiri, dua bulan
kalender di kanan (satu bulan di layar sempit), pemilih jam untuk tanggal
awal dan akhir, serta tombol Batal/Terapkan di bawah. Pilihan baru
dikirim setelah Terapkan ditekan.

Jam bawaannya `00:00:00` dan `23:59:59`, tetapi boleh diubah — berguna
untuk melihat performa pada jam tertentu, misalnya saat siaran langsung.
Keterangan periode baru menuliskan jam kalau bukan satu hari penuh, supaya
tidak selalu memanjang hanya demi "00:00:00 - 23:59:59".

Berbeda dengan
filter lain di aplikasi ini, filter tersebut **tidak menyaring daftarnya**:
yang berubah hanya kolom statistik — Order, Sudah Dibayar, Rasio Bayar, dan
Jumlah Terjual. Produk tanpa order pada periode terpilih tetap tampil
dengan `0`, tidak hilang dari tabel.

Karena itu ada keterangan tetap di sebelah pickernya: *"Statistik sepanjang
waktu"* saat kosong, atau *"Statistik order masuk 1 November 2026 - 30
November 2026"* saat aktif. Tanpa keterangan itu deretan angka `0` mudah
disangka data yang hilang.

Patokannya **tanggal order masuk**, bukan tanggal bayar. Order yang masuk
di dalam periode lalu dibayar setelahnya tetap dihitung sebagai dibayar —
aturan ini dijelaskan lewat tooltip pada header kolom Sudah Dibayar dan
Rasio Bayar (`columnInterface.hint`).

**Default kosong**, sengaja berbeda dengan Dashboard yang default ke bulan
berjalan: halaman Produk harus terlihat persis seperti sebelum filter ini
ada, dan request pertamanya tidak membawa kedua param tanggal.

Periodenya hidup di `request` milik komponen, bukan di `useProdukStore`.
Dua akibatnya, keduanya disengaja: periode bertahan saat user mengetik
pencarian atau menggulir, tetapi hilang saat halaman ditinggalkan. Ganti
workspace memindahkan rute ke Beranda, sehingga periode ikut kosong tanpa
watcher tambahan.

Jamnya datang lengkap dari pickernya, tidak dirakit ulang di komponen
daftar — merakit ulang justru akan menimpa jam yang dipilih user. Akhir
periode yang bawaannya `23:59:59` itu penting: tanpa itu order yang masuk
pada hari terakhir periode tidak ikut terhitung.

### Akses per peran

| Aksi | OWNER | ADMIN | CUSTOMER_SERVICE |
|---|---|---|---|
| Lihat daftar & detail produk | ya | ya | ya (baca-saja) |
| Tambah produk | ya | ya | — |
| Ubah produk | ya | ya | — |
| Duplikat produk | ya | ya | — |
| Hapus produk | ya | ya | — |

CS mendapat ikon **mata** di kolom Aksi, bukan ikon ubah. Ikon itu membuka rute `ubah-produk` yang sama, tetapi `FormProduk` membungkus isi kedua halaman wizard dengan `<fieldset disabled>` sehingga seluruh input, select, textarea, dan tombol di dalamnya mati sekaligus — termasuk field yang ditambahkan kemudian. Tombol Simpan, tombol tambah baris, dan ikon hapus baris disembunyikan; navigasi Selanjutnya/Kembali sengaja berada di luar fieldset agar CS tetap bisa membuka halaman kedua. Breadcrumb diganti menjadi "Detail Produk".

Rute `tambah-produk` membuang `CUSTOMER_SERVICE` dari `rolePermission`, jadi CS yang mengetik URL-nya diarahkan ke *not-found*. **Semua ini hanya penyembunyian di UI** — pembatasan sebenarnya harus ditambahkan di backend (lihat catatan di [api-reference.md §6.5](./api-reference.md)).

### Product Data Model (from `initProduk`)
A product record contains:
- `namaProduk`, `urlCheckout`, `narasiTombol` — basic info and CTA text
- `gambarProduk` / `fileGambarProduk` — image URLs + upload file objects
- `poinFitur` — array of feature bullet strings
- `atributProduk` — array of `{ deskripsi, harga, berat }` variant objects
- `pembayaran` — accepted payment methods
- `idGudang` — linked warehouse
- `formConfig` — custom checkout form fields
- `ekstra` — extra configuration fields
- `testimoni` — array of `{ nama, pesan, urlGambar, file }` testimonial objects
- `facebookPixelId`, `googleGtmId`, `embededCheckoutScript`, `embededPurchaseScript` — tracking/embedding integrations

### Related APIs
All called through `useProdukStore`:

| Action | Method | Endpoint |
|---|---|---|
| Fetch product list | GET | `/produk` |
| Fetch product for dropdowns | GET | `/produk/list-dropdown` |
| Fetch product detail | GET | `/produk/{id}` |
| Create product | POST | `/produk` |
| Delete products | POST | `/produk/delete` |
| Copy product | GET | `/produk/copy` |
| Upload product image | POST | `/master/saktiform-media` |
| Fetch product variants | GET | `/produk/{id}/attribut` |
| Fetch product payment methods | GET | `/produk/{id}/pembayaran` |

### Dependencies on Other Modules
- **Auth** — reads `activeWorkspace.id` when fetching the product list
- **Chat** — the Create/Edit Order pages in the Chat module call `useProdukStore.onIndex`, `onGetProductAttribute`, and `onGetProductPayment` to populate order form dropdowns

---

## 6. Pengaturan (Settings)

The Settings section is only accessible to the `OWNER` role. It is divided into five sub-sections, each navigated to from the `ListPengaturan` index component.

---

### 6.1 User Management

#### Purpose
Create, view, and delete user accounts. Supports assigning roles (`OWNER`, `ADMIN`, `CUSTOMER_SERVICE`) and resetting passwords.

#### Main Pages
| Route | File |
|---|---|
| `/pengaturan/user` | [src/pages/pengaturan/user/index.vue](../src/pages/pengaturan/user/index.vue) |

#### Components
- `ListUserManagement` — paginated user table with create form, delete, and bulk delete

#### Related APIs
All called through `useUserStore`:

| Action | Method | Endpoint |
|---|---|---|
| Fetch users | GET | `/account` |
| Fetch user detail | GET | `/account/{id}` |
| Create user | POST | `/account` |
| Delete user | POST | `/account/delete` |
| Bulk delete users | POST | `/account/delete-bulk` |
| Reset user password | POST | `/account/reset-password` |
| Fetch available roles | GET | `/account/role` |
| Fetch users for dropdowns | GET | `/account/list` |

#### Dependencies on Other Modules
- **Auth** — none beyond the route guard (OWNER-only)

---

### 6.2 Workspace Management

#### Purpose
Create and configure workspaces. Each workspace has sub-configuration for: assigned users, warehouses (gudang), a checkout domain, and chat message templates.

#### Main Pages
| Route | File | Description |
|---|---|---|
| `/pengaturan/workspace` | [src/pages/pengaturan/workspace/index.vue](../src/pages/pengaturan/workspace/index.vue) | Workspace list |
| `/pengaturan/workspace/:id` | [src/pages/pengaturan/workspace/[id].vue](../src/pages/pengaturan/workspace/[id].vue) | Workspace detail with all 4 sub-tabs |

#### Components
| Component | Location | Purpose |
|---|---|---|
| `ListWorkspaceManagement` | `workspace-management/components/` | Paginated workspace list with create/edit |
| `DetailWorkspace` | `workspace-management/components/` | Workspace detail container with 4 sub-sections |
| `ListWorkspaceUser` | `workspace-management/user/components/` | Lists users assigned to the workspace |
| `ModalAddWorkspaceUser` | `workspace-management/user/components/` | Modal to add an existing account to the workspace |
| `ListWorkspaceGudang` | `workspace-management/gudang/components/` | Lists warehouses with create/edit/delete |
| `ModalFormGudang` | `workspace-management/gudang/components/` | Create/edit warehouse form with province/city/district cascade |
| `ListWorkspaceDomain` | `workspace-management/domain/components/` | Lists checkout domains with upsert/delete |
| `ModalFormDomain` | `workspace-management/domain/components/` | Create/edit domain form |
| `ListWorkspaceTemplateChat` | `workspace-management/template-chat/components/` | Lists chat templates with create/edit/delete, plus a "Gambar" column showing how many images each template carries |
| `ModalFormTemplateChat` | `workspace-management/template-chat/components/` | Create/edit template with variable picker, up to 10 optional images, and a `workspaceId` prop (falls back to `route.params.id`). A `MultipleFileUpload` input accepts `.jpg .jpeg .png .webp` up to 5 MB each; images are uploaded **on save** (sequentially) to `POST /master/saktiform-media` and submitted as the ordered `mediaLinks` array (plus `mediaLink` = first image, for backward compatibility). A failed upload cancels the save entirely. |

#### Related APIs
Called through `useWorkspaceStore`, `useGudangStore`, `useDomainStore`, `useTemplateChatStore`, `useLocationStore` (gudang), and `useUserStore`:

**Workspace**
| Action | Method | Endpoint |
|---|---|---|
| Fetch workspaces | GET | `/workspace` |
| Fetch workspace for dropdowns | GET | `/workspace/list` |
| Fetch workspace detail | GET | `/workspace/{id}` |
| Create workspace | POST | `/workspace` |
| Update workspace | POST | `/workspace/update` |
| Fetch workspace users | GET | `/workspace/{id}/account` |
| Add user to workspace | POST | `/workspace/{id}/account` |
| Remove user from workspace | GET | `/workspace/{id}/account/remove` |
| Get workspace domain | GET | `/workspace/{id}/domain` |
| Set workspace domain | POST | `/workspace/domain` |

**Warehouse (Gudang)**
| Action | Method | Endpoint |
|---|---|---|
| Fetch warehouses | GET | `/gudang` |
| Fetch warehouse detail | GET | `/gudang/{id}` |
| Create warehouse | POST | `/gudang` |
| Delete warehouse | GET | `/gudang/delete` |

**Domain**
| Action | Method | Endpoint |
|---|---|---|
| Fetch domains | GET | `/domain/list` |
| Upsert domain | POST | `/domain/upsert` |
| Delete domain | POST | `/domain/delete` |
| Fetch domains for dropdowns | GET | `/domain/dropdown` |

**Chat Templates**
| Action | Method | Endpoint |
|---|---|---|
| Fetch templates | GET | `/template` |
| Fetch template detail | GET | `/template/{id}` |
| Create/update template | POST | `/template` |
| Delete template | GET | `/template/delete` |
| Fetch template variables | GET | `/template/variable` |

**Location (used by warehouse form)**
| Action | Method | Endpoint |
|---|---|---|
| Fetch provinces | GET | `/location/province` |
| Fetch cities | GET | `/location/city` |
| Fetch districts | GET | `/location/district` |

#### Dependencies on Other Modules
- **User Management** — `useUserStore.getAvailableUsers()` is called to populate the user picker when adding accounts to a workspace
- **Chat** — chat templates created here are consumed by the quick-chat template picker in `ChatDetail`

---

### 6.3 WhatsApp Business

#### Purpose
Register and manage WhatsApp Business API (WABA) accounts. Allows connecting a WABA ID to the platform.

#### Main Pages
| Route | File |
|---|---|
| `/pengaturan/whatsapp-business` | [src/pages/pengaturan/whatsapp-business/index.vue](../src/pages/pengaturan/whatsapp-business/index.vue) |

#### Components
- `ListWhatsappBusiness` — lists registered WhatsApp Business numbers with add/delete and a connect action

#### Related APIs
All called through `useWhatsappStore`:

| Action | Method | Endpoint |
|---|---|---|
| Fetch WhatsApp accounts | GET | `/whatsapp` |
| Fetch account detail | GET | `/whatsapp/{id}` |
| Register new account | POST | `/whatsapp` |
| Delete account | POST | `/whatsapp/delete` |
| Connect WABA to platform | POST | `/whatsapp/connect` |
| Fetch available numbers (dropdown) | GET | `/whatsapp/available` |

#### Dependencies on Other Modules
- None directly from the UI. WhatsApp accounts are linked to workspaces by the backend when `wabaId` is supplied during workspace creation.

---

### 6.4 Model AI

#### Purpose
Store and retrieve the API key used by the platform's AI features (quick-chat generation).

#### Main Pages
| Route | File |
|---|---|
| `/pengaturan/model-ai` | [src/pages/pengaturan/model-ai/index.vue](../src/pages/pengaturan/model-ai/index.vue) |

#### Components
The page is self-contained: `InputCustom` with a password/text toggle and a save button. No separate module component.

#### Related APIs
Called through `useMasterStore`:

| Action | Method | Endpoint |
|---|---|---|
| Fetch current AI key | GET | `/master/ai-key` |
| Save AI key | POST | `/master/ai-key` |

`useMasterStore` also contains actions for Facebook Pixel and Google GTM (`/master/facebook-pixel`, `/master/google-gtm`), but these are not wired to any page in the current implementation — the actions exist in the store but no page calls them.

#### Dependencies on Other Modules
- **Chat** — the AI key stored here is used server-side to power the `generateQuickChatMessage` call in `chatStore`, but there is no direct frontend dependency beyond sharing the same API base URL.

---

### 6.5 Disable Provinsi

#### Purpose
Block specific provinces so they are excluded from the active workspace's checkout flow. Owners can view currently blocked provinces, add new ones via bulk multi-select, and unblock them one at a time.

#### Main Pages
| Route | File |
|---|---|
| `/pengaturan/disable-provinsi` | `src/pages/pengaturan/disable-provinsi/index.vue` |

#### Components
- `ListProvinceException` — table of blocked provinces with bulk-add modal (MultipleSelectCustom) and per-row unblock confirm modal

#### Related APIs
All called through `useProvinceExceptionStore`:

| Action | Method | Endpoint |
|---|---|---|
| Fetch blocked provinces | GET | `/master/province/blocked` |
| Fetch available provinces | GET | `/location/province` (reused) |
| Block provinces (bulk) | POST | `/master/province/block` |
| Unblock a province | POST | `/master/province/unblock` |

#### Dependencies on Other Modules
- **Auth** — none beyond the route guard (OWNER-only)
- **Location** — reuses `/location/province` to populate the available provinces multi-select

---

## 7. Campaign

### Purpose
Placeholder module for campaign management. The sidebar sub-menu entry "Campaign" (under the Chat group) routes here. Feature content is pending implementation.

### Main Pages
| Route | File |
|---|---|
| `/campaign` | `src/pages/campaign/index.vue` |

### Components
None yet — page renders a placeholder.

### Related APIs
None yet.

### Dependencies on Other Modules
- **Auth** — reads `activeWorkspace.id` (will be used when implemented)
