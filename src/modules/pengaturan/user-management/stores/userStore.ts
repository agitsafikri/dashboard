import { defineStore } from 'pinia';

const alertStore = useAlertStore();
const prefix = 'account';

export const initUser = () => ({
  nama: null,
  username: null,
  password: null,
  confirmPassword: null,
  role: null,
  idWorkspaces: [] as any[],
});
export const initInfoUser = () => ({
  nama: { type: 'info', message: '' },
  username: { type: 'info', message: '' },
  password: { type: 'info', message: '' },
  confirmPassword: { type: 'info', message: '' },
  role: { type: 'info', message: '' },
  idWorkspaces: { type: 'info', message: '' },
});
export const useUserStore = defineStore('userStore', {
  state: (): any => ({
    item: initUser(),
    info: initInfoUser(),
    items: [] as any[],
    availableRoles: [] as any[],
    availableUsers: [] as any[],
  }),

  getters: {
    getUser: (state) => state.user || {},
    isLoggedIn: (state) => !!state.token,
  },

  actions: {
    resetItem() {
      this.item = initUser();
    },
    resetInfo() {
      this.info = initInfoUser();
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
    async onDetail(id: string | number): Promise<any> {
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
    async getRoles(): Promise<any> {
      try {
        const response: any = await getData('api_url', `${prefix}/role`);

        this.availableRoles = response.data.data.map((item: any) => ({
          value: item,
          name: convertSentenceCase(removeSnakeCase(item)),
        }));
      } catch (err: any) {
        return errorHelper(err);
      }
    },
    async getAvailableUsers(): Promise<any> {
      try {
        const response: any = await getData('api_url', `${prefix}/list`);
        this.availableUsers = response.data.data.map((item: any) => ({
          name: item.name,
          value: item.id,
        }));
      } catch (err: any) {
        return errorHelper(err);
      }
    },
    async onDelete(id: string | number): Promise<any> {
      try {
        const response: any = await postData('api_url', `${prefix}/delete`, {
          id,
        });
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onDeleteBulk(ids: (string | number)[]): Promise<any> {
      try {
        const response: any = await postData(
          'api_url',
          `${prefix}/delete-bulk`,
          ids
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message || 'Jaringan Bermasalah', 'danger');
        return errorHelper(err);
      }
    },
    async onResetPassword(data: any): Promise<any> {
      try {
        const response: any = await postData(
          'api_url',
          `${prefix}/reset-password`,
          data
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
