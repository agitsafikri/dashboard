<script lang="ts" setup>
interface propsInterface {
  item: [];
  activeId: number;
  withBorders: boolean;
}
const props = withDefaults(defineProps<propsInterface>(), {
  activeId: 1,
  withBorders: true,
})
</script>

<template>
  <div>
    <hr v-if="withBorders" class="border-1-solid-white">
    <div class="d-flex align-items-center justify-content-center m-16-top m-16-bottom">
      <div v-for="(i, index) in props.item" :key="`step-${index}`" class="d-flex align-items-center">
        <div>
          <div class="d-flex align-items-center justify-content-center">
            <div
              class="border-rounded p-10-left p-10-right p-2-top p-2-bottom"
              :class="activeId === index + 1 ? 'bg-success' : 'bg-secondary-lighter'">
              <p :class="activeId === index + 1 ? 'color-white fw-bold' : 'color-secondary'">
                {{ index + 1 }}
              </p>
            </div>
          </div>
          <div class="center-text m-16-top">
            <p :class="activeId === index + 1 ? 'fw-bold color-success' : 'color-secondary'">
              {{ i }}
            </p>
          </div>
        </div>
        <hr v-if="index < props.item.length - 1" class="border-1-solid-white w-min-80 w-max-80 m-16-top">
      </div>
    </div>
    <hr v-if="withBorders" class="border-1-solid-white">
  </div>
</template>
