<script lang="ts" setup>
import cartOutline from 'icons/CartOutline.vue';
import chevronLeft from 'icons/ChevronLeft.vue';
import chevronRight from 'icons/ChevronRight.vue';
import cogOutline from 'icons/CogOutline.vue';
import forumOutline from 'icons/ForumOutline.vue';
import messageTextOutline from 'icons/MessageTextOutline.vue';
import inboxOutline from 'icons/InboxOutline.vue';
import menuDown from 'icons/MenuDown.vue';
import officeBuildingOutline from 'icons/OfficeBuildingOutline.vue';
import viewDashboardOutline from 'icons/ViewDashboardOutline.vue';
import logoFUll from '~/assets/images/logo-full.png';
import logo from '~/assets/images/logo.png';
import { convertSentenceCase } from '~/functions/formater';

const router = useRouter() as any;
const route = useRoute();
const sidebarStore = useSidebarStore();
const authStore = useAuthStore();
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

onMounted(() => {
  const activeRoute = route.name;
  const parentRoute = route.meta.parent;
  sidebarStore.isSidebarActionOpen = false;
  sidebarStore.menus.map((menu: any) => {
    if (menu.route.name === activeRoute || menu.route.name === parentRoute) {
      menu.isActive = true;
    } else {
      menu.isActive = false;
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
        <div
          class="menu"
          :class="{ active: menu.isActive }"
          v-for="menu in sidebarStore.menus"
          :key="menu.label">
          <router-link
            :to="menu.route"
            @click="sidebarStore.onChangeMenu(menu)">
            <div class="icon">
              <view-dashboard-outline
                v-if="menu.icon === 'view-dashboard-outline'" />
              <cart-outline v-if="menu.icon === 'cart-outline'" />
              <forum-outline v-if="menu.icon === 'forum-outline'" />
              <inbox-outline v-if="menu.icon === 'inbox-outline'" />
              <messageTextOutline v-if="menu.icon === 'message-text-outline'" />
              <cog-outline v-if="menu.icon === 'cog-outline'" />
            </div>
            <div class="label">
              {{ menu.label }}
            </div>
          </router-link>
        </div>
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
