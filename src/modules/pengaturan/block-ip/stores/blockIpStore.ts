import { defineStore, acceptHMRUpdate } from 'pinia';
import { getData, postData } from '~/apiConfig/method';
import { useAlertStore } from '~/stores/alertStore';

export const initBlockIp = () => ({
  id: null as any,
  ipAddress: '',
});

export const initInfoBlockIp = () => ({
  ipAddress: { type: 'info', message: '' },
});

const prefix = 'master/blocked-ip';

export const useBlockIpStore = defineStore('blockIpStore', {
  state: () => ({
    item: initBlockIp(),
    info: initInfoBlockIp(),
    items: [] as any[],
  }),

  actions: {
    resetItem() {
      this.item = initBlockIp();
    },

    resetInfo() {
      this.info = initInfoBlockIp();
    },

    resetAll() {
      this.$reset();
    },

    async onIndex(params: any): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData('api_url', `${prefix}`, params);
        const data = response.data.data;
        this.items = Array.isArray(data) ? data : (data?.content ?? []);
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

    async onDelete(id: any): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData('api_url', `${prefix}/delete`, { id });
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
  import.meta.hot.accept(acceptHMRUpdate(useBlockIpStore, import.meta.hot));
}
