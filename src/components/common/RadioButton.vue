<script setup lang="ts">
interface propsInterface {
  type?: string;
  label?: string;
  modelValue?: string;
  value?: string;
  error?: boolean;
  errorMsg?: string;
  rightIcon?: boolean;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  withError?: boolean;
}
const prop = withDefaults(defineProps<propsInterface>(), {
  type: 'text',
  error: false,
  errorMsg: 'Tidak boleh kosong',
  withError: true,
});

const emits = defineEmits(['update:modelValue']);

const onInput = (event: any) => {
  emits('update:modelValue', event.target.value);
};
</script>

<template>
  <div class="fieldset-input m-15-right">
    <label class="wrapper">
      <input
        type="radio"
        :checked="prop.modelValue === prop.value"
        :value="prop.value"
        @input="onInput($event)" />
      {{ prop.label }}
    </label>
    <div v-if="prop.withError" class="m-4-left">
      <p class="color-danger" :class="prop.error ? '' : 'opacity-0'">
        {{ prop.errorMsg }}
      </p>
    </div>
  </div>
</template>
