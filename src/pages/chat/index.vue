<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useChatStore } from '~/modules/chat/store/chatStore';
import { useLabelStore } from '~/modules/chat/store/labelStore';
import { useAuthStore } from '~/modules/auth/stores/authStore';
import { ChatItem, RoleOption } from '~/modules/chat/types';
import type {
  ChatAttachment,
  LocalAttachment,
  SendDoneCallback,
  SendMessageResult,
} from '~/modules/chat/types';
import { resolveMessageType } from '~/modules/chat/utils/attachment';
import { useAlertStore } from '~/stores/alertStore';
import { useWebSocket } from '~/modules/chat/utils/useWebSocket';

//  STATE MANAGEMENT
const chatStore = useChatStore();
const authStore = useAuthStore();
const labelStore = useLabelStore();
const alertStore = useAlertStore();
const { unassignedChats, assignedChats } = storeToRefs(chatStore);
const { connectGlobal, subscribeToChat, disconnect } = useWebSocket();

// Local State
const selectedRole = ref<RoleOption>({ name: 'All', value: 'all' });
const activeTab = ref<'assigned' | 'unassigned'>('assigned');
const selectedChat = ref<ChatItem | null>(null);
const isDetailLoading = ref(false);
const isAppLoading = ref(true);
const isLoadMore = ref(false);
const statusOptions = ref<any[]>([]);
const searchKeyword = ref('');
const listSearchKeyword = ref('');
const filterIsUnread = ref<boolean | undefined>(undefined);
let currentChatSubscription: any = null;

const advancedFilters = ref({
  statusOrder: undefined,
  statusPesan: undefined,
  jenisPembayaran: undefined,
  startDate: undefined,
  endDate: undefined,
});
const labelIds = ref<number[]>([]);

const historyPagination = ref({
  page: 1,
  limit: 10,
  totalPages: 1,
  isLoading: false,
});

const displayedChats = computed(() => {
  if (activeTab.value === 'assigned') return assignedChats.value;
  if (activeTab.value === 'unassigned') return unassignedChats.value;
  return [];
});

const unassignedTotal = computed(
  () => chatStore.paginationUnassigned.total || chatStore.unassignedChats.length
);
const assignedTotal = computed(
  () => chatStore.paginationAssigned.total || chatStore.assignedChats.length
);

//  HELPER FUNCTIONS
// Status/provider pesan (Everpro). Field dibaca toleran: backend lama tidak
// mengirimnya dan pesan gowa tetap tampil seperti sebelumnya.
const mapDeliveryFields = (msg: any) => ({
  status: msg.status ? String(msg.status).toUpperCase() : null,
  errorCode: msg.errorCode ?? null,
  errorMessage: msg.errorMessage ?? null,
  channelProvider: msg.channelProvider ?? msg.provider ?? null,
  fromInactiveChannel: msg.fromInactiveChannel === true,
});

const STATUS_RANK: Record<string, number> = {
  SENT: 1,
  DELIVERED: 2,
  READ: 3,
  PLAYED: 3,
};

/** Status hanya boleh naik; FAILED selalu diterapkan (spec §5.4). */
const applyStatusUpdate = (history: any[] | undefined, data: any) => {
  if (!history || !data) return;
  const target = history.find(
    (m: any) => String(m.id) === String(data.chatId ?? data.id)
  );
  if (!target) return;
  const next = String(data.status || '').toUpperCase();
  if (next === 'FAILED') {
    target.status = 'FAILED';
    target.errorCode = data.errorCode ?? null;
    target.errorMessage = data.errorMessage ?? null;
    return;
  }
  const nextRank = STATUS_RANK[next] ?? 0;
  const curRank = STATUS_RANK[target.status] ?? 0;
  if (nextRank > curRank) target.status = next;
};

const mapMessageToUI = (msg: any) => ({
  ...mapDeliveryFields(msg),
  id: msg.id,
  type: msg.type || msg.messageType || 'TEXT',
  mediaLink: msg.mediaLink || null,
  isCustomer: msg.pengirim === 'CUSTOMER',
  senderName:
    msg.pengirim === 'CUSTOMER'
      ? 'Customer'
      : msg.namaPengirim || msg.pengirim || 'Agen',
  text: msg.text || msg.message,
  date: msg.tanggal
    ? msg.tanggal.split(' ')[0]
    : new Date().toISOString().split('T')[0],
  time: msg.tanggal ? msg.tanggal.split(' ')[1] : '',
  replyTo: msg.repliedMessage
    ? {
        isCustomer: msg.repliedMessage.pengirim === 'CUSTOMER',
        senderName:
          msg.repliedMessage.pengirim === 'CUSTOMER'
            ? 'Customer'
            : msg.repliedMessage.namaPengirim ||
              msg.repliedMessage.pengirim ||
              'Agen',
        type:
          msg.repliedMessage.type || msg.repliedMessage.messageType || 'TEXT',
        text: msg.repliedMessage.text || msg.repliedMessage.message,
      }
    : null,
});

//  DATA FETCHING
const getFilters = () => {
  return {
    agent:
      selectedRole.value.value === 'all' ? undefined : selectedRole.value.value,
    keyword: listSearchKeyword.value || undefined,
    statusOrder: advancedFilters.value.statusOrder || undefined,
    statusPesan: advancedFilters.value.statusPesan || undefined,
    jenisPembayaran: advancedFilters.value.jenisPembayaran || undefined,
    startDate: advancedFilters.value.startDate || undefined,
    endDate: advancedFilters.value.endDate || undefined,
    isUnread: filterIsUnread.value,
    labelId: labelIds.value.length ? labelIds.value : undefined,
  };
};

const initData = async () => {
  const filters = getFilters();
  await Promise.all([
    chatStore.fetchAssignedChats(1, 10, filters),
    chatStore.fetchUnassignedChats(1, 10, filters),
  ]);
};

watch(activeTab, () => {
  if (
    selectedChat.value &&
    selectedChat.value.handledBy === authStore.user?.username
  ) {
    return;
  }

  selectedChat.value = null;
});

//  WEBSOCKET CONNECTION
const tryConnectSocket = () => {
  const workspaceId = authStore.user.activeWorkspace?.id;
  if (workspaceId) {
    connectGlobal(String(workspaceId), (socketEvent: any) => {
      chatStore.handleWebSocketEvent(socketEvent);

      // Percakapan yang diambil alih orang lain atau ditutup hilang dari
      // daftar, tapi dulu tetap terbuka di layar — agen bisa mengetik ke
      // percakapan yang sudah bukan miliknya.
      if (socketEvent.type === 'CONVERSATION_REMOVED') {
        const removedId =
          socketEvent.data?.conversationId || socketEvent.data?.id;

        if (
          selectedChat.value &&
          String(selectedChat.value.id) === String(removedId)
        ) {
          handleBack();
          alertStore.setAlert(
            'Percakapan ini sudah tidak tersedia.',
            'info'
          );
          return;
        }
      }

      if (
        selectedChat.value &&
        socketEvent.data &&
        String(socketEvent.data.id) === String(selectedChat.value.id)
      ) {
        const isAssigned = activeTab.value === 'assigned';
        const list = isAssigned
          ? chatStore.assignedChats
          : chatStore.unassignedChats;
        const openChat = list.find(
          (c) => String(c.id) === String(selectedChat.value?.id)
        );
        if (openChat) {
          openChat.unreadCount = 0;
        }
      }
    });
  }
};

//  LIFECYCLE
onMounted(async () => {
  isAppLoading.value = true;

  labelStore.fetchList();
  await initData();
  tryConnectSocket();

  isAppLoading.value = false;
});

onUnmounted(() => {
  if (currentChatSubscription) currentChatSubscription.unsubscribe();
  disconnect();
});

// Watchers
watch(
  () => authStore.user.activeWorkspace?.id,
  (newId) => {
    if (newId) {
      labelIds.value = [];
      labelStore.reset();
      labelStore.fetchList();
      tryConnectSocket();
    }
  }
);

watch(selectedRole, async (newRole) => {
  selectedChat.value = null;
  const agentFilter =
    newRole.value === 'all' || newRole.value === 'agent'
      ? undefined
      : newRole.value;

  await Promise.all([
    chatStore.fetchAssignedChats(1, 10, { agent: agentFilter }),
    chatStore.fetchUnassignedChats(1, 10, { agent: agentFilter }),
  ]);
});

//  EVENT HANDLERS
const handleChatListSearch = async (keyword: string) => {
  listSearchKeyword.value = keyword;

  const filters = getFilters();

  await Promise.all([
    chatStore.fetchAssignedChats(1, 10, filters),
    chatStore.fetchUnassignedChats(1, 10, filters),
  ]);
};

const handleApplyFilter = async (filters: any) => {
  advancedFilters.value = {
    statusPesan: filters.statusPesan,
    statusOrder: filters.statusOrder,
    jenisPembayaran: filters.jenisPembayaran,
    startDate: filters.startDate,
    endDate: filters.endDate,
  };
  labelIds.value = Array.isArray(filters.labelIds) ? filters.labelIds : [];

  selectedChat.value = null;

  const allFilters = getFilters();

  await Promise.all([
    chatStore.fetchAssignedChats(1, 10, allFilters),
    chatStore.fetchUnassignedChats(1, 10, allFilters),
  ]);
};

const handleUnreadFilterChange = async (status: boolean | undefined) => {
  filterIsUnread.value = status;

  selectedChat.value = null;

  const filters = getFilters();
  await Promise.all([
    chatStore.fetchAssignedChats(1, 10, filters),
    chatStore.fetchUnassignedChats(1, 10, filters),
  ]);
};

// ChatList yang memutuskan kapan perlu halaman berikutnya (ia yang
// memegang elemen scroll-nya); di sini tinggal soal masih ada atau tidak.
const handleLoadMore = async () => {
  if (isLoadMore.value) return;

  const isAssigned = activeTab.value === 'assigned';
  const pagination = isAssigned
    ? chatStore.paginationAssigned
    : chatStore.paginationUnassigned;

  if (pagination.page >= pagination.totalPages) return;

  isLoadMore.value = true;
  const filters = getFilters();

  if (isAssigned) {
    await chatStore.fetchAssignedChats(pagination.page + 1, 10, filters);
  } else {
    await chatStore.fetchUnassignedChats(pagination.page + 1, 10, filters);
  }

  isLoadMore.value = false;
};

const handleSelectChat = async (chat: ChatItem) => {
  searchKeyword.value = '';

  const targetList =
    activeTab.value === 'assigned'
      ? assignedChats.value
      : unassignedChats.value;
  const chatIndex = targetList.findIndex(
    (c) => String(c.id) === String(chat.id)
  );

  const actualChat = chatIndex !== -1 ? targetList[chatIndex] : chat;

  if (chatIndex !== -1) {
    targetList[chatIndex].unreadCount = 0;
  }

  if (currentChatSubscription) {
    currentChatSubscription.unsubscribe();
    currentChatSubscription = null;
  }

  historyPagination.value = {
    page: 1,
    limit: 10,
    totalPages: 1,
    isLoading: false,
  };
  statusOptions.value = [];

  if (actualChat.isDetailLoaded) {
    selectedChat.value = actualChat;
    statusOptions.value = actualChat.cachedOrders || [];
  } else {
    isDetailLoading.value = true;

    selectedChat.value = { ...actualChat, history: [] };

    try {
      const [msgRes, orderRes, detailRes] = await Promise.all([
        chatStore.fetchChatMessages(String(chat.id), 1, 10),
        chatStore.fetchConversationOrders(String(chat.id)),
        chatStore.fetchConversationDetail(String(chat.id)),
      ]);

      if (msgRes.success) {
        historyPagination.value.totalPages = msgRes.data.totalPages || 1;
        const rawMessages = msgRes.data.content || [];
        actualChat.history = rawMessages.map(mapMessageToUI).reverse();
      }

      if (orderRes.success && Array.isArray(orderRes.data)) {
        actualChat.cachedOrders = orderRes.data.map((order: any) => ({
          variant: order.status ? order.status.toLowerCase() : 'pending',
          time: order.tanggalOrder,
          productName: order.namaProduk,
          variation: order.variasiProduk,
          id: order.id,
          isSelected: order.isSelected,
        }));
        statusOptions.value = actualChat.cachedOrders;
      }

      if (detailRes.success && detailRes.data) {
        actualChat.provider = detailRes.data.provider ?? null;
        actualChat.windowOpen = detailRes.data.windowOpen ?? null;
        actualChat.windowExpiresAt = detailRes.data.windowExpiresAt ?? null;
        actualChat.name = detailRes.data.namaKontak || actualChat.name;
        actualChat.phone = detailRes.data.phoneNumber || actualChat.phone;
        actualChat.handledBy = detailRes.data.handledBy;
        actualChat.labels = detailRes.data.labels || actualChat.labels || [];
        actualChat.status = detailRes.data.status
          ? detailRes.data.status.toLowerCase()
          : actualChat.status;

        if (
          detailRes.data.selectedOrder &&
          detailRes.data.selectedOrder !== ''
        ) {
          actualChat.selectedOrder = detailRes.data.selectedOrder;
        } else {
          actualChat.selectedOrder = null;
        }
      }

      actualChat.isDetailLoaded = true;

      selectedChat.value = actualChat;
    } catch (error) {
      console.error('Gagal membuka chat:', error);
    } finally {
      isDetailLoading.value = false;
    }
  }

  currentChatSubscription = subscribeToChat(
    String(chat.id),
    (socketEvent: { type: string; data: any }) => {
      const { type, data: newMessage } = socketEvent;

      if (type === 'NEW_MESSAGE') {
        const msgText = newMessage.text || newMessage.message;
        const msgTime = newMessage.tanggal
          ? newMessage.tanggal.split(' ')[1]
          : new Date().toLocaleTimeString().slice(0, 5);

        const incomingMsg = {
          ...mapDeliveryFields(newMessage),
          id: newMessage.id || Date.now(),
          isCustomer: newMessage.pengirim === 'CUSTOMER',
          senderName:
            newMessage.pengirim === 'CUSTOMER'
              ? 'Customer'
              : newMessage.namaPengirim || newMessage.pengirim || 'Agen',
          type: newMessage.type || newMessage.messageType || 'TEXT', // Tambahkan ini
          mediaLink: newMessage.mediaLink || null,
          text: msgText,
          date: newMessage.tanggal
            ? newMessage.tanggal.split(' ')[0]
            : new Date().toISOString().split('T')[0],
          time: msgTime,
          replyTo: newMessage.repliedMessage
            ? {
                isCustomer: newMessage.repliedMessage.pengirim === 'CUSTOMER',
                senderName:
                  newMessage.repliedMessage.pengirim === 'CUSTOMER'
                    ? 'Customer'
                    : newMessage.repliedMessage.namaPengirim ||
                      newMessage.repliedMessage.pengirim ||
                      'Agen',
                type:
                  newMessage.repliedMessage.type ||
                  newMessage.repliedMessage.messageType ||
                  'TEXT',
                text:
                  newMessage.repliedMessage.text ||
                  newMessage.repliedMessage.message,
              }
            : null,
        };

        // Pesan masuk membuka kembali sesi 24 jam (Everpro)
        if (incomingMsg.isCustomer && actualChat.provider === 'EVERPRO') {
          actualChat.windowOpen = true;
          actualChat.windowExpiresAt = new Date(Date.now() + 24 * 3600000).toISOString();
        }

        if (actualChat.history) {
          const exists = actualChat.history.find(
            (m: any) => String(m.id) === String(incomingMsg.id)
          );
          if (!exists) {
            // Scroll ke bawah ditangani ChatDetail lewat watcher panjang
            // history. Sebelumnya di sini ada setTimeout + querySelector
            // global karena watcher-nya tidak pernah menyala.
            actualChat.history.push(incomingMsg);
          }
        }
      } else if (type === 'MESSAGE_STATUS_UPDATED') {
        applyStatusUpdate(actualChat.history, newMessage);
      } else if (
        type === 'CONVERSATION_DETAIL_UPDATED' ||
        type === 'CONVERSATION_UPDATED'
      ) {
        if (newMessage.selectedOrder !== undefined) {
          actualChat.selectedOrder = newMessage.selectedOrder;
        }
        if (newMessage.handledBy !== undefined) {
          actualChat.handledBy = newMessage.handledBy;
        }
        if (newMessage.status !== undefined) {
          actualChat.status = newMessage.status.toLowerCase();
        }
        if (newMessage.contactName !== undefined) {
          actualChat.name = newMessage.contactName;
        }
        if (newMessage.phoneNumber !== undefined) {
          actualChat.phone = newMessage.phoneNumber;
        }
      }
    }
  );
};

const handleSearchMessage = async (keyword: string) => {
  if (!selectedChat.value) return;

  searchKeyword.value = keyword;
  historyPagination.value.page = 1;

  isDetailLoading.value = true;

  try {
    const res = await chatStore.fetchChatMessages(
      String(selectedChat.value.id),
      1,
      10,
      keyword
    );

    if (res.success && selectedChat.value) {
      historyPagination.value.totalPages = res.data.totalPages || 1;
      const rawMessages = res.data.content || [];

      selectedChat.value.history = rawMessages.map(mapMessageToUI).reverse();
    }
  } catch (error) {
    console.error('Gagal mencari pesan:', error);
  } finally {
    isDetailLoading.value = false;
  }
};

const handleLoadMoreMessages = async () => {
  if (!selectedChat.value || historyPagination.value.isLoading) return;
  if (historyPagination.value.page >= historyPagination.value.totalPages)
    return;

  historyPagination.value.isLoading = true;
  (selectedChat.value as any).isLoadingMore = true;

  try {
    const nextPage = historyPagination.value.page + 1;
    const res = await chatStore.fetchChatMessages(
      String(selectedChat.value.id),
      nextPage,
      10,
      searchKeyword.value
    );

    if (res.success && selectedChat.value) {
      const rawMessages = res.data.content || [];
      const newOldMessages = rawMessages.map(mapMessageToUI).reverse();

      selectedChat.value.history = [
        ...newOldMessages,
        ...selectedChat.value.history,
      ];
      historyPagination.value.page = nextPage;
      if (res.data.totalPages)
        historyPagination.value.totalPages = res.data.totalPages;
    }
  } catch (error) {
    console.error('Gagal load history:', error);
  } finally {
    historyPagination.value.isLoading = false;
    if (selectedChat.value) (selectedChat.value as any).isLoadingMore = false;
  }
};

const handleSendMessage = async (
  text: string,
  items: ChatAttachment[] = [],
  done: SendDoneCallback = () => {}
) => {
  if (!selectedChat.value) return done({ ok: false });

  const conversationId = String(selectedChat.value.id);
  const caption = text.trim();

  try {
    // teks saja
    if (items.length === 0) {
      if (!caption) return done({ ok: true });

      const res = await chatStore.sendMessage({
        conversationId,
        messageType: 'TEXT',
        mediaLink: null,
        message: caption,
        repliedMessageId: null,
      });

      if (!res.success) {
        if ((res as any).code === 'WINDOW_CLOSED' && selectedChat.value) {
          (selectedChat.value as any).windowOpen = false;
        }
        alertStore.setAlert(res.message || 'Jaringan Bermasalah', 'danger');
      }
      return done({ ok: !!res.success });
    }

    // hanya lampiran lokal yang diunggah; gambar template sudah berupa URL publik
    const locals = items.filter(
      (a): a is LocalAttachment => a.source === 'local'
    );
    const uploadedById = new Map<string, string>();

    if (locals.length > 0) {
      const { urls, failedCount, firstError } =
        await chatStore.uploadChatFiles(locals.map((a) => a.file));

      if (failedCount > 0) {
        alertStore.setAlert(
          firstError ||
            `${failedCount} file gagal diunggah. Silahkan coba lagi.`,
          'danger'
        );
        return done({ ok: false });
      }
      locals.forEach((a, i) => uploadedById.set(a.id, urls[i] as string));
    }

    // urutan mengikuti urutan di composer
    const mediaLink = items.map((a) =>
      a.source === 'template' ? a.url : (uploadedById.get(a.id) as string)
    );
    const first = items[0];

    // satu request untuk semua media, teks jadi caption gambar pertama
    const res = await chatStore.sendMessage({
      conversationId,
      messageType:
        first.source === 'template' ? 'IMAGE' : resolveMessageType(first.file),
      mediaLink,
      message: caption,
      repliedMessageId: null,
    });

    if (res.success) return done({ ok: true });

    alertStore.setAlert(res.message || 'Jaringan Bermasalah', 'danger');

    // gagal sebagian: sisakan lampiran yang belum terkirim di composer
    const sent = (res.data as SendMessageResult | undefined)?.sent ?? 0;
    if (sent > 0) {
      return done({
        ok: false,
        remainingIds: items.slice(sent).map((a) => a.id),
        keepText: false,
      });
    }

    return done({ ok: false });
  } catch (error) {
    console.error('Gagal mengirim pesan:', error);
    alertStore.setAlert('Jaringan Bermasalah', 'danger');
    return done({ ok: false });
  }
};

const handleTakeover = async () => {
  if (!selectedChat.value) return;
  const currentChatId = selectedChat.value.id;
  isDetailLoading.value = true;

  try {
    const res = await chatStore.takeoverChat(String(currentChatId));
    if (res.success) {
      const chatToKeep = selectedChat.value;
      activeTab.value = 'assigned';
      chatToKeep.handledBy = authStore.user?.username;
      chatToKeep.status = 'open';

      activeTab.value = 'assigned';

      setTimeout(() => {
        selectedChat.value = chatToKeep;
      }, 50);
    } else {
      alertStore.setAlert(
        res.message || 'Gagal mengambil alih chat',
        'danger'
      );
    }
  } catch (error) {
    console.error('Error System:', error);
  } finally {
    isDetailLoading.value = false;
  }
};

const handleBack = () => {
  if (currentChatSubscription) {
    currentChatSubscription.unsubscribe();
    currentChatSubscription = null;
  }
  selectedChat.value = null;
};
</script>

<template>
  <DashboardContent>
    <div v-if="isAppLoading" class="d-flex justify-content-center p-20">
      Loading chats...
    </div>

    <div v-else class="d-flex h-dvh-90 white-bg border-1-solid-neutral">
      <div
        class="chat-list-wrapper h-p-100 d-flex flex-direction-column"
        :class="{ 'mobile-hidden': selectedChat }">
        <ChatList
          :chats="displayedChats"
          :selected-chat-id="selectedChat?.id"
          :assigned-count="assignedTotal"
          :unassigned-count="unassignedTotal"
          v-model:active-tab="activeTab"
          v-model:selected-role="selectedRole"
          @select-chat="handleSelectChat"
          @search="handleChatListSearch"
          @apply-filter="handleApplyFilter"
          @filter-unread="handleUnreadFilterChange"
          :is-loading="chatStore.loading"
          @load-more="handleLoadMore" />

        <div v-if="isLoadMore" class="p-10 text-align-center fz-px-12 neutral-500">
          Memuat lebih banyak...
        </div>
      </div>

      <div
        class="chat-detail-wrapper h-p-100"
        :class="{ 'mobile-hidden': !selectedChat }">
        <ChatDetail
          v-if="selectedChat"
          :chat="selectedChat"
          :status-options="statusOptions"
          :is-loading="isDetailLoading"
          :history-pagination="historyPagination"
          v-model:active-tab="activeTab"
          @takeover="handleTakeover"
          @back="handleBack"
          @send-message="handleSendMessage"
          @load-more="handleLoadMoreMessages"
          @search="handleSearchMessage" />

        <div
          v-else
          class="h-p-100 d-flex align-items-center justify-content-center white-bg">
          <p>Pilih percakapan untuk memulai..</p>
        </div>
      </div>
    </div>
  </DashboardContent>
</template>

<style>
.chat-list-wrapper {
  width: 30%;
  border-right: 1px solid #e5e5e5;
}
.chat-detail-wrapper {
  width: 70%;
}
@media (max-width: 768px) {
  .chat-list-wrapper,
  .chat-detail-wrapper {
    width: 100% !important;
    border: none;
  }
  .mobile-hidden {
    display: none !important;
  }
}
</style>

<route lang="yaml">
name: chat
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  breadcrumb:
    - name: Chat
      route: null
</route>
