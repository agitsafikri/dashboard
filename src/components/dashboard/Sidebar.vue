<script lang="ts" setup>
import cartOutline from 'icons/CartOutline.vue';
import chevronLeft from 'icons/ChevronLeft.vue';
import chevronRight from 'icons/ChevronRight.vue';
import cogOutline from 'icons/CogOutline.vue';
import forumOutline from 'icons/ForumOutline.vue';
import inboxOutline from 'icons/InboxOutline.vue';
import menuDown from 'icons/MenuDown.vue';
import messageTextOutline from 'icons/MessageTextOutline.vue';
import officeBuildingOutline from 'icons/OfficeBuildingOutline.vue';
import viewDashboardOutline from 'icons/ViewDashboardOutline.vue';
import logoFUll from '~/assets/images/logo-full.png';
import logo from '~/assets/images/logo.png';
import { convertSentenceCase } from '~/functions/formater';
import {
  OFFICIAL_MENU_HINT,
  isOfficialMenuActive,
} from '~/modules/template-official/logic';

const router = useRouter() as any;
const route = useRoute();
const sidebarStore = useSidebarStore();
const authStore = useAuthStore();
const orderNotificationStore = useOrderNotificationStore();
const activeWorkspaceLabel = ref(authStore.user.activeWorkspace.id);
const userInitials: Ref<string> = computed(() => {
  return authStore.user.nama
    ? authStore.user.nama
        .split(' ')
        .map((name: string) => name[0])
        .join('')
    : '';
});

const handleChangeWorkspace = (event: any) => {
  const value = event.target.value;
  authStore.setActiveWorkspace(
    authStore.user.workspaces.find((workspace: any) => workspace.id == value)
  );
  router.replace({ name: 'beranda' });
  sidebarStore.onChangeMenu(sidebarStore.menus[0]);
  if (route.name === 'beranda') {
    location.reload();
  }
};

const isChildDisabled = (child: any) =>
  child.requires === 'everproChannelAttached' &&
  !isOfficialMenuActive(authStore.user.activeWorkspace);

const handleParentMenuClick = (menu: any) => {
  if (!sidebarStore.isSidebarOpen) {
    sidebarStore.toggleSidebar();
    menu.isOpen = true;
  } else {
    sidebarStore.toggleMenu(menu.label);
  }
};

onMounted(() => {
  const activeRoute = route.name;
  const parentRoute = route.meta.parent;
  sidebarStore.isSidebarActionOpen = false;
  sidebarStore.menus.forEach((menu: any) => {
    if (menu.children) {
      const activeChild = menu.children.find(
        (c: any) => c.route?.name === activeRoute || c.route?.name === parentRoute
      );
      menu.isActive = false;
      menu.isOpen = !!activeChild;
      menu.children.forEach((child: any) => {
        child.isActive =
          child.route?.name === activeRoute || child.route?.name === parentRoute;
      });
    } else {
      menu.isActive =
        (menu.route?.name === activeRoute || menu.route?.name === parentRoute) ?? false;
    }
  });
});
</script>

<template>
  <div class="sidebar" :class="{ hide: !sidebarStore.isSidebarOpen }">
    <div class="sidebar-content">
      <section class="logo">
        <img :src="sidebarStore.isSidebarOpen ? logoFUll : logo" alt="logo" />
      </section>
      <section class="user">
        <div
          class="user-pic"
          @click="
            !sidebarStore.isSidebarOpen ? sidebarStore.toggleSidebar : null
          ">
          <p class="secondary-bg white user-initials text-align-center fw-bold">
            {{ userInitials }}
          </p>
        </div>
        <div class="user-details">
          <p class="user-name">{{ authStore.user.nama || 'User' }}</p>
          <p class="user-role">
            {{ convertSentenceCase(authStore.user.role || '') }}
          </p>
        </div>
        <div class="sidebar-action-toogle">
          <menu-down @click="sidebarStore.toggleSidebarAction" />
        </div>
        <sidebar-action />
      </section>
      <section class="workspace">
        <select
          v-if="sidebarStore.isSidebarOpen"
          name="workspace"
          id="workspace-selector"
          class="workspace-selector"
          v-model="activeWorkspaceLabel"
          @change="handleChangeWorkspace($event)">
          <option
            v-for="workspace in authStore.user.workspaces"
            :key="workspace.id"
            :value="workspace.id"
            :selected="workspace.id === authStore.user.activeWorkspace.id"
            :disabled="workspace.id === authStore.user.activeWorkspace.id">
            {{ workspace.namaWorkspace }}
          </option>
        </select>
        <div v-else class="workspace-icon" @click="sidebarStore.toggleSidebar">
          <office-building-outline />
        </div>
      </section>
      <section class="menus">
        <template v-for="menu in sidebarStore.menus" :key="menu.label">
          <!-- Parent menu with children (e.g. Chat) -->
          <template v-if="menu.children">
            <div
              class="menu"
              :class="{ active: menu.isActive }"
              @click="handleParentMenuClick(menu)">
              <a class="d-flex align-items-center w-p-100">
                <div class="icon">
                  <forum-outline v-if="menu.icon === 'forum-outline'" />
                  <message-text-outline
                    v-else-if="menu.icon === 'message-text-outline'" />
                </div>
                <div class="label">{{ menu.label }}</div>
                <menu-down
                  v-if="sidebarStore.isSidebarOpen"
                  :style="{
                    transform: menu.isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease',
                    marginLeft: 'auto',
                  }" />
              </a>
            </div>
            <div v-if="menu.isOpen && sidebarStore.isSidebarOpen">
              <div
                v-for="child in menu.children"
                :key="child.label"
                class="menu submenu-item"
                :class="{
                  active: child.isActive,
                  'submenu-disabled': isChildDisabled(child),
                }">
                <div
                  v-if="isChildDisabled(child)"
                  class="disabled-item"
                  aria-disabled="true"
                  data-test="menu-template-official-disabled"
                  tabindex="0"
                  :title="OFFICIAL_MENU_HINT">
                  <div class="label" style="padding-left: 12px">
                    {{ child.label }}
                  </div>
                  <small class="hint">{{ OFFICIAL_MENU_HINT }}</small>
                </div>
                <router-link
                  v-else
                  :to="child.route"
                  @click="sidebarStore.onChangeMenu(child)">
                  <div class="label" style="padding-left: 12px">{{ child.label }}</div>
                </router-link>
              </div>
            </div>
          </template>

          <!-- Regular menu without children -->
          <div
            v-else
            class="menu"
            :class="{ active: menu.isActive }">
            <router-link
              :to="menu.route"
              @click="sidebarStore.onChangeMenu(menu)">
              <div class="icon">
                <view-dashboard-outline v-if="menu.icon === 'view-dashboard-outline'" />
                <cart-outline v-if="menu.icon === 'cart-outline'" />
                <inbox-outline v-if="menu.icon === 'inbox-outline'" />
                <cog-outline v-if="menu.icon === 'cog-outline'" />
              </div>
              <div class="label">{{ menu.label }}</div>
              <!--
                Saudara dari .label, bukan anaknya: saat sidebar diciutkan
                .label disembunyikan (display: none), dan badge di dalamnya
                akan ikut hilang. Di keadaan itu CSS menempelkannya ke sudut
                ikon supaya tetap terlihat.
              -->
              <span
                v-if="menu.route?.name === 'pesanan' && orderNotificationStore.hasNewOrders"
                class="menu-count">
                {{ orderNotificationStore.badgeLabel }}
              </span>
            </router-link>
          </div>
        </template>
      </section>
      <section class="hamburger">
        <chevron-left
          v-if="sidebarStore.isSidebarOpen"
          @click="sidebarStore.toggleSidebar" />
        <chevron-right v-else @click="sidebarStore.toggleSidebar" />
      </section>
    </div>
  </div>
  <div class="hamburger-float">
    <chevron-left
      v-if="sidebarStore.isSidebarOpen"
      @click="sidebarStore.toggleSidebar" />
    <chevron-right v-else @click="sidebarStore.toggleSidebar" />
  </div>
</template>
