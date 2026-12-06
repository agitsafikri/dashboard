import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { onUnmounted, reactive, watch } from 'vue';
import { useAuthStore } from '~/modules/auth/stores/authStore';

const SOCKET_URL = import.meta.env.VITE_BASE_URL + 'ws';

export type WorkspaceAlertType =
  | 'WHATSAPP_CHANNEL_STATUS'
  | 'WHATSAPP_PROVIDER_CHANGED'
  | 'WHATSAPP_TEMPLATE_BINDING_INVALID';

export interface WorkspaceAlert {
  key: string;
  type: WorkspaceAlertType;
  level: 'danger' | 'warning' | 'info';
  message: string;
  /** tujuan tautan "Buka pengaturan" */
  link?: string;
}

/** State banner dipakai bersama (layout menulis, WorkspaceAlertBanner membaca). */
export const workspaceAlerts = reactive<{ items: WorkspaceAlert[] }>({
  items: [],
});

export const dismissWorkspaceAlert = (key: string) => {
  workspaceAlerts.items = workspaceAlerts.items.filter((a) => a.key !== key);
};

const PROVIDER_NAME: Record<string, string> = {
  GOWA: 'WhatsApp Gateway',
  EVERPRO: 'Everpro',
};

/** Ubah event WS menjadi banner; null bila tidak perlu ditampilkan. */
export const toAlert = (
  type: string,
  data: any,
  workspaceId: string
): WorkspaceAlert | null => {
  const link = `/pengaturan/workspace/${workspaceId}`;
  switch (type) {
    case 'WHATSAPP_CHANNEL_STATUS': {
      // Hanya status terputus yang jadi banner; status pulih menghapusnya.
      if (data?.status === 'CONNECTED') return null;
      return {
        key: 'WHATSAPP_CHANNEL_STATUS',
        type,
        level: 'danger',
        message: `Nomor WhatsApp Everpro terputus${
          data?.statusReason ? ` (${data.statusReason})` : ''
        }. Pesan keluar bisa gagal sampai tersambung kembali.`,
        link,
      };
    }
    case 'WHATSAPP_PROVIDER_CHANGED':
      return {
        key: `WHATSAPP_PROVIDER_CHANGED`,
        type,
        level: 'info',
        message: `Provider WhatsApp workspace diganti ke ${
          PROVIDER_NAME[data?.provider] ?? data?.provider ?? '-'
        }${data?.changedBy ? ` oleh ${data.changedBy}` : ''}.`,
      };
    case 'WHATSAPP_TEMPLATE_BINDING_INVALID':
      return {
        key: 'WHATSAPP_TEMPLATE_BINDING_INVALID',
        type,
        level: 'warning',
        message:
          'Ada template follow-up/konfirmasi Everpro yang tidak lagi valid. Periksa pengaturan template workspace.',
        link,
      };
    default:
      return null;
  }
};

/**
 * Langganan `/topic/workspace/{id}` di layout dashboard (Layar 7).
 * Client STOMP sendiri, alasannya sama dengan `useOrderNotification`
 * (koneksi Chat dimatikan saat keluar dari /chat).
 */
export const useWorkspaceEvents = () => {
  const authStore = useAuthStore();
  let client: Client | null = null;
  let subscription: StompSubscription | null = null;
  let workspaceId = '';

  const drop = () => {
    try {
      subscription?.unsubscribe();
    } catch (e) {
      // koneksi sudah tertutup
    }
    subscription = null;
  };

  const handleMessage = (message: { body?: string }) => {
    if (!message.body) return;
    try {
      const parsed = JSON.parse(message.body);
      const type = parsed?.type as string;
      const data = parsed?.data;
      if (!type?.startsWith('WHATSAPP_')) return;

      if (type === 'WHATSAPP_PROVIDER_CHANGED' && data?.provider) {
        authStore.setWorkspaceProvider(workspaceId, data.provider);
      }
      if (type === 'WHATSAPP_CHANNEL_STATUS' && data?.status === 'CONNECTED') {
        dismissWorkspaceAlert('WHATSAPP_CHANNEL_STATUS');
      }
      const alert = toAlert(type, data, workspaceId);
      if (alert) {
        workspaceAlerts.items = [
          ...workspaceAlerts.items.filter((a) => a.key !== alert.key),
          alert,
        ];
      }
      // Halaman yang terbuka (tab WhatsApp workspace) memuat ulang datanya.
      window.dispatchEvent(
        new CustomEvent('wa-workspace-event', {
          detail: { type, data: { ...data, workspaceId: data?.workspaceId ?? workspaceId } },
        })
      );
    } catch (e) {
      console.warn('Event workspace: payload tidak dikenal');
    }
  };

  const subscribeTopic = () => {
    if (!client?.connected || !workspaceId || subscription) return;
    subscription = client.subscribe(
      `/topic/workspace/${workspaceId}`,
      handleMessage
    );
  };

  const connect = () => {
    if (client) return;
    client = new Client({
      webSocketFactory: () => new SockJS(SOCKET_URL),
      connectHeaders: { Authorization: `Bearer ${authStore.token}` },
      reconnectDelay: 5000,
      onConnect: () => {
        subscription = null;
        subscribeTopic();
      },
      onWebSocketClose: () => {
        subscription = null;
      },
      onStompError: (frame) => {
        console.warn('Event workspace: STOMP error', frame.headers?.message);
      },
    });
    client.activate();
  };

  const start = () => {
    workspaceId = String(authStore.user.activeWorkspace?.id ?? '');
    if (!workspaceId) return;
    connect();
  };

  const stop = () => {
    drop();
    if (client) {
      client.deactivate();
      client = null;
    }
    workspaceAlerts.items = [];
  };

  watch(
    () => authStore.user.activeWorkspace?.id,
    (id) => {
      const next = String(id ?? '');
      if (next === workspaceId) return;
      drop();
      workspaceId = next;
      workspaceAlerts.items = [];
      if (!next) return;
      if (client) subscribeTopic();
      else connect();
    }
  );

  onUnmounted(stop);
  return { start, stop };
};
