import { defineStore } from 'pinia';
import { playNotificationSound } from '~/modules/pesanan/utils/notificationSound';

/** Jeda minimal antar-pemberitahuan. Diangkat jadi konstanta supaya mudah diubah. */
export const TOAST_COOLDOWN_MS = 10_000;

/** Di atas angka ini badge menulis "99+". */
const MAX_BADGE_COUNT = 99;

/**
 * Batas ingatan de-duplikasi. Tanpa batas, `seenEventIds` tumbuh terus di tab
 * yang dibuka seharian tanpa pernah membuka daftar pesanan. Nilainya jauh di
 * atas jumlah event yang mungkin terkirim ulang dalam satu kedipan koneksi.
 */
const MAX_SEEN_EVENTS = 500;

/**
 * Preferensi suara disimpan di localStorage, bukan di state saja: ia milik
 * perangkat dan harus bertahan setelah reload. Penghitungnya sendiri tidak
 * disimpan — itu memang hanya untuk sesi berjalan.
 */
const SOUND_STORAGE_KEY = 'orderNotificationSound';

const readSoundPreference = () => {
  try {
    return localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
  } catch (e) {
    // mode privat atau penyimpanan diblokir — anggap menyala
    return true;
  }
};

/**
 * Timer cooldown. Di luar state karena id timer tidak perlu reaktif, dan
 * keberadaannya sekaligus menjadi penanda "sedang dalam jeda".
 */
let cooldownTimer: ReturnType<typeof setTimeout> | null = null;

const clearCooldown = () => {
  if (cooldownTimer) {
    clearTimeout(cooldownTimer);
    cooldownTimer = null;
  }
};

export const useOrderNotificationStore = defineStore('orderNotification', {
  state: () => ({
    newOrderCount: 0,
    /** eventId yang sudah pernah dihitung, untuk menolak kiriman ganda. */
    seenEventIds: new Set<string>(),
    /** Order yang masuk selama cooldown, dirangkum jadi satu toast nanti. */
    pendingToastCount: 0,
    isSoundEnabled: readSoundPreference(),
  }),

  getters: {
    hasNewOrders: (state) => state.newOrderCount > 0,

    badgeLabel: (state) =>
      state.newOrderCount > MAX_BADGE_COUNT
        ? `${MAX_BADGE_COUNT}+`
        : String(state.newOrderCount),
  },

  actions: {
    /**
     * Mencatat satu event ORDER_CREATED.
     *
     * @param key pengenal unik event — `eventId`, atau `data.orderId` bila
     *   event lama tidak membawanya. Keduanya UUID per order.
     */
    registerEvent(key: string) {
      if (!key || this.seenEventIds.has(key)) return;

      this.seenEventIds.add(key);
      if (this.seenEventIds.size > MAX_SEEN_EVENTS) {
        // Set menjaga urutan penyisipan, jadi yang pertama keluar yang tertua.
        const oldest = this.seenEventIds.values().next().value;
        if (oldest !== undefined) this.seenEventIds.delete(oldest);
      }

      this.newOrderCount += 1;
      this.announce();
    },

    /**
     * Pemberitahuan sesaat — suara dan toast. Keduanya boleh dilewati tanpa
     * memengaruhi penghitung; badge dan banner yang memegang angka sebenarnya.
     */
    announce() {
      if (cooldownTimer) {
        /*
         * Masih dalam jeda. Toast dirangkum jadi satu nanti; suaranya tidak
         * diantrekan sama sekali — satu bunyi per jeda sudah cukup sebagai
         * penanda, dan sepuluh order berturut-turut tidak boleh berbunyi
         * sepuluh kali.
         *
         * Saat tab tersembunyi pun tidak diantrekan, supaya tidak ada
         * tumpukan toast yang menyambut user begitu ia kembali.
         */
        if (document.visibilityState !== 'hidden') this.pendingToastCount += 1;
        return;
      }

      this.emitNotification('Order baru masuk');
      this.startCooldown();
    },

    emitNotification(message: string) {
      /*
       * Suara berbunyi tanpa memandang tab sedang terlihat atau tidak —
       * justru saat user berada di tab lain itulah suara paling berguna.
       * Sengaja tidak di-await: bunyi yang gagal tidak boleh menahan
       * pemberitahuan lainnya.
       */
      if (this.isSoundEnabled) playNotificationSound();

      // Toast dilewati saat tab tersembunyi; suaranya tetap berbunyi.
      if (document.visibilityState === 'hidden') return;

      useAlertStore().notify(message, 'info');
    },

    startCooldown() {
      clearCooldown();

      cooldownTimer = setTimeout(() => {
        cooldownTimer = null;
        if (this.pendingToastCount === 0) return;

        const total = this.pendingToastCount;
        this.pendingToastCount = 0;
        this.emitNotification(`${total} order baru masuk`);
        this.startCooldown();
      }, TOAST_COOLDOWN_MS);
    },

    /**
     * Menyalakan atau mematikan suara. Belum ada sakelarnya di UI; action ini
     * tinggal dipasang ke sebuah SwitchButton kalau nanti diperlukan.
     */
    setSoundEnabled(enabled: boolean) {
      this.isSoundEnabled = enabled;

      try {
        localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
      } catch (e) {
        // penyimpanan diblokir — preferensinya berlaku untuk sesi ini saja
      }
    },

    /**
     * Dipanggil setiap kali daftar pesanan berhasil dibaca dari awal. Toast
     * ringkasan yang tertunda ikut dibatalkan: ordernya sudah terlihat di
     * daftar, jadi memberitahukannya lagi hanya mengganggu.
     */
    reset() {
      this.newOrderCount = 0;
      this.seenEventIds.clear();
      this.pendingToastCount = 0;
    },

    /** Reset sekaligus menghentikan cooldown — untuk ganti workspace dan keluar layout. */
    teardown() {
      clearCooldown();
      this.reset();
    },
  },
});
