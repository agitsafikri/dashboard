const prefix = 'gudang';
const alertStore = useAlertStore();
export const initGudang = () => ({
  id: null as string | null,
  namaGudang: '',
  alamat: '',
  idProvinsi: null,
  idKota: null,
  idKecamatan: null,
  provinsi: null as any,
  kota: null as any,
  kecamatan: null as any,
});
export const initInfoGudang = () => ({
  namaGudang: { type: 'info', message: '' },
  alamat: { type: 'info', message: '' },
  idProvinsi: { type: 'info', message: '' },
  idKota: { type: 'info', message: '' },
  idKecamatan: { type: 'info', message: '' },
});

export const useGudangStore = defineStore('gudangStore', {
  state: () => {
    return {
      item: initGudang(),
      info: initInfoGudang(),
      items: [] as any[],
    };
  },
  actions: {
    resetInfo() {
      this.info = initInfoGudang();
    },
    async onIndex(params: any): Promise<any> {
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
      try {
        const response: any = await postData('api_url', `${prefix}`, data);
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onDelete(id: string): Promise<any> {
      try {
        const response: any = await getData('api_url', `${prefix}/delete`, {
          id,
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
