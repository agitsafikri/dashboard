import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { onUnmounted, watch } from 'vue';
import { useAuthStore } from '~/modules/auth/stores/authStore';
import { useOrderNotificationStore } from '~/modules/pesanan/stores/orderNotificationStore';
import { primeNotificationSound } from '~/modules/pesanan/utils/notificationSound';

const SOCKET_URL = import.meta.env.VITE_BASE_URL + 'ws';

/**
 * Notifikasi order masuk, lewat koneksi STOMP sendiri.
 *
 * **Sengaja tidak memakai koneksi Chat.** `useWebSocket.ts` memegang satu
 * client tingkat modul yang dibuat `connectGlobal()` dan dimatikan
 * `disconnect()` saat halaman `/chat` ditinggalkan. Dua hal membuatnya tidak
 * bisa dipakai bersama apa adanya:
 *
 * 1. `connectGlobal()` langsung `return` bila client-nya sudah aktif. Kalau
 *    notifikasi order menyalakannya lebih dulu dari layout, topic chat tidak
 *    akan pernah di-subscribe — Chat mati tanpa error.
 * 2. Keluar dari `/chat` memanggil `deactivate()`, yang akan ikut mematikan
 *    langganan order.
 *
 * Menyatukan keduanya butuh registry langganan dan pembalikan kepemilikan
 * koneksi ke layout; itu refactor tersendiri yang menyentuh realtime Chat
 * yang sedang berjalan. Harga dari pemisahan ini dua sesi SockJS per tab.
 *
 * Dipanggil sekali di layout dashboard, bukan di halaman `/pesanan`: badge
 * dan toast harus hidup di semua halaman.
 */
export const useOrderNotification = () => {
  const authStore = useAuthStore();
  const notificationStore = useOrderNotificationStore();

  let client: Client | null = null;
  let subscription: StompSubscription | null = null;
  let workspaceId = '';

  const dropSubscription = () => {
    if (!subscription) return;

    try {
      subscription.unsubscribe();
    } catch (e) {
      // koneksi sudah tertutup lebih dulu — tidak ada yang perlu dilepas
    }
    subscription = null;
  };

  const handleMessage = (message: { body?: string }) => {
    if (!message.body) return;

    try {
      const parsed = JSON.parse(message.body);

      // Topic ini baru mengirim ORDER_CREATED, tapi disaring supaya jenis
      // event yang ditambahkan nanti tidak diam-diam terhitung sebagai order.
      if (parsed?.type !== 'ORDER_CREATED') return;

      // `eventId` yang dipakai untuk de-duplikasi; `orderId` jadi cadangan
      // karena sama-sama unik per order.
      const key = String(parsed.eventId ?? parsed.data?.orderId ?? '');
      notificationStore.registerEvent(key);
    } catch (e) {
      console.warn('Notifikasi order: payload tidak dikenal', e);
    }
  };

  /**
   * Aman dipanggil berkali-kali. Dipanggil dari `onConnect` juga, karena
   * objek langganan ikut mati bersama koneksi lama setiap kali stompjs
   * menyambung ulang.
   */
  const subscribeTopic = () => {
    if (!client?.connected || !workspaceId || subscription) return;

    subscription = client.subscribe(
      `/topic/orders/${workspaceId}`,
      handleMessage
    );
  };

  const connect = () => {
    if (client) return;

    client = new Client({
      webSocketFactory: () => new SockJS(SOCKET_URL),
      // `/ws` belum memeriksa token. Dikirim sejak sekarang supaya tidak ada
      // yang perlu diubah saat backend mulai memeriksanya.
      connectHeaders: { Authorization: `Bearer ${authStore.token}` },
      reconnectDelay: 5000,

      onConnect: () => {
        subscription = null;
        subscribeTopic();
      },

      // Putusnya koneksi tidak dilaporkan ke user: stompjs menyambung ulang
      // sendiri, dan alert yang berulang tiap percobaan lebih mengganggu
      // daripada kehilangan beberapa notifikasi.
      onWebSocketClose: () => {
        subscription = null;
      },
      onStompError: (frame) => {
        console.warn('Notifikasi order: STOMP error', frame.headers?.message);
      },
    });

    client.activate();
  };

  const start = () => {
    // Dipanggil lebih dulu dan tanpa syarat: peramban menolak membunyikan
    // suara sebelum halaman pernah diklik, jadi audionya disiapkan sejak
    // interaksi pertama — bukan saat order pertama masuk, yang sudah telat.
    primeNotificationSound();

    workspaceId = String(authStore.user.activeWorkspace?.id ?? '');
    if (!workspaceId) return;

    connect();
  };

  const stop = () => {
    dropSubscription();

    if (client) {
      client.deactivate();
      client = null;
    }

    notificationStore.teardown();
  };

  /**
   * Ganti workspace tidak selalu memuat ulang halaman — Sidebar hanya
   * memanggil `location.reload()` kalau user kebetulan sedang di Beranda.
   * Dari halaman lain layout ini tetap ter-mount, jadi perpindahan topic
   * harus ditangani di sini.
   */
  watch(
    () => authStore.user.activeWorkspace?.id,
    (id) => {
      const next = String(id ?? '');
      if (next === workspaceId) return;

      dropSubscription();
      workspaceId = next;
      notificationStore.teardown();

      if (!next) return;
      if (client) subscribeTopic();
      else connect();
    }
  );

  onUnmounted(stop);

  return { start, stop };
};
