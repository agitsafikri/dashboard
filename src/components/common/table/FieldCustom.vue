<script setup lang="ts">
interface propsInterface {
  label?: any;
  className?: any;
}
const props = withDefaults(defineProps<propsInterface>(), {
  label: '',
  className: '',
})

// const emits = defineEmits(['onClick'])
</script>

<template>
  <td :data-label="props.label" :class="props.className">
    <slot />
  </td>
</template>
