const prefix = 'domain';
const alertStore = useAlertStore();
export const initDomain = () => ({
  id: null as string | null,
  domain: '',
  workspaceId: null,
});
export const initInfoDomain = () => ({
  domain: { type: 'info', message: '' },
  workspaceId: { type: 'info', message: '' },
});

export const useDomainStore = defineStore('domainStore', {
  state: () => {
    return {
      item: initDomain(),
      info: initInfoDomain(),
      items: [] as any[],
      availableDomains: [] as any[],
    };
  },
  actions: {
    resetInfo() {
      this.info = initInfoDomain();
    },
    async onIndex(params: any): Promise<any> {
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/list`,
          params
        );
        this.items = response.data.data.content;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    // async onDetail(id: string): Promise<any> {
    //   try {
    //     const response: any = await getData('api_url', `${prefix}/${id}`);
    //     this.item = response.data.data;
    //     alertStore.setAlert(response.data.message, 'success');
    //     return response.data;
    //   } catch (err: any) {
    //     alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
    //     return errorHelper(err);
    //   }
    // },
    async onStore(data: any): Promise<any> {
      try {
        const response: any = await postData(
          'api_url',
          `${prefix}/upsert`,
          data
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onDelete(id: string): Promise<any> {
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
    async onGetAvailableDomain(params: any): Promise<any> {
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/dropdown`,
          params
        );
        this.availableDomains = response.data.data.map((item: any) => {
          return {
            name: item.domain,
            value: item.id,
          };
        });

        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
  },
});
