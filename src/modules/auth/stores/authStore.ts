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
    /** Update provider WA realtime (WS WHATSAPP_PROVIDER_CHANGED / switch manual). */
    setWorkspaceProvider(workspaceId: string | number, provider: string) {
      const apply = (w: any) => {
        if (w && String(w.id) === String(workspaceId)) w.whatsappProvider = provider;
      };
      apply(this.user.activeWorkspace);
      (this.user.workspaces ?? []).forEach(apply);
    },
    /** Nomor Everpro terpasang/dilepas (PUT whatsapp-setting/channel) → menu Template Official ikut berubah. */
    setWorkspaceEverproAttached(workspaceId: string | number, attached: boolean) {
      const apply = (w: any) => {
        if (w && String(w.id) === String(workspaceId))
          w.everproChannelAttached = attached;
      };
      apply(this.user.activeWorkspace);
      (this.user.workspaces ?? []).forEach(apply);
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
