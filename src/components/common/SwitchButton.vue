<script lang="ts" setup>
interface propsInterface {
  value: boolean;
  label: string;
  disabled?: boolean;
}
const props = withDefaults(defineProps<propsInterface>(), {
  value: true,
  label: '',
  disabled: false,
})
const emits = defineEmits(['input'])

const toggle = () => {
  if (props.disabled) return;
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
  <div class="toggle-container" :class="{ 'toggle-disabled': props.disabled }">
    <div
      class="toggle-wrapper"
      role="checkbox"
      :aria-checked="props.value"
      :aria-disabled="props.disabled"
      :tabindex="props.disabled ? -1 : 0"
      @click="toggle"
      @keydown.space.prevent="toggle"
    >
      <span class="toggle-background" :class="backgroundStyles" />
      <span class="toggle-indicator" :class="indicatorStyles" />
    </div>
    <label class="toggle-label">{{ props.label }}</label>
  </div>
</template>

<style scoped>
.toggle-container {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.toggle-wrapper {
  position: relative;
  display: inline-block;
  width: 42px;
  height: 22px;
  flex-shrink: 0;
  cursor: pointer;
  outline: none;
}

.toggle-background {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background-color: #d7dde0;
  transition: background-color 0.2s ease;
}

.toggle-background.toggle-on {
  background-color: #1faf38;
}

.toggle-indicator {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background-color: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  transition: transform 0.2s ease;
}

.toggle-indicator.indicator-on {
  transform: translateX(20px);
}

.toggle-label {
  font-size: 14px;
  cursor: pointer;
  user-select: none;
}

.toggle-disabled {
  opacity: 0.5;
  pointer-events: none;
}
</style>
