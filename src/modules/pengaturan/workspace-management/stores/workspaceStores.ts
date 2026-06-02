const prefix = 'workspace';

export const initWorkspace = () => ({
  namaWorkspace: '',
  wabaId: '',
  idUsers: [] as any[],
  gudang: {
    namaGudang: '',
    alamat: '',
    idProvinsi: null,
    idKota: null,
    idKecamatan: null,
  },
});
export const initInfoWorkspace = () => ({
  namaWorkspace: { type: 'info', message: '' },
  wabaId: { type: 'info', message: '' },
  idUsers: { type: 'info', message: '' },
  gudang: {
    namaGudang: { type: 'info', message: '' },
    alamat: { type: 'info', message: '' },
    idProvinsi: { type: 'info', message: '' },
    idKota: { type: 'info', message: '' },
    idKecamatan: { type: 'info', message: '' },
  },
});

export const useWorkspaceStore = defineStore('workspaceStore', {
  state: () => {
    return {
      item: initWorkspace(),
      info: initInfoWorkspace(),
      items: [] as any[],
      availableWorkspaces: [] as any[],
      workspaceUsers: [] as any[],
      workspaceGudang: [] as any[],
      workspaceDomain: { id: null, domain: '' } as any,
    };
  },
  actions: {
    resetInfo() {
      this.info = initInfoWorkspace();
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
    async onList(): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData('api_url', `${prefix}/list`);
        this.availableWorkspaces = response.data.data.map((item: any) => ({
          name: item.namaWorkspace,
          value: item.id,
        }));
        alertStore.setAlert(response.data.message, 'success');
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
    async onUpdate(data: any): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await postData(
          'api_url',
          `${prefix}/update`,
          data
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onGetWorkspaceAccount(params: any): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/${params.workspaceId}/account`,
          params
        );
        this.workspaceUsers = response.data.data.content;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onStoreWorkspaceAccount(
      idWorkspace: string | number,
      data: any
    ): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await postData(
          'api_url',
          `${prefix}/${idWorkspace}/account`,
          data
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onDeleteWorkspaceAccount(
      idWorkspace: string | number,
      idAccount: string | number
    ): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/${idWorkspace}/account/remove`,
          { idAccount: idAccount }
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onGetWorkspaceDomain(idWorkspace: string | number): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/${idWorkspace}/domain`
        );
        this.workspaceDomain = response.data.data;
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onSetWorkspaceDomain(data: any): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await postData(
          'api_url',
          `${prefix}/domain`,
          data
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onGetDashboardMatrix(
      idWorkspace: string | number,
      params: any
    ): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/${idWorkspace}/dashboard-matrix`,
          params
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onGetDashboardPendapatan(
      idWorkspace: string | number,
      params: any
    ): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/${idWorkspace}/dashboard-pendapatan`,
          params
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onGetDashboardOrder(
      idWorkspace: string | number,
      params: any
    ): Promise<any> {
      const alertStore = useAlertStore();
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/${idWorkspace}/dashboard-order`,
          params
        );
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
  import.meta.hot.accept(acceptHMRUpdate(useWorkspaceStore, import.meta.hot));
}
