<script setup lang="ts">
interface propsInterface {
  title: string;
  value: string | number;
  icon?: string;
  trend?: {
    value: number;
    direction: 'up' | 'down';
  };
  valueColor?: string;
}

const props = withDefaults(defineProps<propsInterface>(), {
  title: '',
  value: 0,
  valueColor: 'primary',
});
</script>

<template>
  <div
    class="card p-16-y p-24-x white-bg border-radius-8 border-1-solid-neutral-20 h-p-100 d-flex flex-direction-column justify-content-center">
    <p class="m-8-bottom neutral-80 fz-px-14">{{ props.title }}</p>
    <div class="d-flex align-items-center justify-content-between">
      <h2 :class="`${props.valueColor} fw-bold`">{{ props.value }}</h2>
      <slot name="icon"></slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
.card {
  box-shadow:
    0px 1px 2px rgba(0, 0, 0, 0.06),
    0px 1px 3px rgba(0, 0, 0, 0.1);
}
</style>
