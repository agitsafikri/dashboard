<script setup lang="ts">
interface propsInterface {
  text?: string;
  type?: string;
  hasIcon?: boolean;
  hasRightIcon?: boolean;
}

const props = withDefaults(defineProps<propsInterface>(), {
  text: '',
  type: 'success',
});
</script>

<template>
  <div
    class="chip chip-container d-flex justify-content-center align-items-center p-6-y"
    :class="`chip-${props.type}`"
    style="display: inline-flex !important">
    <div v-if="hasIcon" class="r-mr-8">
      <slot name="icon" />
    </div>
    {{ props.text }}
    <div v-if="hasRightIcon" class="r-ml-8">
      <slot name="rightIcon" />
    </div>
  </div>
</template>
