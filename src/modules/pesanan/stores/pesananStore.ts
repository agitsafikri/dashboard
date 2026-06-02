const alertStore = useAlertStore();
const prefix = 'order';

export const initPesananItem = () => {};

export const initPesananInfo = () => {};

export const usePesananStore = defineStore('pesananStore', {
  state: () => ({
    items: [] as Array<any>,
    item: initPesananItem(),
    info: initPesananInfo(),
    availableStatus: [] as Array<any>,
  }),
  actions: {
    resetInfo() {
      this.info = initPesananInfo();
    },
    async onIndex(params: any): Promise<any> {
      try {
        const response = await getData('api_url', `/${prefix}`, params);
        this.items = response.data.data.content;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        errorHelper(err);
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
    async onDetail(id: string) {
      try {
        const response = await getData('api_url', `/${prefix}/${id}`);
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
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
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
