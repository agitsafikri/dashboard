import { acceptHMRUpdate, defineStore } from 'pinia';

interface Menu {
  icon: string;
  label: string;
  route: {
    name: string;
  };
  isActive: boolean;
}
const baseMenus: Menu[] = [
  {
    icon: 'view-dashboard-outline',
    label: 'Dashboard',
    route: {
      name: 'beranda',
    },
    isActive: false,
  },
  {
    icon: 'inbox-outline',
    label: 'Produk',
    route: {
      name: 'produk',
    },
    isActive: false,
  },
  {
    icon: 'cart-outline',
    label: 'Pesanan',
    route: {
      name: 'pesanan',
    },
    isActive: false,
  },
  {
    icon: 'forum-outline',
    label: 'Chat',
    route: {
      name: 'chat',
    },
    isActive: false,
  },
  {
    icon: 'message-text-outline',
    label: 'Template Chat',
    route: {
      name: 'template-chat',
    },
    isActive: false,
  },
  {
    icon: 'cog-outline',
    label: 'Pengaturan',
    route: {
      name: 'pengaturan',
    },
    isActive: false,
  },
];

const ownerMenus = [...baseMenus];
const adminMenus = [...baseMenus].filter((menu) => menu.label !== 'Pengaturan');
const csMenus = [...baseMenus].filter((menu) => menu.label !== 'Pengaturan');

export const useSidebarStore = defineStore('sidebarStore', {
  state: () => {
    return {
      isSidebarOpen: true,
      isSidebarActionOpen: false,
      menus: [] as Menu[],
    };
  },
  actions: {
    toggleSidebar() {
      this.isSidebarOpen = !this.isSidebarOpen;
      if (!this.isSidebarOpen) {
        this.isSidebarActionOpen = false;
      }
    },
    toggleSidebarAction() {
      this.isSidebarActionOpen = !this.isSidebarActionOpen;
    },
    onChangeMenu(selectedMenu: any) {
      this.menus.forEach((menu: any) => {
        if (menu.label === selectedMenu.label) {
          menu.isActive = true;
        } else {
          menu.isActive = false;
        }
      });
    },
    setMenus(role: string) {
      if (role === 'OWNER') {
        this.menus = ownerMenus.map((m) => ({ ...m }));
      } else if (role === 'ADMIN') {
        this.menus = adminMenus.map((m) => ({ ...m }));
      } else if (role === 'CUSTOMER_SERVICE') {
        this.menus = csMenus.map((m) => ({ ...m }));
      }
    },
  },
  persist: {
    key: 'sidebar',
    storage: window.localStorage,
    paths: ['isSidebarOpen', 'isSidebarActionOpen'],
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useSidebarStore, import.meta.hot));
}
