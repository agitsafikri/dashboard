<script setup lang="ts">
interface propsInterface {
  visible: boolean;
  size?: 'small' | 'medium' | 'large' | 'extra-large' | 'full';
  position?: string;
  overflow?: 'auto' | 'hidden' | 'visible' | 'scroll' | 'clip';
}

const props = withDefaults(defineProps<propsInterface>(), {
  visible: false,
  size: 'small',
  position: 'top',
  overflow: 'auto',
});
</script>

<template>
  <div class="modal" :style="{ display: props.visible ? 'flex' : 'none' }">
    <div
      class="modal-container"
      :class="[
        `modal-${props.size} modal-${props.position} overflow-${props.overflow}`,
      ]">
      <slot name="header" class="modal-header" />
      <slot name="content" class="modal-content" />
      <slot name="action" class="modal-action" />
    </div>
  </div>
</template>
