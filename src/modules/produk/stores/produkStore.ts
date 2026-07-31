import { errorHelper, getData, postData } from '~/apiConfig/method';

const alertStore = useAlertStore();
const prefix = 'produk';

export const initProduk = () => ({
  id: null as string | null,
  idWorkspace: null,
  namaProduk: '',
  urlCheckout: '',
  gambarProduk: [] as string[],
  fileGambarProduk: [{}] as object[],
  poinFitur: [''] as string[],
  atributProduk: [
    {
      deskripsi: '',
      harga: '0',
      berat: 0,
    },
  ] as any[],
  pembayaran: [] as object[],
  idGudang: null,
  formConfig: [] as any[],
  ekstra: [] as any[],
  narasiTombol: '',
  testimoni: [
    {
      file: null,
      nama: '',
      pesan: '',
      urlGambar: '',
    },
  ] as any[],
  facebookPixelId: '',
  googleGtmId: '',
  embededCheckoutScript: '',
  embededPurchaseScript: '',
  // Setelan tampilan checkout — TDD produk-display-config §4.3
  hideFormLabel: false,
  hidePrice: false,
});
export const initInfoProduk = () => ({
  idProduk: { type: 'info', message: '' },
  namaProduk: { type: 'info', message: '' },
  urlCheckout: { type: 'info', message: '' },
  fileGambarProduk: {
    type: 'info',
    message:
      'Gunakan foto berukuran 1:1 untuk hasil terbaik. Format .jpg atau .png',
  },
  poinFitur: [{ type: 'info', message: '' }],
  atributProduk: { type: 'info', message: '' },
  itemAtributProduk: [
    {
      deskripsi: { type: 'info', message: '' },
      harga: { type: 'info', message: '' },
      berat: { type: 'info', message: '' },
    },
  ],
  pembayaran: [{ type: 'info', message: '' }],
  idGudang: { type: 'info', message: '' },
  formConfig: [
    {
      label: { type: '', message: '' },
      tipeField: { type: '', message: '' },
      placeholder: { type: '', message: '' },
    },
  ],
  ekstra: [{ type: 'info', message: '' }],
  narasiTombol: { type: 'info', message: '' },
  testimoni: [{ type: 'info', message: '' }],
  facebookPixelId: { type: 'info', message: '' },
  googleGtmId: { type: 'info', message: '' },
  embededCheckoutScript: { type: 'info', message: '' },
  embededPurchaseScript: { type: 'info', message: '' },
});

export const useProdukStore = defineStore('produkStore', {
  state: () => ({
    items: [] as any[],
    item: initProduk(),
    info: initInfoProduk(),
    availableProducts: [] as any[],
    availableAttributes: [] as any[],
    availablePayments: [] as any[],
  }),
  actions: {
    resetItem() {
      this.item = initProduk();
    },
    resetInfo() {
      this.info = initInfoProduk();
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
    async onList(workspaceId: string): Promise<any> {
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/list-dropdown`,
          { workspaceId }
        );
        this.availableProducts = response.data.data.map((item: any) => {
          return {
            value: item.id,
            name: item.namaProduk,
          };
        });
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
        // Produk lama dapat mengembalikan null / tidak mengembalikan atribut ini
        // sama sekali. Dinormalkan sekali di sini agar sisa kode tidak perlu
        // menangani null (TDD produk-display-config §4.3).
        this.item.hideFormLabel = response.data.data.hideFormLabel ?? false;
        this.item.hidePrice = response.data.data.hidePrice ?? false;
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
    async onDelete(ids: (string | number)[]): Promise<any> {
      try {
        const response: any = await postData(
          'api_url',
          `${prefix}/delete`,
          ids
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    /**
     * `data` adalah objek `{ url, name, size, file, type }` dari komponen unggah.
     * Dikirim apa adanya: dengan header `multipart/form-data`, axios mengubah
     * objek biasa menjadi FormData sehingga setiap key menjadi field tersendiri —
     * termasuk `file`, yang memang nama field yang diharapkan backend.
     * Jangan diganti menjadi File mentah: File dikirim sebagai body biner tanpa
     * boundary multipart dan akan ditolak server.
     */
    async onUploadProductFile(data: any) {
      try {
        const response: any = await uploadData(
          'api_url',
          'master/saktiform-media',
          data
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onGetProductAttribute(id: string): Promise<any> {
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/${id}/attribut`
        );
        this.availableAttributes = response.data.data.map((item: any) => {
          return {
            value: item.id,
            name: item.deskripsi,
            harga: item.harga,
          };
        });
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onGetProductPayment(id: string): Promise<any> {
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/${id}/pembayaran`
        );
        this.availablePayments = response.data.data.map((item: any) => {
          return {
            value: item,
            name: item,
          };
        });
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onCopyData(params: any): Promise<any> {
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/copy`,
          params
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    getImageUrl(url: string) {
      // return import.meta.env.VITE_BASE_URL + url.slice(1);
      return url;
    },
  },
});
