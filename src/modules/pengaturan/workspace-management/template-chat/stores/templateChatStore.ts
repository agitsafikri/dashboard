import type { TemplateMediaItem } from '../types';

const prefix = 'template';
const alertStore = useAlertStore();
export const initTemplateChat = () => ({
  id: null as string | null,
  idWorkspace: null,
  namaTemplate: '',
  content: '',
  mediaLink: null as string | null,
  mediaLinks: [] as string[],
  // state form saja, tidak ikut dikirim ke backend
  fileMedia: [] as TemplateMediaItem[],
});
export const initInfoTemplateChat = () => ({
  namaTemplate: { type: 'info', message: '' },
  content: { type: 'info', message: '' },
  fileMedia: { type: 'info', message: '' },
});

/** Response lama (tanpa mediaLinks) tetap didukung. */
export const toMediaLinks = (data: {
  mediaLinks?: string[] | null;
  mediaLink?: string | null;
}): string[] =>
  data?.mediaLinks?.length ? data.mediaLinks : data?.mediaLink ? [data.mediaLink] : [];

export const useTemplateChatStore = defineStore('templateChatStore', {
  state: () => {
    return {
      item: initTemplateChat(),
      info: initInfoTemplateChat(),
      items: [] as any[],
      variables: [] as any[],
    };
  },
  actions: {
    resetInfo() {
      this.info = initInfoTemplateChat();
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
        const data = response.data.data;
        this.item = {
          ...initTemplateChat(),
          ...data,
          fileMedia: toMediaLinks(data).map((url) => ({
            url,
            file: null,
            type: 'image/*',
          })),
        };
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
          id: id,
        });
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onUploadMedia(file: any): Promise<any> {
      try {
        const formData = new FormData();
        formData.append('file', file);
        // gambar template disimpan di product bucket (sama dengan gambar produk);
        // backend menyalinnya ke bucket chat saat pesan dikirim
        const response: any = await uploadData(
          'api_url',
          'master/saktiform-media',
          formData
        );
        // tanpa toast sukses: satu simpan bisa mengunggah sampai 10 gambar
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onGetTemplateVariable(): Promise<any> {
      try {
        const response: any = await getData('api_url', `${prefix}/variable`);
        this.variables = response.data.data.map((item: any) => {
          return {
            name: item.field,
            value: item.placeholder,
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
