import { defineStore } from 'pinia';
import { getData, errorHelper, postData } from '~/apiConfig/method';
import { useAuthStore } from '~/modules/auth/stores/authStore';
import { useAlertStore } from '~/stores/alertStore';
import type { SendMessagePayload } from '~/modules/chat/types';
import { UPLOAD_CONCURRENCY } from '~/modules/chat/utils/attachment';
import {
  everproErrorCode,
  everproErrorExtra,
  everproErrorMessage,
} from '~/modules/pengaturan/whatsapp-everpro/errors';
import { describeSendError } from '~/modules/chat/sendTemplateLogic';

const prefix = 'conversation';

const mapToChatItem = (raw: any) => {
  const msgType = raw.lastMessageType || raw.messageType || raw.type || 'TEXT';
  let textContent = raw.lastMessage || raw.message || '';
  if (msgType !== 'TEXT') {
    textContent = textContent ? `[${msgType}] ${textContent}` : `[${msgType}]`;
  }

  return {
    // Payload mentah disimpan supaya pembaruan berikutnya bisa digabung
    // mentah-dengan-mentah. Menggabungkan hasil map dengan payload baru
    // membuat teks yang sudah berawalan "[IMAGE]" ikut diproses ulang.
    _raw: raw,
    id: raw.id,
    name: raw.contactName || raw.name || 'Tanpa Nama',
    phone: raw.contactPhone || raw.phone || '',
    message: textContent,
    time: raw.lastMessageTime
      ? formatChatTime(raw.lastMessageTime)
      : raw.time || '',
    status: raw.status ? raw.status.toLowerCase() : 'open',
    chatStatus: raw.chatStatus ? raw.chatStatus.toLowerCase() : 'open',
    unreadCount:
      raw.unreadMessageCount !== undefined
        ? raw.unreadMessageCount
        : raw.unreadCount || 0,
    history: [],
    labels: raw.labels || [],
  };
};

const formatChatTime = (dateTimeStr: string) => {
  if (!dateTimeStr) return "";

  const date = new Date(dateTimeStr.replace(" ", "T"));
  const now = new Date();

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (messageDate.getTime() === today.getTime()) {
    // hari ini -> jam:menit
    return date.toTimeString().slice(0, 5);
  }

  if (messageDate.getTime() === yesterday.getTime()) {
    return "Kemarin";
  }

  // selain itu -> tanggal
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export interface ChatQueryParams {
  isUnread?: boolean;
  agent?: string;
  startDate?: string;
  endDate?: string;
  statusOrder?: string;
  statusPesan?: string;
  jenisPembayaran?: string;
  keyword?: string;
  labelId?: number[];
}

export const useChatStore = defineStore('chatStore', {
  state: () => ({
    unassignedChats: [] as any[],
    assignedChats: [] as any[],
    activeFilters: {} as any,
    loading: false,
    paginationUnassigned: { page: 1, limit: 10, total: 0, totalPages: 0 },
    paginationAssigned: { page: 1, limit: 10, total: 0, totalPages: 0 },
  }),

  actions: {
    async fetchUnassignedChats(
      page = 1,
      limit = 10,
      filters: ChatQueryParams = {}
    ) {
      if (page === 1) this.loading = true;
      try {
        const authStore = useAuthStore();
        const workspaceId = authStore.user.activeWorkspace?.id;
        const { labelId, ...restFilters } = filters;
        const params = { workspaceId, page, limit, ...restFilters };

        Object.keys(params).forEach((key) => {
          if (
            (params as any)[key] === '' ||
            (params as any)[key] === null ||
            (params as any)[key] === undefined
          ) {
            delete (params as any)[key];
          }
        });

        const { workspaceId: _w, page: _p, limit: _l, ...pureFilters } = params;
        const hasLabelFilter = Array.isArray(labelId) && labelId.length > 0;
        this.activeFilters = hasLabelFilter
          ? { ...pureFilters, labelId }
          : pureFilters;

        // labelId repeatable (labelId=1&labelId=2) — diserialisasi manual (lokal)
        let url = `${prefix}/unassigned`;
        if (hasLabelFilter) {
          url += `?${labelId!
            .map((id) => `labelId=${encodeURIComponent(id)}`)
            .join('&')}`;
        }

        const response = await getData('api_url', url, params);

        if (response.data.success) {
          const content = response.data.data.content;
          const mappedContent = content.map(mapToChatItem);

          if (page === 1) {
            this.unassignedChats = mappedContent;
          } else {
            const existingIds = new Set(
              this.unassignedChats.map((c: any) => String(c.id))
            );
            const uniqueContent = mappedContent.filter(
              (c: any) => !existingIds.has(String(c.id))
            );

            this.unassignedChats.push(...uniqueContent);
          }

          this.paginationUnassigned = {
            page: response.data.data.pageable.pageNumber + 1,
            limit: response.data.data.pageable.pageSize,
            total: response.data.data.totalElements,
            totalPages: response.data.data.totalPages,
          };
        }
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      } finally {
        if (page === 1) this.loading = false;
      }
    },

    async fetchAssignedChats(
      page = 1,
      limit = 10,
      filters: ChatQueryParams = {}
    ) {
      if (page === 1) this.loading = true;
      try {
        const authStore = useAuthStore();
        const workspaceId = authStore.user.activeWorkspace?.id;
        const { labelId, ...restFilters } = filters;
        const params = { workspaceId, page, limit, ...restFilters };

        Object.keys(params).forEach((key) => {
          if (
            (params as any)[key] === '' ||
            (params as any)[key] === null ||
            (params as any)[key] === undefined
          ) {
            delete (params as any)[key];
          }
        });

        const { workspaceId: _w, page: _p, limit: _l, ...pureFilters } = params;
        const hasLabelFilter = Array.isArray(labelId) && labelId.length > 0;
        this.activeFilters = hasLabelFilter
          ? { ...pureFilters, labelId }
          : pureFilters;

        // labelId repeatable (labelId=1&labelId=2) — diserialisasi manual (lokal)
        let url = `${prefix}/assigned`;
        if (hasLabelFilter) {
          url += `?${labelId!
            .map((id) => `labelId=${encodeURIComponent(id)}`)
            .join('&')}`;
        }

        const response = await getData('api_url', url, params);

        if (response.data.success) {
          const content = response.data.data.content;
          const mappedContent = content.map(mapToChatItem);

          if (page === 1) {
            this.assignedChats = mappedContent;
          } else {
            const existingIds = new Set(
              this.assignedChats.map((c: any) => String(c.id))
            );
            const uniqueContent = mappedContent.filter(
              (c: any) => !existingIds.has(String(c.id))
            );

            this.assignedChats.push(...uniqueContent);
          }

          this.paginationAssigned = {
            page: response.data.data.pageable.pageNumber + 1,
            limit: response.data.data.pageable.pageSize,
            total: response.data.data.totalElements,
            totalPages: response.data.data.totalPages,
          };
        }
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      } finally {
        if (page === 1) this.loading = false;
      }
    },

    async fetchChatMessages(
      conversationId: string,
      page = 1,
      limit = 10,
      keyword?: string
    ) {
      try {
        const params = {
          conversationId: conversationId,
          page,
          limit,
          keyword,
        };

        const response = await getData('api_url', `${prefix}/message`, params);

        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async sendMessage(payload: SendMessagePayload) {
      try {
        const response = await postData('api_url', `/send-message`, payload);

        // { success, message, data: SendMessageResult | null }
        return response.data;
      } catch (err: any) {
        // toast ditangani pemanggil agar tidak dobel dengan pesan halaman
        const code = everproErrorCode(err);
        if (code === 'WINDOW_CLOSED') {
          return { success: false, message: everproErrorMessage(err), code };
        }
        return errorHelper(err);
      }
    },

    /** Kirim template Everpro dari inbox. Tanpa `parameters`: server menyelesaikan nilai dari pemetaan (spec §5.3). */
    async sendTemplate(payload: {
      conversationId: string;
      everproTemplateId: string;
    }) {
      try {
        const response = await postData('api_url', `/chat/send-template`, payload);
        return response.data;
      } catch (err: any) {
        const code = everproErrorCode(err);
        return {
          success: false,
          message: describeSendError(
            code,
            everproErrorMessage(err),
            everproErrorExtra(err)
          ),
          code,
        };
      }
    },

    /** Pratinjau teks terender (spec §5.3). Error dipetakan seperti sendTemplate. */
    async previewSendTemplate(conversationId: string, everproTemplateId: string) {
      try {
        const response = await getData('api_url', `/chat/send-template/preview`, {
          conversationId,
          everproTemplateId,
        });
        return { success: true, data: response.data?.data as any };
      } catch (err: any) {
        const code = everproErrorCode(err);
        return {
          success: false,
          message: describeSendError(
            code,
            everproErrorMessage(err),
            everproErrorExtra(err)
          ),
          code,
        };
      }
    },

    async takeoverChat(conversationId: string) {
      try {
        const params = {
          conversationId: conversationId,
        };

        const response = await getData('api_url', `${prefix}/takeover`, params);

        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async quickChat(page = 1, limit = 10, search = '') {
      try {
        const authStore = useAuthStore();
        const workspaceId = authStore.user.activeWorkspace?.id;
        const params: any = {
          workspaceId: workspaceId,
          page: page,
          limit: limit,
        };
        if (search) params.search = search;

        const response = await getData('api_url', `/template`, params);

        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async generateQuickChatMessage(payload: {
      conversationId: string;
      templateId: string;
    }) {
      try {
        const body = {
          conversationId: payload.conversationId,
          templateId: payload.templateId,
        };

        const response = await postData(
          'api_url',
          '/conversation/quick-chat',
          body
        );
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async fetchConversationOrders(conversationId: string) {
      try {
        const params = { conversationId };
        const response = await getData(
          'api_url',
          `/conversation/order`,
          params
        );
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async handleWebSocketEvent(event: {
      type: string;
      data: any;
      topicSource: string;
    }) {
      const { type, data, topicSource } = event;

      const isAssigned = topicSource === 'assigned';
      const targetList = isAssigned ? this.assignedChats : this.unassignedChats;

      if (!targetList) return;

      const isFiltering = Object.keys(this.activeFilters).length > 0;

      switch (type) {
        case 'CONVERSATION_CREATED': {
          if (isFiltering) return;

          const newChat = mapToChatItem({
            ...data,
            unreadMessageCount:
              data.unreadMessageCount !== undefined
                ? data.unreadMessageCount
                : 1,
          });

          if (isAssigned) {
            this.assignedChats.unshift(newChat as any);
          } else {
            this.unassignedChats.unshift(newChat as any);
          }
          break;
        }

        case 'CONVERSATION_UPDATED': {
          const chatIndex = targetList.findIndex(
            (c) => String(c.id) === String(data.id)
          );

          if (chatIndex !== -1) {
            const existing = targetList[chatIndex];
            const currentUnread = existing.unreadCount || 0;
            const updatedChat = mapToChatItem({
              ...(existing._raw || {}),
              ...data,
            });

            if (data.unreadMessageCount === undefined) {
              updatedChat.unreadCount = currentUnread + 1;
            }

            // Objek yang sama dipertahankan, bukan diganti: halaman
            // menyimpan field runtime di sini (isDetailLoaded,
            // cachedOrders, handledBy, selectedOrder) dan selectedChat
            // menunjuk objek ini. Mengganti objeknya membuat percakapan
            // yang terbuka terlepas dari entri daftarnya, dan history
            // ikut terhapus karena mapToChatItem selalu mengembalikan [].
            const { history, ...withoutHistory } = updatedChat;
            Object.assign(existing, withoutHistory);

            targetList.splice(chatIndex, 1);

            if (isAssigned) {
              this.assignedChats.unshift(existing);
            } else {
              this.unassignedChats.unshift(existing);
            }
          } else {
            if (!isFiltering) {
              const newChat = mapToChatItem(data);
              targetList.unshift(newChat);
            }
          }
          break;
        }

        case 'CONVERSATION_REMOVED': {
          const idToRemove = data.conversationId || data.id;

          if (isAssigned) {
            this.assignedChats = this.assignedChats.filter(
              (c) => String(c.id) !== String(idToRemove)
            );
          } else {
            this.unassignedChats = this.unassignedChats.filter(
              (c) => String(c.id) !== String(idToRemove)
            );
          }
          break;
        }
      }
    },

    patchChatLabels(conversationId: string | number, labels: any[]) {
      const patch = (arr: any[]) => {
        const it = arr.find((c) => String(c.id) === String(conversationId));
        if (it) it.labels = labels;
      };
      patch(this.assignedChats);
      patch(this.unassignedChats);
    },

    async selectOrder(payload: { conversationId: string; orderId: string }) {
      try {
        const body = {
          conversationId: payload.conversationId,
          orderId: payload.orderId,
        };
        const response = await postData(
          'api_url',
          '/conversation/select-order',
          body
        );
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async fetchConversationDetail(conversationId: string) {
      try {
        const params = { conversationId };
        const response = await getData(
          'api_url',
          '/conversation/detail',
          params
        );
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async fetchAgents(workspaceId: string) {
      try {
        const params = { workspaceId };
        const response = await getData('api_url', '/agent', params);
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async fetchOrderStatus() {
      try {
        const response = await getData('api_url', '/order/status');
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async fetchChatStatus() {
      try {
        const response = await getData('api_url', '/chat/status');
        return response.data;
      } catch (err: any) {
        useAlertStore().setAlert(
          err.response?.data?.message || 'Jaringan Bermasalah',
          'danger'
        );
        return errorHelper(err);
      }
    },

    async uploadChatFile(file: File) {
      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await postData(
          'api_url',
          `master/upload-file`,
          formData,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        return response.data;
      } catch (err: any) {
        // toast ditangani pemanggil (upload banyak file = banyak error).
        // 413 datang dari batas multipart server dan badannya sering HTML,
        // bukan JSON, sehingga errorHelper hanya menghasilkan "Jaringan
        // Bermasalah" — tidak berguna untuk berkas yang kebesaran.
        const fallback =
          err?.response?.status === 413
            ? `${file.name} melebihi batas ukuran yang diterima server`
            : 'Gagal mengunggah file';

        return {
          success: false,
          message: err?.response?.data?.message || fallback,
        };
      }
    },

    /**
     * Upload beberapa file dengan konkurensi terbatas.
     * Urutan `urls` sama dengan urutan `files`; yang gagal bernilai null.
     */
    async uploadChatFiles(files: File[], concurrency = UPLOAD_CONCURRENCY) {
      const urls: (string | null)[] = new Array(files.length).fill(null);
      let cursor = 0;
      // Alasan kegagalan pertama dibawa keluar: "2 file gagal diunggah"
      // saja tidak memberi tahu apa yang harus diperbaiki.
      let firstError = "";

      const worker = async () => {
        while (cursor < files.length) {
          const index = cursor++;
          const res = await this.uploadChatFile(files[index]);
          urls[index] = res?.success && res.data ? (res.data as string) : null;

          if (!urls[index] && !firstError && res?.message) {
            firstError = res.message;
          }
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(concurrency, files.length) }, worker)
      );

      return {
        urls,
        failedCount: urls.filter((u) => u === null).length,
        firstError,
      };
    },
  },
});
