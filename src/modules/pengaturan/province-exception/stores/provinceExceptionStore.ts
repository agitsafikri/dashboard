import { defineStore, acceptHMRUpdate } from 'pinia';
import { getData, postData } from '~/apiConfig/method';
import { useAlertStore } from '~/stores/alertStore';

const prefix = 'master/province';

export const useProvinceExceptionStore = defineStore('provinceExceptionStore', {
  state: () => ({
    items: [] as any[],
    availableProvinces: [] as { name: string; value: number }[],
  }),

  actions: {
    async onGetBlocked(): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData('api_url', `${prefix}/blocked`);
        const data = response.data.data;
        this.items = Array.isArray(data) ? data : (data?.content ?? []);
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },

    async onGetAvailable(): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData('api_url', 'location/province');
        const data = response.data.data ?? [];
        this.availableProvinces = data.map((p: any) => ({ name: p.provinceName, value: p.id }));
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },

    async onBlock(ids: number[]): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await postData('api_url', `${prefix}/block`, ids);
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },

    async onUnblock(id: number): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await postData('api_url', `${prefix}/unblock`, [id]);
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
  import.meta.hot.accept(acceptHMRUpdate(useProvinceExceptionStore, import.meta.hot));
}
