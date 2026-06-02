<script lang="ts" setup>
interface propsInterface {
  value: boolean;
  label: string;
}
const props = withDefaults(defineProps<propsInterface>(), {
  value: true,
  label: '',
})
const emits = defineEmits(['input'])

const toggle = () => {
  emits('input', !props.value);
}

const backgroundStyles = computed(() => {
  return {
    'toggle-off': !props.value,
    'toggle-on': props.value,
  };
})
const indicatorStyles = computed(() => {
  return {
    'indicator-off': !props.value,
    'indicator-on': props.value,
  };
})
</script>

<template>
  <div class="toggle-container">
    <div
      class="toggle-wrapper"
      role="checkbox"
      tabindex="0"
      @click="toggle"
      @keydown.space.prevent="toggle"
    >
      <span class="toggle-background" :class="backgroundStyles" />
      <span class="toggle-indicator" :class="indicatorStyles" />
    </div>
    <label class="toggle-label">{{ props.label }}</label>
  </div>
</template>
