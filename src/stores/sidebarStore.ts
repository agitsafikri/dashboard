import { acceptHMRUpdate, defineStore } from 'pinia';

interface Menu {
  icon: string;
  label: string;
  route?: { name: string };
  isActive: boolean;
  isOpen?: boolean;
  requires?: 'everproChannelAttached';
  children?: Menu[];
}

const baseMenus: Menu[] = [
  {
    icon: 'view-dashboard-outline',
    label: 'Dashboard',
    route: { name: 'beranda' },
    isActive: false,
  },
  {
    icon: 'inbox-outline',
    label: 'Produk',
    route: { name: 'produk' },
    isActive: false,
  },
  {
    icon: 'cart-outline',
    label: 'Pesanan',
    route: { name: 'pesanan' },
    isActive: false,
  },
  {
    icon: 'forum-outline',
    label: 'Chat',
    isActive: false,
    isOpen: false,
    children: [
      { icon: '', label: 'Inbox', route: { name: 'chat' }, isActive: false },
      { icon: '', label: 'Campaign', route: { name: 'campaign' }, isActive: false },
      { icon: '', label: 'Label', route: { name: 'chat-label' }, isActive: false },
    ],
  },
  // K-OT3: grup tingkat atas tepat di bawah "Chat"
  {
    icon: 'message-text-outline',
    label: 'Template Chat',
    isActive: false,
    isOpen: false,
    children: [
      {
        icon: '',
        label: 'Template Reguler',
        route: { name: 'template-chat-reguler' },
        isActive: false,
      },
      {
        icon: '',
        label: 'Template Official',
        route: { name: 'template-chat-official' },
        isActive: false,
        // K-OT1: nonaktif sampai nomor Everpro terpasang di workspace aktif
        requires: 'everproChannelAttached',
      },
    ],
  },
  {
    icon: 'cog-outline',
    label: 'Pengaturan',
    route: { name: 'pengaturan' },
    isActive: false,
  },
];

const ownerMenus = [...baseMenus];
const adminMenus = [...baseMenus].filter((menu) => menu.label !== 'Pengaturan');
const csMenus = [...baseMenus].filter((menu) => menu.label !== 'Pengaturan');

const deepCopyMenus = (menus: Menu[]): Menu[] =>
  menus.map((m) => ({
    ...m,
    children: m.children ? m.children.map((c) => ({ ...c })) : undefined,
  }));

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
    toggleMenu(label: string) {
      const menu = this.menus.find((m: any) => m.label === label) as any;
      if (!menu) return;
      menu.isOpen = !menu.isOpen;
      const hasActiveChild = menu.children?.some((c: any) => c.isActive) ?? false;
      menu.isActive = !menu.isOpen && hasActiveChild;
    },
    onChangeMenu(selectedMenu: any) {
      this.menus.forEach((menu: any) => {
        if (menu.children) {
          const isChildSelected = menu.children.some(
            (c: any) => c.label === selectedMenu.label
          );
          menu.isActive = false;
          if (isChildSelected) menu.isOpen = true;
          menu.children.forEach((child: any) => {
            child.isActive = child.label === selectedMenu.label;
          });
        } else {
          menu.isActive = menu.label === selectedMenu.label;
        }
      });
    },
    setMenus(role: string) {
      if (role === 'OWNER') {
        this.menus = deepCopyMenus(ownerMenus);
      } else if (role === 'ADMIN') {
        this.menus = deepCopyMenus(adminMenus);
      } else if (role === 'CUSTOMER_SERVICE') {
        this.menus = deepCopyMenus(csMenus);
      }
    },
  },
  persist: {
    key: 'sidebar',
    storage: window.localStorage,
    // pinia-plugin-persistedstate v4 menamai opsi ini `pick`; `paths`
    // adalah nama v3 dan diabaikan diam-diam, sehingga `menus` ikut
    // tersimpan. Akibatnya penjaga di auth.ts tidak pernah memanggil
    // setMenus lagi (menus tidak pernah kosong), dan perubahan menu
    // maupun perubahan peran tidak terlihat sampai user logout.
    pick: ['isSidebarOpen', 'isSidebarActionOpen'],
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useSidebarStore, import.meta.hot));
}
