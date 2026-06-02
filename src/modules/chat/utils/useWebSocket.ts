import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuthStore } from '~/modules/auth/stores/authStore';

const SOCKET_URL = import.meta.env.VITE_BASE_URL + 'ws';

let stompClient: Client | null = null;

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
      },
    });

    stompClient.activate();
  };

  const subscribeToChat = (
    conversationId: string,
    onMessageReceived: (event: { type: string; data: any }) => void
  ): StompSubscription | null => {
    if (!stompClient || !stompClient.active) return null;

    const topic = `/topic/chatroom/${conversationId}`;

    return stompClient.subscribe(topic, (message) => {
      if (message.body) {
        try {
          const parsed = JSON.parse(message.body);
          const msgData = parsed.data || parsed;

          onMessageReceived({
            type: parsed.type || 'NEW_MESSAGE',
            data: msgData,
          });
        } catch (e) {
          console.error('Error parsing chatroom socket:', e);
        }
      }
    });
  };

  const disconnect = () => {
    if (stompClient) {
      stompClient.deactivate();
      stompClient = null;
    }
  };

  return { connectGlobal, subscribeToChat, disconnect };
};
