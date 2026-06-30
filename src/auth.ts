import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import { setupLayouts } from 'virtual:generated-layouts';
import { createRouter, createWebHistory } from 'vue-router';

import generatedRoutes from '~pages';
const routes = setupLayouts(generatedRoutes);
const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_PATH),
  routes,
});

// Setup Pinia
// https://pinia.esm.dev/
export const moduleConfig = async (app: any) => {
  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);
  app.use(pinia);

  router.beforeEach(async (to: any, from: any, next: any) => {
    const store = useAuthStore();
    const sidebarStore = useSidebarStore();
    const headerStore = useHeaderStore();
    const { isLoggedIn } = store;
    if (to.meta.requiredAuth === 1 && !isLoggedIn) {
      return next({ name: 'login' });
    } else if (to.meta.requiredAuth === 2 && isLoggedIn) {
      return next({ name: 'beranda' });
    } else if (
      to.meta.rolePermission &&
      !to.meta.rolePermission.includes(store.user.role)
    ) {
      return next({ name: 'not-found' });
    }
    if (isLoggedIn && store.user.role && sidebarStore.menus.length === 0) {
      sidebarStore.setMenus(store.user.role);
    }
    headerStore.setBreadcrumb(to.meta.breadcrumb || []);
    return next();
  });

  app.use(router);

  const calendar = await import('v-calendar');
  app.use(calendar.default || calendar, {});

  return { app, router, pinia };
};
