import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuthStore } from '~/modules/auth/stores/authStore';

const SOCKET_URL = import.meta.env.VITE_BASE_URL + 'ws';

type ChatroomHandler = (event: { type: string; data: any }) => void;

let stompClient: Client | null = null;

/**
 * Langganan chatroom yang sedang diinginkan halaman, terpisah dari objek
 * langganan STOMP-nya. Dipisah karena dua alasan:
 *
 * 1. `client.subscribe()` melempar bila koneksi belum benar-benar terbuka.
 *    `client.active` sudah bernilai true sejak `activate()` dipanggil, jadi
 *    menjaganya dengan `active` tidak cukup — yang benar `connected`.
 * 2. stompjs menyambung ulang sendiri (`reconnectDelay`), dan `onConnect`
 *    yang baru tidak tahu langganan apa yang tadi aktif. Tanpa catatan ini,
 *    percakapan yang sedang dibuka berhenti menerima pesan selamanya setelah
 *    satu kedipan jaringan.
 */
let desiredChatroom: {
  conversationId: string;
  handler: ChatroomHandler;
} | null = null;
let chatroomSubscription: StompSubscription | null = null;

const handleIncomingMessage = (
  message: any,
  source: string,
  callback: Function
) => {
  if (message.body) {
    try {
      const parsed = JSON.parse(message.body);
      let contentData = parsed.data;

      if (typeof contentData === 'string') {
        try {
          contentData = JSON.parse(contentData);
        } catch (e) {}
      }

      callback({
        type: parsed.type,
        data: contentData,
        topicSource: source,
      });
    } catch (e) {
      console.error('Error parsing global socket:', e);
    }
  }
};

/**
 * Memasang langganan chatroom bila koneksinya sudah siap. Aman dipanggil
 * berkali-kali: dipanggil saat halaman memilih percakapan, dan dipanggil lagi
 * dari `onConnect` setiap kali koneksi (termasuk hasil reconnect) terbuka.
 */
const applyChatroomSubscription = () => {
  if (!desiredChatroom || !stompClient?.connected) return;
  if (chatroomSubscription) return;

  const { conversationId, handler } = desiredChatroom;

  chatroomSubscription = stompClient.subscribe(
    `/topic/chatroom/${conversationId}`,
    (message) => {
      if (!message.body) return;

      try {
        const parsed = JSON.parse(message.body);
        let msgData = parsed.data ?? parsed;

        if (typeof msgData === 'string') {
          try {
            msgData = JSON.parse(msgData);
          } catch (e) {}
        }

        handler({
          type: parsed.type || 'NEW_MESSAGE',
          data: msgData,
        });
      } catch (e) {
        console.error('Error parsing chatroom socket:', e);
      }
    }
  );
};

const dropChatroomSubscription = () => {
  if (chatroomSubscription) {
    try {
      chatroomSubscription.unsubscribe();
    } catch (e) {
      // koneksi sudah tertutup lebih dulu — tidak ada yang perlu dilepas
    }
    chatroomSubscription = null;
  }
};

export const useWebSocket = () => {
  const authStore = useAuthStore();

  const connectGlobal = (
    workspaceId: string,
    onGlobalEvent: (event: {
      type: string;
      data: any;
      topicSource: string;
    }) => void
  ) => {
    if (stompClient && stompClient.active) return;

    stompClient = new Client({
      webSocketFactory: () => new SockJS(SOCKET_URL),
      connectHeaders: { Authorization: `Bearer ${authStore.token}` },
      reconnectDelay: 5000,

      onConnect: () => {
        const unassignedTopic = `/topic/conversations/unassigned/${workspaceId}`;
        stompClient?.subscribe(unassignedTopic, (message) => {
          handleIncomingMessage(message, 'unassigned', onGlobalEvent);
        });

        const assignedTopic = `/topic/conversations/assigned/${workspaceId}`;
        stompClient?.subscribe(assignedTopic, (message) => {
          handleIncomingMessage(message, 'assigned', onGlobalEvent);
        });

        // Objek langganan lama ikut mati bersama koneksi lama, jadi dibuang
        // dulu sebelum dipasang ulang di koneksi yang baru.
        chatroomSubscription = null;
        applyChatroomSubscription();
      },
    });

    stompClient.activate();
  };

  /**
   * Mengikuti satu chatroom. Boleh dipanggil sebelum koneksi siap: langganannya
   * dicatat dan dipasang begitu `onConnect` berjalan. Mengembalikan handle
   * dengan `unsubscribe()`, bukan objek STOMP, supaya pemanggil tidak perlu
   * tahu apakah langganannya sudah benar-benar terpasang.
   */
  const subscribeToChat = (
    conversationId: string,
    onMessageReceived: ChatroomHandler
  ): { unsubscribe: () => void } => {
    unsubscribeFromChat();

    desiredChatroom = { conversationId, handler: onMessageReceived };
    applyChatroomSubscription();

    return { unsubscribe: unsubscribeFromChat };
  };

  const unsubscribeFromChat = () => {
    desiredChatroom = null;
    dropChatroomSubscription();
  };

  const disconnect = () => {
    desiredChatroom = null;
    dropChatroomSubscription();

    if (stompClient) {
      stompClient.deactivate();
      stompClient = null;
    }
  };

  return { connectGlobal, subscribeToChat, unsubscribeFromChat, disconnect };
};
