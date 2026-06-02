import { acceptHMRUpdate, defineStore } from 'pinia';
import { errorHelper, postData } from '~/apiConfig/method';
const prefix = 'account';

const initUser = {
  nama: null,
  username: null,
  role: null,
  workspaces: [
    {
      id: null,
      namaWorkspace: null,
    },
  ],
  activeWorkspace: {
    id: null,
    namaWorkspace: null,
  },
};
export const loginModel = {
  username: '',
  password: '',
};
export const useAuthStore = defineStore('authStore', {
  state: (): any => ({
    user: {
      ...initUser,
    },
    token: null,
  }),

  getters: {
    getUser: (state) => state.user || {},
    isLoggedIn: (state) => !!state.token,
  },

  actions: {
    async login(data: any) {
      try {
        const response = await postData('api_url', `${prefix}/login`, data);
        const { nama, username, role, workspaces, token } = response.data.data;
        this.user = { nama, username, role, workspaces };
        this.token = token;
        this.setActiveWorkspace(this.user.workspaces[0]);

        return response.data;
      } catch (err: any) {
        return errorHelper(err);
      }
    },
    setActiveWorkspace(workspace: any) {
      this.user.activeWorkspace = workspace;
    },
    async logout() {
      try {
        this.user = { ...initUser };
        this.token = null;
        localStorage.removeItem('auth');
        localStorage.removeItem('sidebar');
        return { success: true, message: 'Berhasil keluar akun' };
      } catch (err: any) {
        return errorHelper(err);
      }
    },
  },
  persist: {
    key: 'auth',
    storage: window.localStorage,
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useAuthStore, import.meta.hot));
}
