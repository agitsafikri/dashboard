import { appendUniqueById } from '~/functions/tableHelper';

import {
  useFollowupMock,
  mockResend,
  mockFollowup,
} from '~/modules/pengaturan/whatsapp-setting/followupMock';
import { errorMessageOf } from '~/modules/pengaturan/whatsapp-setting/followup';

const alertStore = useAlertStore();
const prefix = 'order';

// Menghapus pesanan dilakukan dengan mengubah statusnya menjadi DELETE.
const STATUS_HAPUS = 'DELETE';

/**
 * Body error dari endpoint export ikut diterima sebagai Blob karena
 * downloadFile memakai responseType 'blob', sehingga err.response.data.message
 * selalu undefined. Isinya dibaca sebagai teks dulu supaya pesan asli backend
 * yang tampil, bukan "Jaringan Bermasalah".
 */
const readErrorMessage = async (err: any) => {
  const data = err?.response?.data;

  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text())?.message;
    } catch {
      return null;
    }
  }

  return data?.message;
};

export const initPesananItem = () => {};

export const initPesananInfo = () => {};

export const usePesananStore = defineStore('pesananStore', {
  state: () => ({
    items: [] as Array<any>,
    item: initPesananItem(),
    info: initPesananInfo(),
    availableStatus: [] as Array<any>,
  }),
  getters: {
    /**
     * Daftar status untuk dropdown aksi (ubah status massal maupun per
     * baris, dan form ubah pesanan). Customer service tidak boleh menghapus
     * pesanan, jadi DELETE dibuang untuknya. Daftar filter tetap memakai
     * availableStatus penuh karena memfilter bersifat baca-saja.
     * Penegakan sebenarnya tetap tugas backend.
     */
    actionStatus(state): Array<any> {
      const authStore = useAuthStore();

      if (authStore.user.role !== 'CUSTOMER_SERVICE') {
        return state.availableStatus;
      }

      return state.availableStatus.filter(
        (status: any) => status.value !== STATUS_HAPUS
      );
    },
  },
  actions: {
    resetInfo() {
      this.info = initPesananInfo();
    },
    /**
     * @param append menyambung ke daftar yang sudah ada (gulir tanpa henti)
     *   alih-alih menggantinya.
     */
    async onIndex(params: any, append = false): Promise<any> {
      try {
        const response = await getData('api_url', `/${prefix}`, params);
        const content = response.data.data.content;

        this.items = append
          ? appendUniqueById(this.items, content)
          : content;

        /*
         * Penghitung order baru di-reset di sini, satu tempat untuk semua
         * jalur muat ulang (buka halaman, filter, cari, sort, mutasi,
         * tombol "Muat ulang" di banner) — supaya tidak ada jalur yang
         * terlewat.
         *
         * Dijaga `!append`: jalur gulir tanpa henti juga lewat sini, dan
         * memuat halaman berikutnya bukan berarti user sudah melihat order
         * barunya — order terbaru ada di puncak daftar, bukan di bawah.
         */
        if (!append) useOrderNotificationStore().reset();

        // Tanpa toast sukses: satu daftar kini bisa memanggil ini berkali-kali
        // sambil user menggulir, dan toastnya akan beruntun.
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        // Dikembalikan, bukan dibuang: pemanggil membaca response.success,
        // dan undefined di sana melempar TypeError saat jaringan gagal —
        // makin sering terjadi karena sekarang permintaannya banyak.
        return errorHelper(err);
      }
    },
    async onIndexAbandoned(params: any) {
      try {
        const response = await getData(
          'api_url',
          `/${prefix}/abandoned`,
          params
        );
        this.items = response.data.data.content;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onDetailAbandoned(id: string) {
      try {
        const response = await getData('api_url', `/${prefix}/abandoned/${id}`);
        this.item = response.data.data;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onDeleteAbandoned(data: any) {
      try {
        const response = await postData(
          'api_url',
          `${prefix}/abandoned/delete`,
          data
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onResendFollowup(id: string) {
      try {
        if (useFollowupMock()) {
          const followup = mockResend();
          alertStore.setAlert('Follow-up berhasil dikirim ulang', 'success');
          return { success: true, followup };
        }
        const response: any = await postData(
          'api_url',
          `/${prefix}/${id}/followup/resend`,
          {}
        );
        alertStore.setAlert(
          response.data?.message || 'Follow-up berhasil dikirim ulang',
          'success'
        );
        return { success: true, followup: response.data?.data };
      } catch (err: any) {
        const message = errorMessageOf(err);
        alertStore.setAlert(message, 'danger');
        return { success: false, message };
      }
    },
    async onDetail(id: string) {
      try {
        const response = await getData('api_url', `/${prefix}/${id}`);
        if (useFollowupMock() && response.data.data)
          response.data.data.followup = mockFollowup();
        this.item = response.data.data;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onStore(data: any) {
      try {
        const response = await postData('api_url', `/${prefix}/create`, data);
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onUpdate(data: any) {
      try {
        const response = await postData('api_url', `/${prefix}/update`, data);
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onUpdateBulk(data: any) {
      try {
        const response = await postData(
          'api_url',
          `/${prefix}/update-bulk`,
          data
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onExport(params: any) {
      try {
        const response = await downloadFile(
          'api_url',
          `/${prefix}/export`,
          params
        );
        return response.data;
      } catch (err: any) {
        const message = await readErrorMessage(err);
        alertStore.setAlert(message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onGetLogs(id: string) {
      try {
        const response = await getData('api_url', `/${prefix}/${id}/logs`);
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
    async onGetStatus() {
      try {
        const response = await getData('api_url', `/${prefix}/status`);
        alertStore.setAlert(response.data.message, 'success');
        this.availableStatus = response.data.data.map((item: any) => {
          return {
            name: item,
            value: item,
          };
        });
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
      }
    },
  },
});
