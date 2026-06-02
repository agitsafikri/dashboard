import { defineStore, acceptHMRUpdate } from 'pinia';
import { getData, postData } from '~/apiConfig/method';
import { useAlertStore } from '~/stores/alertStore';

// ✅ State template – gunakan function supaya tidak share reference
export const initWhatsapp = () => ({
  id: null as string | null,
  nomorWhatsapp: '',
});

export const initInfoWhatsapp = () => ({
  nomorWhatsapp: { type: 'info', message: '' },
});

const prefix = 'whatsapp';

export const useWhatsappStore = defineStore('whatsappStore', {
  state: () => ({
    item: initWhatsapp(),
    info: initInfoWhatsapp(),
    items: [] as any[],
    availableWhatsapp: [] as any[],
  }),

  actions: {
    // ✅ Reset state item saja
    resetItem() {
      this.item = initWhatsapp();
    },

    // ✅ Reset info (nested object)
    resetInfo() {
      this.info = initInfoWhatsapp();
    },

    // ✅ Reset everything
    resetAll() {
      this.$reset();
    },

    async onIndex(params: any): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData('api_url', `${prefix}`, params);
        this.items = response.data.data.content;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },

    async onDetail(id: string): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData('api_url', `${prefix}/${id}`);
        this.item = response.data.data;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },

    async onStore(data: any): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await postData('api_url', `${prefix}`, data);
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },

    async onGetAvailableWhatsapp(): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData('api_url', `${prefix}/available`);
        this.availableWhatsapp = response.data.data.map((item: any) => {
          return {
            value: item.id,
            name: formatPhoneNumber(item.phoneNumber),
          };
        });
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },

    async onDelete(id: string): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await postData('api_url', `${prefix}/delete`, {
          id: id,
        });
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },

    async onConnect(id: string): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await postData('api_url', `${prefix}/connect`, {
          wabaId: id,
        });
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useWhatsappStore, import.meta.hot));
}
