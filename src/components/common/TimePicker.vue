<script setup lang="ts">
import clockOutline from 'icons/ClockOutline.vue';
import close from 'icons/Close.vue';
import moment from 'moment';
import { formatTime } from '~/functions/moment';

interface propsInterface {
  type?: string;
  label?: string;
  modelValue: any;
  error?: boolean;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  withError?: boolean;
  presetValue?: any;
  message?: string;
  withMessage?: boolean;
  messageType?: string | 'error' | 'info';
  required?: boolean;
  customClass?: string;
  fieldId?: string;
  fieldName?: string;
  loading?: boolean;
  calendarMode?: 'date' | 'dateTime';
}
const prop = withDefaults(defineProps<propsInterface>(), {
  label: '',
  placeholder: '',
  type: 'text',
  error: false,
  withMessage: true,
  withError: true,
  presetValue: '',
  required: false,
  customClass: '',
  fieldId: '',
  fieldName: '',
  loading: false,
});

const emits = defineEmits([
  'input',
  'change',
  'blur',
  'click',
  'onFocus',
  'update:modelValue',
]);

const selectedTime: Ref<Date | null> = ref(null);
const popover = ref({
  visibility: 'click',
});

function onTimeClick() {
  emits('update:modelValue', formatDateTimeSystem(selectedTime.value));
}
function onFocus(e: any) {
  emits('onFocus', e);
}
function change(e: any) {
  emits('change', e);
}
function onBlur(e: any) {
  emits('blur', e);
}
function onReset() {
  selectedTime.value = null;
  emits('update:modelValue', '');
}

watch(
  () => selectedTime.value,
  () => {
    onTimeClick();
  }
);

watch(
  () => prop.presetValue,
  (value) => {
    selectedTime.value = moment(value).toDate();
  },
  { immediate: true }
);

onMounted(() => {
  selectedTime.value = prop.modelValue
    ? moment(prop.modelValue).toDate()
    : null;

  console.log(prop.modelValue);
});
</script>

<template>
  <div class="input-group">
    <label v-if="label" :for="fieldId">
      {{ label }} <span class="danger" v-if="required">*</span>
    </label>
    <VDatePicker
      v-model="selectedTime"
      is24hr
      mode="time"
      color="indigo"
      :is-required="required"
      timezone="Asia/Bangkok"
      :time-accuracy="3"
      :popover="popover">
      <template #default="{ inputEvents }">
        <div class="field">
          <div class="skeleton w-min-150 w-p-100 h-34" v-if="loading" />
          <input
            class="cursor-pointer"
            :class="error && !disabled ? 'error' : '' + ' ' + customClass"
            :value="modelValue ? formatTime(modelValue) : ''"
            :name="label"
            :placeholder="placeholder"
            :disabled="disabled"
            :readonly="true"
            v-on="inputEvents"
            @change="change"
            @focus="onFocus"
            @blur="onBlur" />
          <clockOutline
            class="prefix-icon"
            v-on="!disabled ? inputEvents : {}"
            v-if="!loading" />
          <close
            class="suffix-icon"
            v-if="modelValue && !required"
            @click="onReset" />
        </div>
        <span
          class="message"
          :class="{
            danger: messageType === 'error',
            info: messageType === 'info',
          }"
          v-if="withMessage && !loading">
          {{ message }}
        </span>
      </template>
    </VDatePicker>
  </div>
</template>
