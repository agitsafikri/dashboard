const prefix = 'template';
const alertStore = useAlertStore();
export const initTemplateChat = () => ({
  id: null as string | null,
  idWorkspace: null,
  namaTemplate: '',
  content: '',
  mediaLink: null as string | null,
});
export const initInfoTemplateChat = () => ({
  namaTemplate: { type: 'info', message: '' },
  content: { type: 'info', message: '' },
});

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
        const response: any = await uploadData('api_url', 'master/saktiform-media', formData);
        alertStore.setAlert(response.data.message, 'success');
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
