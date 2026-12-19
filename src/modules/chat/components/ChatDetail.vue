<script setup lang="ts">
import { ref, watch, nextTick, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '~/modules/auth/stores/authStore';
import { useChatStore } from '~/modules/chat/store/chatStore';
import { useAlertStore } from '~/stores/alertStore';
import type {
  ChatAttachment,
  SendDoneCallback,
  TemplateAttachment,
} from '~/modules/chat/types';
import {
  ACCEPT_FILE,
  MAX_FILE_BYTES,
  MAX_IMAGES,
  formatFileSize,
  formatMaxFileSize,
  isAcceptedFile,
  isImageFile,
} from '~/modules/chat/utils/attachment';

// Components
import Dropdown from '~/modules/chat/components/Dropdown.vue';
import InputCustom from '~/components/common/InputCustom.vue';
import Modal from '~/components/common/Modal.vue';
import ButtonCustom from '~/components/common/ButtonCustom.vue';

// Icons
import textBoxOutline from 'icons/TextBoxOutline.vue';
import paperclip from 'icons/Paperclip.vue';
import chatPlusOutline from 'icons/ChatPlusOutline.vue';
import sendVariantOutline from 'icons/SendVariantOutline.vue';
import cartPlus from 'icons/CartPlus.vue';
import chatProcessingOutline from 'icons/ChatProcessingOutline.vue';
import informationOutline from 'icons/InformationOutline.vue';
import chevronLeft from 'icons/ChevronLeft.vue';
import chevronRight from 'icons/ChevronRight.vue';
import alertCircleOutline from 'icons/AlertCircleOutline.vue';
import download from 'icons/Download.vue';
import tagOutline from 'icons/TagOutline.vue';
import imageOutline from 'icons/ImageOutline.vue';

const props = withDefaults(
  defineProps<{
    chat: any;
    statusOptions: any[];
    activeTab: 'assigned' | 'unassigned';
    isLoading?: boolean;
  }>(),
  {
    isLoading: false,
  }
);

const emit = defineEmits<{
  (e: 'takeover'): void;
  (e: 'update:activeTab', tab: 'assigned' | 'unassigned'): void;
  (e: 'back'): void;
  (
    e: 'send-message',
    text: string,
    attachments: ChatAttachment[],
    done: SendDoneCallback
  ): void;
  (e: 'load-more'): void;
  (e: 'search', keyword: string): void;
  (e: 'update-chat', data: any): void;
}>();

const router = useRouter();
const chatStore = useChatStore();
const authStore = useAuthStore();
const alertStore = useAlertStore();

// STATE
const messageText = ref('');
const showAssignLabel = ref(false);
const chatContainer = ref<HTMLElement | null>(null);
const previousScrollHeight = ref(0);
const showFilterModal = ref(false);
const searchQuery = ref('');
const templateList = ref<any[]>([]);
const templateSearchQuery = ref('');
// keyword terakhir yang berhasil di-fetch, mencegah request duplikat
const lastTemplateSearch = ref<string | null>(null);
const isLoadingTemplates = ref(false);
const isGeneratingTemplate = ref(false);
const historyPagination = ref({
  page: 1,
  limit: 10,
  totalPages: 1,
  isLoading: false,
});
// STATE SLASH COMMAND (quick chat via '/')
const showSlashCommand = ref(false);
const slashTemplates = ref<any[]>([]);
const slashKeyword = ref('');
const slashActiveIndex = ref(0);
const isLoadingSlash = ref(false);
const slashListRef = ref<HTMLElement | null>(null);
const slashPagination = ref({
  page: 1,
  limit: 10,
  totalPages: 1,
  isLoading: false,
});
// nilai terakhir yang diisi program (bukan diketik user), penanda untuk watcher
const programmaticText = ref<string | null>(null);
let slashSearchTimeout: any = null;
let templateSearchTimeout: any = null;
// STATE UPLOAD FILE (multi lampiran, maks MAX_IMAGES gambar atau 1 dokumen)
const attachments = ref<ChatAttachment[]>([]);
const isSending = ref(false);
const fileInputRef = ref<HTMLInputElement | null>(null);
let searchTimeout: any = null;

const imageCount = computed(
  () => attachments.value.filter((a) => a.isImage).length
);

// PRATINJAU MEDIA

// Tautan media yang gagal dimuat (kedaluwarsa, terhapus, salah bucket).
// Tanpa catatan ini bubble-nya hanya menampilkan ikon gambar rusak tanpa
// keterangan apa pun.
const brokenMedia = ref<string[]>([]);

const isMediaBroken = (link: string) => brokenMedia.value.includes(link);

const markMediaBroken = (link: string) => {
  if (link && !brokenMedia.value.includes(link)) brokenMedia.value.push(link);
};

// Nama berkas diambil dari URL-nya; sebelumnya semua dokumen tampil
// sebagai "Buka Dokumen" tanpa petunjuk isinya.
const mediaFileName = (link: string) => {
  try {
    const path = new URL(link, window.location.origin).pathname;
    return decodeURIComponent(path.split('/').pop() || '') || 'Dokumen';
  } catch (e) {
    return 'Dokumen';
  }
};

// Semua gambar di percakapan ini, urut sesuai riwayat — dipakai untuk
// navigasi kiri/kanan di dalam pratinjau.
const imageMessages = computed(() =>
  ((props.chat?.history ?? []) as any[]).filter(
    (m) => m.type === 'IMAGE' && m.mediaLink && !isMediaBroken(m.mediaLink)
  )
);

const previewIndex = ref(-1);

const previewImage = computed<any>(
  () => imageMessages.value[previewIndex.value] ?? null
);

const isPreviewOpen = computed(
  () => previewIndex.value >= 0 && !!previewImage.value
);

const openPreview = (msg: any) => {
  previewIndex.value = imageMessages.value.findIndex((m) => m === msg);
};

const closePreview = () => {
  previewIndex.value = -1;
};

const showPrevImage = () => {
  if (previewIndex.value > 0) previewIndex.value -= 1;
};

const showNextImage = () => {
  if (previewIndex.value < imageMessages.value.length - 1) {
    previewIndex.value += 1;
  }
};

const handlePreviewKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closePreview();
  else if (event.key === 'ArrowLeft') showPrevImage();
  else if (event.key === 'ArrowRight') showNextImage();
};

// Listener hanya hidup selama pratinjau terbuka, supaya panah kiri/kanan
// tidak mengganggu pengetikan di composer.
watch(isPreviewOpen, (open) => {
  if (open) window.addEventListener('keydown', handlePreviewKey);
  else window.removeEventListener('keydown', handlePreviewKey);
});
// Video, audio, dan dokumen dikirim satu per satu (backend hanya menerima
// satu URL untuk ketiganya), jadi lampiran non-gambar bersifat eksklusif:
// tidak bisa lebih dari satu dan tidak bisa dicampur apa pun.
const hasExclusiveFile = computed(() =>
  attachments.value.some((a) => !a.isImage)
);

const triggerFileInput = () => {
  if (isSending.value) return;
  fileInputRef.value?.click();
};

/**
 * Satu pintu masuk lampiran, dipakai bersama oleh pemilih berkas dan
 * drag-and-drop, supaya aturan jenis, ukuran, dan kuotanya tidak tercecer
 * di dua tempat yang bisa berbeda.
 */
const addFiles = (picked: File[]) => {
  let quotaHit = false;

  for (const file of picked) {
    if (!isAcceptedFile(file)) {
      alertStore.setAlert(`Tipe file ${file.name} tidak didukung`, 'danger');
      continue;
    }

    if (file.size > MAX_FILE_BYTES) {
      alertStore.setAlert(
        `${file.name} melebihi ${formatMaxFileSize()}`,
        'danger'
      );
      continue;
    }

    const isImage = isImageFile(file);

    if ((!isImage || hasExclusiveFile.value) && attachments.value.length > 0) {
      alertStore.setAlert(
        'Video, audio, dan dokumen harus dikirim satu per satu',
        'danger'
      );
      continue;
    }

    if (isImage && imageCount.value >= MAX_IMAGES) {
      quotaHit = true;
      continue;
    }

    attachments.value.push({
      id: newAttachmentId(),
      source: 'local',
      file,
      isImage,
      previewUrl: isImage ? URL.createObjectURL(file) : null,
    });
  }

  if (quotaHit) {
    alertStore.setAlert(
      `Maksimal ${MAX_IMAGES} gambar per pengiriman`,
      'danger'
    );
  }
};

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const picked = Array.from(target.files ?? []);
  // reset agar file yang sama bisa dipilih ulang
  target.value = '';

  addFiles(picked);
};

// DRAG & DROP

const isDraggingFile = ref(false);
// Dihitung manual karena dragleave ikut menyala setiap kali kursor melewati
// elemen anak; tanpa penghitung ini overlay-nya berkedip.
let dragDepth = 0;

// Komposer hanya ada di tab assigned dan percakapan yang belum ditutup.
// Di luar itu berkas yang dijatuhkan tidak akan bisa dikirim, jadi lebih
// baik tidak diterima sejak awal.
// Everpro: sesi 24 jam berakhir → composer dikunci, hanya template.
const showSendTemplate = ref(false);
const windowLocked = computed(
  () =>
    props.chat?.provider === 'EVERPRO' &&
    props.chat?.windowOpen === false &&
    props.chat?.status !== 'closed'
);

const canAttach = computed(
  () =>
    !windowLocked.value &&
    props.activeTab === 'assigned' &&
    props.chat?.status !== 'closed' &&
    !isSending.value
);

// Menyeret teks atau tautan juga memicu event drag; hanya berkas yang
// diperhatikan.
const isFileDrag = (event: DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files');

const handleDragEnter = (event: DragEvent) => {
  if (!canAttach.value || !isFileDrag(event)) return;

  event.preventDefault();
  dragDepth += 1;
  isDraggingFile.value = true;
};

const handleDragOver = (event: DragEvent) => {
  if (!canAttach.value || !isFileDrag(event)) return;

  // tanpa preventDefault di dragover, drop tidak pernah menyala dan browser
  // membuka berkasnya di tab ini — percakapan serta draft ikut hilang
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
};

const handleDragLeave = () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) isDraggingFile.value = false;
};

/**
 * Tempel berkas dari clipboard: tangkapan layar, gambar yang disalin dari
 * halaman web, atau berkas yang disalin dari file explorer. Lewat addFiles()
 * juga, jadi batas jenis dan ukurannya sama dengan dua cara lainnya.
 */
const handlePaste = (event: ClipboardEvent) => {
  if (!canAttach.value) return;

  const files = Array.from(event.clipboardData?.files ?? []);
  if (files.length === 0) return;

  // Menyalin berkas dari file explorer ikut membawa namanya sebagai teks.
  // Tanpa ini nama berkasnya nyangkut di kotak pesan.
  event.preventDefault();
  addFiles(files);
};

const handleDrop = (event: DragEvent) => {
  dragDepth = 0;
  isDraggingFile.value = false;

  if (!canAttach.value || !isFileDrag(event)) return;

  event.preventDefault();
  addFiles(Array.from(event.dataTransfer?.files ?? []));
};

const newAttachmentId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const revokePreview = (item: ChatAttachment) => {
  // hanya lampiran lokal yang memakai object URL; URL template milik server
  if (item.source === 'local' && item.previewUrl) {
    URL.revokeObjectURL(item.previewUrl);
  }
};

const removeAttachment = (id: string) => {
  const target = attachments.value.find((a) => a.id === id);
  if (target) revokePreview(target);
  attachments.value = attachments.value.filter((a) => a.id !== id);
};

const clearAttachments = () => {
  attachments.value.forEach(revokePreview);
  attachments.value = [];
};

/** sisakan hanya lampiran yang belum terkirim (kasus gagal sebagian) */
const keepOnlyAttachments = (ids: string[]) => {
  const keep = new Set(ids);
  attachments.value.filter((a) => !keep.has(a.id)).forEach(revokePreview);
  attachments.value = attachments.value.filter((a) => keep.has(a.id));
};

/**
 * Gambar template masuk ke composer sebagai lampiran siap kirim (URL publik).
 * Lampiran template sebelumnya diganti, lampiran lokal dipertahankan.
 */
const applyTemplateImages = (urls: string[]) => {
  // lampiran template tidak memakai object URL, cukup dibuang dari daftar
  const locals = attachments.value.filter((a) => a.source === 'local');
  attachments.value = locals;

  if (!urls.length) return;

  if (locals.some((a) => !a.isImage)) {
    alertStore.setAlert(
      'Hapus lampiran video, audio, atau dokumen dulu untuk menambahkan gambar template',
      'danger'
    );
    return;
  }

  const quota = Math.max(0, MAX_IMAGES - locals.length);
  const taken = urls.slice(0, quota);

  if (taken.length < urls.length) {
    alertStore.setAlert(
      `Hanya ${taken.length} gambar template yang ditambahkan (maksimal ${MAX_IMAGES} gambar)`,
      'danger'
    );
  }

  // gambar template di depan: caption menempel di gambar katalog pertama
  attachments.value = [
    ...taken.map<TemplateAttachment>((url) => ({
      id: newAttachmentId(),
      source: 'template',
      url,
      isImage: true,
      previewUrl: url,
    })),
    ...locals,
  ];
};

// LABEL ASSIGN
const onLabelsChanged = (labels: any[]) => {
  if (props.chat) props.chat.labels = labels;
  chatStore.patchChatLabels(props.chat.id, labels);
};

// SCROLL
const scrollToBottom = () => {
  if (chatContainer.value) {
    chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
  }
};

const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  if (target.scrollTop === 0) {
    previousScrollHeight.value = target.scrollHeight;
    emit('load-more');
  }
};

// Watcher History untuk Infinite Scroll.
//
// Yang diamati panjangnya, bukan array-nya. Dengan `deep: true` pada array
// yang dimutasi di tempat, Vue memberi referensi yang sama untuk nilai
// baru dan lama — sehingga perbandingan panjang di sini dulu selalu salah
// dan tidak pernah ada scroll ke bawah saat pesan masuk.
watch(
  () => props.chat?.history?.length ?? 0,
  async (newLength, oldLength) => {
    await nextTick();
    if (!chatContainer.value) return;

    if (previousScrollHeight.value > 0) {
      // memuat pesan lama: pertahankan posisi baca
      const heightDifference =
        chatContainer.value.scrollHeight - previousScrollHeight.value;
      chatContainer.value.scrollTop = heightDifference;
      previousScrollHeight.value = 0;
    } else if (newLength > oldLength) {
      scrollToBottom();
    }
  }
);

// ACTION HANDLERS
const handleSendClick = () => {
  if (isSending.value) return;
  if (!messageText.value.trim() && attachments.value.length === 0) return;

  isSending.value = true;
  const chatIdAtSend = props.chat?.id;
  const items = [...attachments.value];

  emit('send-message', messageText.value, items, (result) => {
    // hasil kiriman conversation lama tidak boleh mengubah composer yang aktif
    if (props.chat?.id !== chatIdAtSend) return;

    isSending.value = false;

    if (result.ok) {
      messageText.value = '';
      clearAttachments();
      return;
    }

    if (result.remainingIds) keepOnlyAttachments(result.remainingIds);
    if (result.keepText === false) messageText.value = '';
  });
};

const goToAddOrder = () => {
  if (!props.chat) return;

  router.push({
    name: 'tambah-pesanan',
    query: {
      name: props.chat.name,
      phone: props.chat.phone,
    },
  });
};

// QUICK CHAT / TEMPLATE
const fetchTemplates = async (isLoadMore = false) => {
  if (!isLoadMore) {
    isLoadingTemplates.value = true;
    historyPagination.value.page = 1;
  } else {
    historyPagination.value.isLoading = true;
  }

  const keywordOnRequest = templateSearchQuery.value.trim();

  try {
    const res = await chatStore.quickChat(
      historyPagination.value.page,
      historyPagination.value.limit,
      keywordOnRequest
    );

    // abaikan respons yang sudah basi (user keburu mengetik lagi)
    if (keywordOnRequest !== templateSearchQuery.value.trim()) return;

    if (res.success) {
      const newTemplates = res.data.content || [];
      historyPagination.value.totalPages = res.data.totalPages || 1;

      if (isLoadMore) {
        templateList.value.push(...newTemplates);
      } else {
        templateList.value = newTemplates;
      }
      lastTemplateSearch.value = keywordOnRequest;
    }
  } catch (error) {
    console.error('Gagal ambil template:', error);
  } finally {
    isLoadingTemplates.value = false;
    historyPagination.value.isLoading = false;
  }
};

const handleQuickChat = async () => {
  showFilterModal.value = true;
  if (!props.chat?.id) return;

  templateSearchQuery.value = '';
  lastTemplateSearch.value = '';
  await fetchTemplates();
};

const handleTemplateScroll = async (e: Event) => {
  const target = e.target as HTMLElement;
  if (target.scrollTop + target.clientHeight >= target.scrollHeight - 10) {
    if (
      historyPagination.value.page < historyPagination.value.totalPages &&
      !historyPagination.value.isLoading
    ) {
      historyPagination.value.page++;
      await fetchTemplates(true);
    }
  }
};

const handleSelectTemplate = async (template: any) => {
  if (!props.chat?.id || isSending.value) return;

  isGeneratingTemplate.value = true;

  try {
    const res = await chatStore.generateQuickChatMessage({
      conversationId: String(props.chat.id),
      templateId: String(template.id),
    });

    if (res.success) {
      programmaticText.value = res.data.message;
      messageText.value = res.data.message;
      applyTemplateImages(res.data.mediaLinks ?? []);
      showFilterModal.value = false;
    } else {
      console.error('Gagal generate template:', res.message);
    }
  } catch (error) {
    console.error('Error generate template:', error);
  } finally {
    isGeneratingTemplate.value = false;
  }
};

// QUICK CHAT VIA '/' (SLASH COMMAND)
const closeSlashCommand = () => {
  if (slashSearchTimeout) clearTimeout(slashSearchTimeout);
  showSlashCommand.value = false;
  slashTemplates.value = [];
  slashKeyword.value = '';
  slashActiveIndex.value = 0;
  slashPagination.value.page = 1;
  slashPagination.value.totalPages = 1;
};

const fetchSlashTemplates = async (isLoadMore = false) => {
  if (!isLoadMore) {
    slashPagination.value.page = 1;
    isLoadingSlash.value = true;
  } else {
    slashPagination.value.isLoading = true;
  }

  const keywordOnRequest = slashKeyword.value;

  try {
    const res = await chatStore.quickChat(
      slashPagination.value.page,
      slashPagination.value.limit,
      keywordOnRequest.trim()
    );

    // abaikan respons yang sudah basi (user keburu mengetik lagi)
    if (keywordOnRequest !== slashKeyword.value) return;

    if (res.success) {
      const newTemplates = res.data.content || [];
      slashPagination.value.totalPages = res.data.totalPages || 1;

      if (isLoadMore) {
        slashTemplates.value.push(...newTemplates);
      } else {
        slashTemplates.value = newTemplates;
        slashActiveIndex.value = 0;
      }
    }
  } catch (error) {
    console.error('Gagal ambil template quick chat:', error);
  } finally {
    isLoadingSlash.value = false;
    slashPagination.value.isLoading = false;
  }
};

const handleSlashScroll = async (e: Event) => {
  const target = e.target as HTMLElement;
  if (target.scrollTop + target.clientHeight >= target.scrollHeight - 10) {
    if (
      slashPagination.value.page < slashPagination.value.totalPages &&
      !slashPagination.value.isLoading
    ) {
      slashPagination.value.page++;
      await fetchSlashTemplates(true);
    }
  }
};

// '/' hanya aktif bila diketik sebagai karakter pertama pada kolom kosong
watch(messageText, (value) => {
  // teks hasil generate template tidak boleh memicu popup
  if (programmaticText.value !== null && value === programmaticText.value) {
    programmaticText.value = null;
    closeSlashCommand();
    return;
  }
  programmaticText.value = null;

  if (!value.startsWith('/')) {
    if (showSlashCommand.value) closeSlashCommand();
    return;
  }

  const keyword = value.slice(1).trimStart();
  const wasOpen = showSlashCommand.value;
  showSlashCommand.value = true;
  slashKeyword.value = keyword;

  if (slashSearchTimeout) clearTimeout(slashSearchTimeout);
  if (!wasOpen) {
    fetchSlashTemplates();
  } else {
    slashSearchTimeout = setTimeout(() => fetchSlashTemplates(), 300);
  }
});

const scrollActiveSlashIntoView = async () => {
  await nextTick();
  const list = slashListRef.value;
  if (!list) return;
  const item = list.children[slashActiveIndex.value] as HTMLElement | undefined;
  item?.scrollIntoView({ block: 'nearest' });
};

const moveSlashActive = (step: number) => {
  const total = slashTemplates.value.length;
  if (!total) return;
  slashActiveIndex.value = (slashActiveIndex.value + step + total) % total;
  scrollActiveSlashIntoView();
};

// panah hanya dibajak saat popup terbuka, agar kursor input tetap normal
const handleSlashArrow = (e: KeyboardEvent, step: number) => {
  if (!showSlashCommand.value) return;
  e.preventDefault();
  moveSlashActive(step);
};

const handleSelectSlashTemplate = async (template: any) => {
  if (!template || !props.chat?.id || isGeneratingTemplate.value) return;
  if (isSending.value) return;

  isGeneratingTemplate.value = true;

  try {
    const res = await chatStore.generateQuickChatMessage({
      conversationId: String(props.chat.id),
      templateId: String(template.id),
    });

    if (res.success) {
      programmaticText.value = res.data.message;
      messageText.value = res.data.message;
      applyTemplateImages(res.data.mediaLinks ?? []);
      closeSlashCommand();
    } else {
      console.error('Gagal generate template:', res.message);
    }
  } catch (error) {
    console.error('Error generate template:', error);
  } finally {
    isGeneratingTemplate.value = false;
  }
};

// Enter memilih template saat popup terbuka, selain itu mengirim pesan
const handleInputEnter = (e: KeyboardEvent) => {
  if (e.isComposing) return;

  if (showSlashCommand.value) {
    e.preventDefault();
    handleSelectSlashTemplate(slashTemplates.value[slashActiveIndex.value]);
    return;
  }

  handleSendClick();
};

// pencarian template di modal: fetch ulang ke server (bukan filter lokal)
watch(templateSearchQuery, (value) => {
  if (!showFilterModal.value) return;
  if (templateSearchTimeout) clearTimeout(templateSearchTimeout);
  templateSearchTimeout = setTimeout(() => {
    if (value.trim() === lastTemplateSearch.value) return;
    fetchTemplates();
  }, 300);
});

// batalkan pencarian yang masih menunggu saat modal ditutup
watch(showFilterModal, (isOpen) => {
  if (!isOpen && templateSearchTimeout) clearTimeout(templateSearchTimeout);
});

// SEARCH CHAT
const triggerSearch = () => {
  emit('search', searchQuery.value);
};

// Debounce Watcher (2 Detik)
watch(searchQuery, () => {
  if (searchTimeout) clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    triggerSearch();
  }, 1000);
});

// Manual Search (Enter)
const handleManualSearch = () => {
  if (searchTimeout) clearTimeout(searchTimeout);
  triggerSearch();
};

onUnmounted(() => {
  if (searchTimeout) clearTimeout(searchTimeout);
  clearAttachments();
  window.removeEventListener('keydown', handlePreviewKey);
});

// SELECT ORDER
const handleSelectOrder = async (orderItem: any) => {
  if (!props.chat?.id) return;

  try {
    const res = await chatStore.selectOrder({
      conversationId: String(props.chat.id),
      orderId: String(orderItem.id),
    });

    if (res.success) {
      const detailRes = await chatStore.fetchConversationDetail(
        String(props.chat.id)
      );
      if (detailRes.success && detailRes.data) {
        (props.chat as any).selectedOrder = detailRes.data.selectedOrder;
      }

      props.statusOptions.forEach((o) => {
        o.isSelected = o.id === orderItem.id;
      });
    } else {
      console.error('Gagal memilih order:', res.message);
    }
  } catch (error) {
    console.error('Error system:', error);
  }
};

watch(
  () => props.chat?.id,
  async (newId, oldId) => {
    if (newId !== oldId) {
      searchQuery.value = '';
      if (searchTimeout) clearTimeout(searchTimeout);

      previousScrollHeight.value = 0;
      messageText.value = '';
      clearAttachments();
      closePreview();
      brokenMedia.value = [];
      isSending.value = false;

      await nextTick();
      scrollToBottom();
    }
  },
  { immediate: true }
);

// TAKE OVER BUTTON
const canTakeover = computed(() => {
  if (!props.chat) return false;

  const chatData = props.chat as any;
  const isNotClosed = props.chat.status !== 'closed';
  const currentUser = authStore.user?.username || '';
  const handledBy = chatData.handledBy;

  if (props.activeTab === 'unassigned') {
    return isNotClosed;
  }

  if (!handledBy) return false;

  const isNotHandledByMe = handledBy !== currentUser;

  return isNotClosed && isNotHandledByMe;
});

const showDateDivider = (rawIndex: number | string) => {
  const index = Number(rawIndex);

  if (!props.chat?.history) return false;
  if (index === 0) return true;

  const currentMsg = props.chat.history[index];
  const prevMsg = props.chat.history[index - 1];

  return currentMsg.date !== prevMsg.date;
};

const formatChatDate = (dateString: string) => {
  if (!dateString) return '';
  const msgDate = new Date(dateString);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (msgDate.toDateString() === today.toDateString()) return 'Hari ini';
  if (msgDate.toDateString() === yesterday.toDateString()) return 'Kemarin';

  const d = msgDate.getDate().toString().padStart(2, '0');
  const m = (msgDate.getMonth() + 1).toString().padStart(2, '0');
  const y = msgDate.getFullYear();

  return `${d}/${m}/${y}`;
};
</script>

<template>
  <div
    class="w-p-100 h-p-100 d-flex flex-direction-column position-relative"
    @dragenter="handleDragEnter"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop">
    <!-- Petunjuk jatuhkan berkas. Hanya tampil saat yang diseret memang
         berkas dan percakapannya memang bisa dikirimi pesan. -->
    <div
      v-if="isDraggingFile"
      class="position-absolute d-flex flex-direction-column align-items-center justify-content-center gap-10 z-5"
      style="
        top: 0;
        right: 0;
        bottom: 0;
        left: 0;
        background-color: rgba(255, 255, 255, 0.92);
        border: 2px dashed #003e6a;
        border-radius: 8px;
        pointer-events: none;
      ">
      <paperclip class="primary" style="width: 32px; height: 32px" />
      <span class="fw-bold primary">Lepaskan berkas untuk melampirkan</span>
      <span class="fz-px-12 neutral-500">
        Gambar, video, audio, atau dokumen &middot; maks
        {{ formatMaxFileSize() }}
      </span>
    </div>
    <div class="d-flex flex-direction-column h-p-100">
      <!-- HEADER -->
      <div class="d-flex align-items-center neutral-200-bg">
        <chevronLeft
          @click="emit('back')"
          class="cursor-pointer primary show-on-mobile-only"
          style="width: 32px; height: 32px" />
        <div
          class="d-flex justify-content-space-between align-items-center p-10 w-p-100">
          <div class="d-flex flex-direction-column gap-5">
            <div class="d-flex flex-direction-column gap-5">
              <div class="d-flex align-items-center gap-10">
                <p class="fw-bold fz-px-18 primary m-0">{{ chat?.name }}</p>

                <Badge :variant="chat.status" />
                <ProviderBadge :provider="chat.provider" />
                <WindowIndicator
                  v-if="chat.provider === 'EVERPRO'"
                  :window-open="chat.windowOpen"
                  :expires-at="chat.windowExpiresAt"
                  @expired="chat.windowOpen = false" />

                <LabelChips
                  v-if="chat?.labels && chat.labels.length > 0"
                  :labels="chat.labels" />
              </div>

              <div class="d-flex align-items-center gap-10 fz-px-12">
                <span>{{ chat?.phone }}</span>
                <span
                  v-if="chat?.handledBy"
                  class="d-flex align-items-center gap-5">
                  •
                  <span class="fw-bold primary">👤 {{ chat?.handledBy }}</span>
                </span>
              </div>
            </div>

            <div v-if="chat?.selectedOrder && chat?.selectedOrder !== ''">
              <div class="d-flex flex-direction-column">
                <span class="fw-bold fz-px-14 primary">
                  {{ chat.selectedOrder }}
                </span>
              </div>
            </div>

            <p v-else class="fw-bold fz-px-12 danger m-0 m-5-top">
              Belum ada produk dipilih
            </p>
          </div>

          <div class="d-flex align-items-center gap-20">
            <InputCustom
              placeholder="Cari pesan..."
              class="w-300 hide-on-mobile"
              v-model="searchQuery"
              @keyup.enter="handleManualSearch" />
            <div class="position-relative d-flex align-items-center">
              <tagOutline
                class="cursor-pointer primary"
                v-tooltip="'Label'"
                @click="showAssignLabel = !showAssignLabel" />
              <LabelAssignDropdown
                v-if="showAssignLabel"
                :conversation-id="chat.id"
                :assigned="chat.labels || []"
                @changed="onLabelsChanged"
                @close="showAssignLabel = false" />
            </div>
            <cartPlus @click="goToAddOrder" class="cursor-pointer primary" />
            <Dropdown
              v-if="statusOptions.length !== 0"
              :items="statusOptions"
              @select="handleSelectOrder">
              <textBoxOutline class="cursor-pointer primary" />
            </Dropdown>
          </div>
        </div>
      </div>

      <div
        ref="chatContainer"
        class="flex-grow-1 white-bg overflow-y-auto p-20 d-flex flex-direction-column gap-20 custom-scrollbar"
        @scroll="handleScroll">
        <div
          v-if="(chat as any).isLoadingMore"
          class="text-align-center p-10 neutral-400 fz-px-12">
          Memuat pesan lama...
        </div>

        <template v-if="chat?.history && chat.history.length > 0">
          <template v-for="(msg, index) in chat?.history" :key="msg.id">
            <div
              v-if="showDateDivider(index)"
              class="d-flex justify-content-center m-15-y w-p-100">
              <span
                class="fz-px-12 border-1-solid-neutral border-radius-10 p-4-y p-12-x white-bg"
                style="box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05)">
                {{ formatChatDate(msg.date) }}
              </span>
            </div>

            <div
              class="d-flex w-p-100 m-5-bottom"
              :class="
                msg.isCustomer ? 'justify-content-start' : 'justify-content-end'
              ">
              <div
                class="w-max-p-70 p-12-y p-12-left p-80-right border-radius-10 position-relative"
                :class="msg.isCustomer ? 'neutral-100-bg' : 'primary-100-bg'">
                <div
                  v-if="msg.replyTo"
                  class="p-8 m-10-bottom border-radius-4 d-flex flex-direction-column gap-2 cursor-pointer white-bg"
                  :class="
                    msg.isCustomer
                      ? 'border-left-neutral'
                      : 'border-left-primary'
                  ">
                  <span class="fz-px-10 fw-bold primary">
                    {{
                      msg.replyTo.isCustomer
                        ? chat?.name
                        : msg.replyTo.senderName
                    }}
                  </span>
                  <span class="fz-px-12 neutral-500 text-truncate-line">
                    {{ msg.replyTo.text }}
                  </span>
                </div>

                <p
                  v-if="msg.type === 'TEXT' || !msg.type"
                  class="m-10-bottom"
                  style="white-space: pre-line">
                  {{ msg.text }}
                </p>

                <!-- media gagal dimuat: tautan kedaluwarsa atau berkas
                     terhapus. Dulu hanya tampil ikon gambar rusak. -->
                <div
                  v-else-if="msg.mediaLink && isMediaBroken(msg.mediaLink)"
                  class="m-10-bottom d-flex flex-direction-column gap-5">
                  <div
                    class="d-flex align-items-center gap-10 p-10 border-1-solid-neutral border-radius-4">
                    <alertCircleOutline
                      class="danger"
                      style="width: 20px; height: 20px" />
                    <div class="d-flex flex-direction-column">
                      <span class="fw-bold fz-px-12">
                        Media tidak dapat dimuat
                      </span>
                      <a
                        :href="msg.mediaLink"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="fz-px-10 primary">
                        Coba buka langsung
                      </a>
                    </div>
                  </div>
                  <p
                    v-if="msg.text"
                    class="m-0 fz-px-12"
                    style="white-space: pre-line">
                    {{ msg.text }}
                  </p>
                </div>

                <div
                  v-else-if="msg.type === 'IMAGE'"
                  class="m-10-bottom d-flex flex-direction-column gap-5">
                  <!-- tanpa w-p-100: lebar yang dipaksa 100% membuat gambar
                       tinggi tergencet, karena max-height ikut memotongnya -->
                  <img
                    v-if="msg.mediaLink"
                    :src="msg.mediaLink"
                    alt="Gambar terkirim"
                    class="border-radius-8 cursor-pointer"
                    style="max-width: 250px; max-height: 250px"
                    @click="openPreview(msg)"
                    @error="markMediaBroken(msg.mediaLink)" />
                  <p
                    v-if="msg.text"
                    class="m-0 fz-px-12"
                    style="white-space: pre-line">
                    {{ msg.text }}
                  </p>
                </div>

                <div
                  v-else-if="msg.type === 'VIDEO'"
                  class="m-10-bottom d-flex flex-direction-column gap-5">
                  <video
                    v-if="msg.mediaLink"
                    :src="msg.mediaLink"
                    controls
                    preload="metadata"
                    class="border-radius-8"
                    style="max-width: 280px; max-height: 280px"
                    @error="markMediaBroken(msg.mediaLink)"></video>
                  <p
                    v-if="msg.text"
                    class="m-0 fz-px-12"
                    style="white-space: pre-line">
                    {{ msg.text }}
                  </p>
                </div>

                <div
                  v-else-if="msg.type === 'AUDIO'"
                  class="m-10-bottom d-flex flex-direction-column gap-5">
                  <audio
                    v-if="msg.mediaLink"
                    :src="msg.mediaLink"
                    controls
                    preload="metadata"
                    style="max-width: 260px"
                    @error="markMediaBroken(msg.mediaLink)"></audio>
                  <p
                    v-if="msg.text"
                    class="m-0 fz-px-12"
                    style="white-space: pre-line">
                    {{ msg.text }}
                  </p>
                </div>

                <div
                  v-else
                  class="m-10-bottom d-flex flex-direction-column gap-5">
                  <a
                    v-if="msg.mediaLink"
                    :href="msg.mediaLink"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="d-flex align-items-center gap-10 p-10 border-1-solid-neutral border-radius-4 text-dcr-none"
                    :class="
                      msg.isCustomer
                        ? 'white-bg neutral-900'
                        : 'white-bg primary'
                    ">
                    <paperclip style="width: 20px; height: 20px" />

                    <div class="d-flex flex-direction-column">
                      <span class="fw-bold fz-px-12 text-truncate-line">
                        {{ mediaFileName(msg.mediaLink) }}
                      </span>
                      <span class="fz-px-10 neutral-500 text-uppercase">{{
                        msg.type
                      }}</span>
                    </div>
                  </a>
                  <p
                    v-if="msg.text"
                    class="m-0 fz-px-12"
                    style="white-space: pre-line">
                    {{ msg.text }}
                  </p>
                </div>

                <div class="d-flex align-items-center gap-10">
                  <span class="fz-px-12">
                    {{ msg.time }}
                  </span>
                  <span class="fz-px-12">
                    {{ msg.senderName }}
                  </span>
                  <MessageStatusTicks
                    v-if="
                      !msg.isCustomer &&
                      (msg.channelProvider === 'EVERPRO' ||
                        chat?.provider === 'EVERPRO')
                    "
                    :status="msg.status"
                    :error-code="msg.errorCode"
                    :error-message="msg.errorMessage" />
                  <span
                    v-if="msg.isCustomer && msg.fromInactiveChannel"
                    class="fz-px-10 neutral-500"
                    title="Pesan masuk ke nomor lama">
                    via nomor lama<template v-if="msg.channelProvider">
                      ({{ msg.channelProvider }})</template
                    >
                  </span>
                </div>
              </div>
            </div>
          </template>
        </template>
        <div
          v-else-if="!isLoading"
          class="flex-grow-1 d-flex flex-direction-column justify-content-center align-items-center text-align-center p-20 m-auto">
          <chatProcessingOutline
            class="neutral-900 m-10-bottom"
            style="width: 56px; height: 56px" />

          <p class="fw-bold fz-px-16 neutral-900 m-0">
            {{ searchQuery ? 'Pesan tidak ditemukan' : 'Belum ada obrolan' }}
          </p>

          <p
            class="fz-px-12 neutral-900 m-5-top text-align-center"
            style="max-width: 300px">
            {{
              searchQuery
                ? `Tidak ada pesan yang cocok dengan kata kunci "${searchQuery}". Coba gunakan kata kunci lain.`
                : 'Pesan akan muncul di sini saat pelanggan mulai mengirim pesan atau saat Anda mengambil alih obrolan.'
            }}
          </p>
        </div>
      </div>

      <div
        v-if="chat?.status === 'closed'"
        class="d-flex justify-content-center gap-5 warning-200-bg m-10-x m-5-bottom fz-px-12 p-2 border-radius-10">
        <informationOutline />
        Batas waktu terlampaui, chat harus dibuka kembali dengan template.
      </div>

      <div class="border-1-solid-neutral p-10 white-bg">
        <div
          v-if="isLoading"
          class="d-flex align-items-center justify-content-center h-34 neutral-200-bg border-radius-2">
          <span class="fz-px-12 neutral-500">Memuat akses...</span>
        </div>

        <template v-else>
          <ButtonCustom
            v-if="canTakeover"
            color="primary"
            class="w-p-100 white"
            @click="emit('takeover')">
            <span>Takeover chat</span>
          </ButtonCustom>

          <div
            v-else-if="activeTab === 'assigned' && chat?.status !== 'closed'"
            class="position-relative d-flex flex-direction-column border-1-solid-neutral border-radius-2 white-bg">
            <div
              v-if="showSlashCommand"
              class="slash-command-popup position-absolute white-bg border-1-solid-neutral border-radius-4 shadow-custom">
              <div
                class="p-8-x p-5-y border-bottom-1-solid-neutral d-flex justify-content-space-between align-items-center">
                <span class="fz-px-12 fw-bold primary">Quick Chat</span>
                <span class="fz-em-07 neutral-500">
                  &uarr;&darr; pilih &middot; Enter gunakan &middot; Esc tutup
                </span>
              </div>

              <div v-if="isGeneratingTemplate" class="p-10 primary fw-bold fz-px-12">
                Sedang membuat pesan...
              </div>

              <div
                v-else-if="isLoadingSlash"
                class="p-10 neutral-500 fz-px-12">
                Memuat template...
              </div>

              <div
                v-else-if="slashTemplates.length === 0"
                class="p-10 neutral-500 fz-px-12">
                Template tidak ditemukan.
              </div>

              <div
                v-else
                ref="slashListRef"
                class="slash-command-list overflow-y-auto"
                @scroll="handleSlashScroll">
                <div
                  v-for="(item, index) in slashTemplates"
                  :key="item.id"
                  class="slash-command-item p-8-x p-5-y cursor-pointer"
                  :class="{ 'slash-command-item--active': index === slashActiveIndex }"
                  @mouseenter="slashActiveIndex = index"
                  @mousedown.prevent="handleSelectSlashTemplate(item)">
                  <div class="fz-px-12 fw-bold">{{ item.namaTemplate }}</div>
                  <div
                    v-if="item.kategori"
                    class="fz-em-07 neutral-500 text-uppercase">
                    {{ item.kategori }}
                  </div>
                  <div
                    v-if="item.mediaLinks?.length"
                    class="fz-em-07 primary d-flex align-items-center gap-4">
                    <imageOutline style="width: 14px; height: 14px" />
                    <span>{{ item.mediaLinks.length }} gambar</span>
                  </div>
                </div>
                <div
                  v-if="slashPagination.isLoading"
                  class="p-8 text-align-center neutral-400 fz-em-07">
                  Memuat template lainnya...
                </div>
              </div>
            </div>

            <div
              v-if="attachments.length"
              class="p-10 border-bottom-1-solid-neutral d-flex align-items-center gap-10">
              <div
                class="d-flex align-items-center gap-10 overflow-x-auto flex-grow-1 p-8-top">
                <div
                  v-for="item in attachments"
                  :key="item.id"
                  class="d-flex align-items-center gap-10 flex-shrink-0">
                  <div class="position-relative">
                    <img
                      v-if="item.previewUrl"
                      :src="item.previewUrl"
                      class="border-radius-4 object-cover border-1-solid-neutral"
                      style="width: 50px; height: 50px" />
                    <div
                      v-else
                      class="border-radius-4 neutral-200-bg d-flex align-items-center justify-content-center border-1-solid-neutral"
                      style="width: 50px; height: 50px">
                      <paperclip
                        class="neutral-500"
                        style="width: 24px; height: 24px" />
                    </div>

                    <div
                      v-if="!isSending"
                      @click="removeAttachment(item.id)"
                      class="position-absolute danger-bg white border-rounded d-flex align-items-center justify-content-center cursor-pointer shadow-custom"
                      style="
                        width: 20px;
                        height: 20px;
                        top: -8px;
                        right: -8px;
                        font-size: 14px;
                      ">
                      &times;
                    </div>
                  </div>

                  <div
                    v-if="item.source === 'local' && !item.isImage"
                    class="d-flex flex-direction-column overflow-hidden">
                    <span
                      class="fz-px-12 fw-bold text-truncate-line w-200"
                      :title="item.file.name">
                      {{ item.file.name.replace(/^.*[\\/]/, '') }}
                    </span>
                    <span class="fz-px-10 neutral-500">
                      {{ formatFileSize(item.file.size) }}
                    </span>
                  </div>
                </div>
              </div>

              <span
                v-if="imageCount"
                class="fz-px-12 neutral-500 flex-shrink-0">
                {{ imageCount }}/{{ MAX_IMAGES }}
              </span>
            </div>

            <div
              v-if="isSending"
              class="p-4-y p-10-x fz-px-12 neutral-500 border-bottom-1-solid-neutral">
              {{
                imageCount > 1
                  ? `Mengirim ${imageCount} gambar...`
                  : 'Mengirim...'
              }}
            </div>

            <div
              v-if="windowLocked"
              class="d-flex align-items-center justify-content-space-between gap-10 p-8-x p-8-y window-locked"
              data-test="composer-locked">
              <span class="fz-px-12">
                🔒 Sesi 24 jam berakhir. Hanya template yang bisa dikirim.
              </span>
              <ButtonCustom color="primary" @click="showSendTemplate = true">
                <span>Kirim Template</span>
              </ButtonCustom>
            </div>
            <div v-else class="d-flex align-items-center h-34 w-p-100">
              <input
                type="file"
                ref="fileInputRef"
                class="d-none"
                multiple
                :disabled="isSending"
                @change="handleFileSelect"
                :accept="ACCEPT_FILE" />

              <div
                class="border-right-1-solid-neutral w-34 h-p-100 d-flex align-items-center justify-content-center">
                <paperclip
                  @click="triggerFileInput"
                  :class="isSending ? 'cursor-not-allowed' : 'cursor-pointer'"
                  :style="isSending ? 'opacity: .5' : ''"
                  class="neutral-900" />
              </div>
              <div
                class="border-right-1-solid-neutral w-34 h-p-100 d-flex align-items-center justify-content-center">
                <chatPlusOutline
                  @click="handleQuickChat"
                  class="cursor-pointer primary" />
              </div>

              <div
                class="position-relative d-flex align-items-center flex-grow-1">
                <input
                  type="text"
                  v-model="messageText"
                  @keydown.enter="handleInputEnter"
                  @keydown.down="handleSlashArrow($event, 1)"
                  @keydown.up="handleSlashArrow($event, -1)"
                  @keydown.esc="closeSlashCommand"
                  @paste="handlePaste"
                  :placeholder="
                    attachments.length
                      ? 'Tambahkan keterangan (opsional)...'
                      : 'Ketik pesan, atau / untuk quick chat...'
                  "
                  class="p-40-right w-p-100 p-10-left"
                  style="border-radius: 0%" />

                <sendVariantOutline
                  @click="handleSendClick"
                  :style="
                    isSending
                      ? 'right: 12px; bottom: 6px; opacity: .5'
                      : 'right: 12px; bottom: 6px'
                  "
                  :class="isSending ? 'cursor-not-allowed' : 'cursor-pointer'"
                  class="primary position-absolute" />
              </div>
            </div>
          </div>

          <ButtonCustom
            v-if="chat?.status === 'closed'"
            color="closed"
            class="w-p-100 border-none white"
            @click="handleQuickChat">
            <chatProcessingOutline class="m-5-right" />
            <span>Pilih Template untuk Membuka Chat</span>
          </ButtonCustom>
        </template>
      </div>
    </div>
  </div>

  <ModalSendTemplate
    v-if="showSendTemplate && chat"
    :visible="showSendTemplate"
    :conversation-id="String(chat.id)"
    :workspace-id="String(authStore.user.activeWorkspace?.id ?? '')"
    :contact-name="chat.name"
    @close="showSendTemplate = false"
    @sent="showSendTemplate = false" />

  <Modal
    :visible="showFilterModal"
    size="small"
    position="center"
    overflow="visible">
    <template #header="{ class: cls }">
      <div
        :class="cls"
        class="d-flex justify-content-space-between align-items-center border-bottom-2-solid-neutral p-10-bottom">
        <h3 class="fw-bold fz-px-18 m-0 primary">Quick Chat / Template</h3>
      </div>
    </template>

    <template #content="{ class: cls }">
      <div
        :class="cls"
        class="d-flex flex-direction-column gap-10 p-10-y h-max-300 overflow-y-auto">
        <InputCustom
          v-model="templateSearchQuery"
          placeholder="Cari template..." />

        <div v-if="isLoadingTemplates" class="text-align-center p-10 neutral-500">
          Memuat list template...
        </div>

        <div
          v-if="isGeneratingTemplate"
          class="text-align-center p-10 primary fw-bold">
          Sedang membuat pesan...
        </div>

        <div
          v-else-if="!isLoadingTemplates && templateList.length === 0"
          class="text-align-center p-10 neutral-500">
          Tidak ada template ditemukan.
        </div>

        <div
          v-else
          class="d-flex flex-direction-column overflow-y-auto"
          style="max-height: 300px"
          @scroll="handleTemplateScroll">
          <div
            v-for="item in templateList"
            :key="item.id"
            @click="!isGeneratingTemplate && handleSelectTemplate(item)"
            class="template-item border-1-solid-neutral p-10 cursor-pointer border-radius-4 m-5-bottom transition-all"
            :class="{ 'is-disabled cursor-not-allowed': isGeneratingTemplate }">
            <div class="fw-bold fz-px-14 m-2-bottom">
              {{ item.namaTemplate }}
            </div>
            <div class="fz-px-12 neutral-500 text-uppercase">
              {{ item.kategori }}
            </div>
            <div
              v-if="item.mediaLinks?.length"
              class="fz-px-12 primary d-flex align-items-center gap-4 m-4-top">
              <imageOutline style="width: 14px; height: 14px" />
              <span>{{ item.mediaLinks.length }} gambar</span>
            </div>
          </div>
          <div
            v-if="historyPagination.isLoading"
            class="text-align-center p-10 neutral-400 fz-px-12 m-5-top">
            Memuat template lainnya...
          </div>
        </div>
      </div>
    </template>

    <template #action="{ class: cls }">
      <div :class="cls" class="d-flex justify-content-end gap-10 p-10-top">
        <ButtonCustom
          color="danger"
          type="outline"
          @click="showFilterModal = false">
          Batal
        </ButtonCustom>
      </div>
    </template>
  </Modal>

  <!-- Pratinjau gambar. Memakai ulang komponen Modal yang ada, bukan pustaka
       lightbox baru. Klik di luar kartu menutup pratinjau. -->
  <Modal
    :visible="isPreviewOpen"
    size="extra-large"
    position="center"
    @click.self="closePreview">
    <template #content="{ class: cls }">
      <div :class="cls" class="d-flex flex-direction-column gap-10">
        <div class="d-flex align-items-center justify-content-space-between">
          <span class="fz-px-12 neutral-500">
            Gambar {{ previewIndex + 1 }} dari {{ imageMessages.length }}
          </span>

          <div class="d-flex align-items-center gap-10">
            <a
              v-if="previewImage"
              :href="previewImage.mediaLink"
              :download="mediaFileName(previewImage.mediaLink)"
              target="_blank"
              rel="noopener noreferrer"
              class="d-flex align-items-center gap-5 primary fz-px-12 fw-bold text-dcr-none">
              <download style="width: 18px; height: 18px" />
              Unduh
            </a>
            <ButtonCustom type="outline" @click="closePreview">
              Tutup
            </ButtonCustom>
          </div>
        </div>

        <div class="d-flex align-items-center justify-content-center gap-10">
          <chevronLeft
            v-if="imageMessages.length > 1"
            class="cursor-pointer flex-shrink-0"
            :style="{ opacity: previewIndex <= 0 ? 0.3 : 1 }"
            @click="showPrevImage" />

          <img
            v-if="previewImage"
            :src="previewImage.mediaLink"
            alt="Pratinjau gambar"
            class="border-radius-8 object-contain"
            style="max-width: 100%; max-height: 60vh"
            @error="markMediaBroken(previewImage.mediaLink)" />

          <chevronRight
            v-if="imageMessages.length > 1"
            class="cursor-pointer flex-shrink-0"
            :style="{
              opacity: previewIndex >= imageMessages.length - 1 ? 0.3 : 1,
            }"
            @click="showNextImage" />
        </div>

        <p
          v-if="previewImage?.text"
          class="m-0 fz-px-12 text-align-center"
          style="white-space: pre-line">
          {{ previewImage.text }}
        </p>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.window-locked {
  background: #fff4e5;
  width: 100%;
}
.show-on-mobile-only {
  display: none;
}
.text-truncate-line {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  display: block;
}
.custom-scrollbar {
  scrollbar-width: thin;
}

.slash-command-popup {
  bottom: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 20;
  overflow: hidden;
}

.slash-command-list {
  max-height: 220px;
}

.slash-command-item:hover,
.slash-command-item--active {
  background-color: #e1f1fa;
}

/* Sorotan dan peredupan satu baris template. Keduanya tinggal di sini,
   bukan jadi utilitas: tidak ada keluarga hover-* di bases, dan skala
   opacity di object.scss hanya mengenal 0 dan 1. */
.template-item:hover {
  background-color: #f5f5f5;
}
.template-item.is-disabled {
  opacity: 0.5;
}

@media (max-width: 768px) {
  .show-on-mobile-only {
    display: block;
  }
  .hide-on-mobile {
    display: none;
  }
  .p-20 {
    padding: 10px;
  }
}
</style>
