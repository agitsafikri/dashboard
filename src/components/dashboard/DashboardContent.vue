<script setup lang="ts">
import chevronRight from 'icons/ChevronRight.vue';
import { useHeaderStore } from '~/stores/headerContentStore';
const route = useRoute();

const headerStore = useHeaderStore();
const generateOptions = (arr: any, type: string) => {
  if (!arr) return {};
  const temp = {} as any;
  for (let i = 0; i < arr.length; i++) {
    const tParam = arr[i];
    temp[tParam] =
      type === 'params' ? route.params[tParam] : route.query[tParam];
  }
  return temp;
};
const generateRoute = (r: any) => {
  if (!Array.isArray(r)) return r;

  const { params, query } = r[1];
  return {
    ...r[0],
    params: generateOptions(params, 'params'),
    query: generateOptions(query, 'query'),
  };
};
</script>

<template>
  <div>
  <div class="breadcrumbs d-flex align-items-center m-16-y flex-wrap-wrap">
    <div
      v-for="(menu, index) in headerStore.breadcrumb"
      :key="`breadcrumb-${index}`"
      class="d-flex align-items-center">
      <router-link
        v-if="menu.route"
        :to="generateRoute(menu.route)"
        class="black">
        {{ menu.name }}
      </router-link>
      <strong v-else class="primary">
        {{ menu.name }}
      </strong>
      <chevron-right
        class="m-2-x w-18 h-18"
        v-if="Number(index) < Number(headerStore.breadcrumb.length - 1)" />
    </div>
  </div>
  <slot />
  </div>
</template>
