<script setup lang="ts">
interface propsInterface {
  columns?: any;
  customKey?: string;
}
const props = withDefaults(defineProps<propsInterface>(), {
  columns: 'filled',
  customKey: 'filled',
})

// const emits = defineEmits(['onClick'])
</script>

<template>
  <thead>
    <tr class="hide-in-mobile">
      <th
        v-for="(column, index) in props.columns"
        :key="`${props.customKey}-${index}`"
      >
        <div>
          <span>{{ column.label }}</span>
        </div>
      </th>
    </tr>
  </thead>
</template>
