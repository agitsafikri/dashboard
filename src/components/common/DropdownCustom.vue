<script lang="ts" setup>
// menu = {
//   label: 'Hapus',
//   action: {
//     function: openModal,
//     params: ['delete', props.row]
//   },
//   route: null
// }
interface propsInterface {
  menus: any;
  alignMenuRight: boolean;
  disabled: boolean;
}
const props = withDefaults(defineProps<propsInterface>(), {
  menus: [],
  alignMenuRight: true,
  disabled: false,
});
const show = ref(false);
const dropdownAction = (action: any) => {
  action.function.apply(null, action.params);
  show.value = false;
};
</script>

<template>
  <div class="dropdown-group position-relative" @mouseleave="show = false">
    <div
      class="d-flex align-items-center fw-bold cursor-pointer navbar-menu"
      @click.prevent="show = true">
      <slot />
      <img class="m-8-left" src="@/images/icons/arrow-down.svg" />
    </div>
    <div
      v-if="show && !props.disabled"
      class="dropdown-option w-min-160 w-max-160"
      :class="{ 'position-right': alignMenuRight }">
      <template v-for="menu in props.menus" :key="`dropdown-${menu.label}`">
        <div
          v-if="!menu.route"
          class="dropdown-option-item"
          :class="
            menu.label === 'Hapus' ||
            menu.label === 'Tolak' ||
            menu.label === 'Batalkan'
              ? 'color-danger'
              : ''
          "
          @click.prevent="dropdownAction(menu.action)">
          {{ menu.label }}
        </div>
        <router-link
          v-else
          :to="menu.route"
          class="dropdown-option-item d-block">
          {{ menu.label }}
        </router-link>
      </template>
    </div>
  </div>
</template>
