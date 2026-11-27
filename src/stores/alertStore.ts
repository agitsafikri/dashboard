import { defineStore } from 'pinia';

/** Lama alert tampil sebelum menutup sendiri. */
export const ALERT_DURATION_MS = 3000;

/**
 * Timer penutup, satu untuk seluruh aplikasi.
 *
 * Disimpan di luar state karena id timer bukan data yang perlu reaktif, dan
 * karena store ini singleton seumur aplikasi (SPA, bukan SSR) satu variabel
 * modul sudah cukup.
 *
 * Dulu setiap `setAlert()` memasang `setTimeout` baru tanpa membatalkan yang
 * lama, dan `Alert.vue` menambah satu lagi lewat `onUpdated`. Dua alert dalam
 * rentang 3 detik membuat timer milik alert pertama menutup alert kedua lebih
 * cepat dari semestinya. Jarang terasa selama alert hanya muncul sebagai
 * balasan klik, tapi notifikasi order datang kapan saja dan berbarengan
 * dengan alert lain.
 */
let hideTimer: ReturnType<typeof setTimeout> | null = null;

const clearHideTimer = () => {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
};

export const useAlertStore = defineStore('alert', {
  state: () => ({
    show: false,
    message: '',
    type: 'success',
  }),

  actions: {
    hideAlert() {
      clearHideTimer();
      this.show = false;
    },

    setAlert(message: string, type = 'success') {
      this.message = message;
      this.type = type;
      this.show = true;

      clearHideTimer();
      hideTimer = setTimeout(() => {
        hideTimer = null;
        this.show = false;
      }, ALERT_DURATION_MS);
    },

    /**
     * Pemberitahuan berprioritas rendah — dilewati, bukan diantrekan, bila
     * ada alert error yang sedang tampil.
     *
     * Aturannya tinggal di sini, bukan di pemanggil: begitu ada pemanggil
     * kedua, aturan prioritas yang disalin akan mulai berbeda-beda.
     *
     * @returns true bila alertnya benar-benar ditampilkan.
     */
    notify(message: string, type = 'info') {
      if (this.show && this.type === 'danger') return false;

      this.setAlert(message, type);
      return true;
    },
  },
});
