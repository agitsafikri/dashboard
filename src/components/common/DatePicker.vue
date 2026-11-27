<script setup lang="ts">
import calendar from 'icons/Calendar.vue';
import close from 'icons/Close.vue';
import moment from 'moment';
import { formatDate, formatDateTime } from '~/functions/moment';
interface propsInterface {
  type?: string;
  label?: string;
  modelValue: any;
  error?: boolean;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  withError?: boolean;
  minDate?: any;
  maxDate?: any;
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
  minDate: 'current',
  maxDate: null,
  required: false,
  customClass: '',
  fieldId: '',
  fieldName: '',
  loading: false,
  calendarMode: 'date',
});

const emits = defineEmits([
  'input',
  'change',
  'blur',
  'click',
  'onFocus',
  'update:modelValue',
]);

const minimalDate: Ref<Date | null> = ref(null);
const maximalDate: Ref<Date | null> = ref(null);
const selectedDate: Ref<Date | null> = ref(null);
const stringifiedDate = (value: any) => {
  if (invalidDateHandler(value)) {
    return '';
  }

  return prop.calendarMode === 'date'
    ? formatDate(value)
    : formatDateTime(value);
};
const popover = ref({
  visibility: 'click',
  autoHide: true,
  placement: 'bottom-start',
  showDelay: 0,
  hideDelay: 110,
});

const invalidDateHandler = (value: any) => {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    value === 'Invalid date'
  );
};

function onDayClick() {
  if (selectedDate.value && !invalidDateHandler(selectedDate.value)) {
    const format =
      prop.calendarMode === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss';
    emits('update:modelValue', moment(selectedDate.value).format(format));
  } else {
    emits('update:modelValue', null);
  }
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
  selectedDate.value = null;
  emits('update:modelValue', '');
}

watch(
  () => selectedDate.value,
  () => {
    onDayClick();
  }
);

watch(
  () => prop.minDate,
  (value) => {
    if (invalidDateHandler(value)) {
      minimalDate.value = null;
      return;
    }

    if (value === 'current') {
      minimalDate.value = moment().subtract(1, 'days').toDate();
    } else {
      minimalDate.value = moment(value).toDate();
    }
  },
  { immediate: true }
);

watch(
  () => prop.maxDate,
  (value) => {
    if (invalidDateHandler(value)) {
      maximalDate.value = null;
      return;
    }
    maximalDate.value = moment(value).toDate();
  },
  { immediate: true }
);

/**
 * modelValue bisa berubah dari luar — pintasan periode, reset filter, atau
 * form yang mengisi tanggal otomatis. Tanpa sinkronisasi ini teks input
 * memang ikut berubah (ia dirender langsung dari modelValue), tapi kalender
 * di dalam popover masih menyorot tanggal lama.
 */
watch(
  () => prop.modelValue,
  (value) => {
    const next = invalidDateHandler(value) ? null : moment(value).toDate();
    // Date baru selalu referensi baru, jadi perbandingannya lewat waktu;
    // tanpa ini watcher selectedDate ikut menyala dan memancarkan ulang
    // nilai yang sama.
    const nextTime = next ? next.getTime() : null;
    const currentTime = selectedDate.value
      ? selectedDate.value.getTime()
      : null;

    if (nextTime === currentTime) return;

    selectedDate.value = next;
  },
  { immediate: true }
);
</script>

<template>
  <div class="input-group">
    <label v-if="label" :for="fieldId">
      {{ label }} <span class="danger" v-if="required">*</span>
    </label>
    <VDatePicker
      v-model="selectedDate"
      :min-date="minimalDate"
      :max-date="maximalDate"
      color="indigo"
      timezone="Asia/Bangkok"
      is24hr
      :mode="calendarMode"
      :is-required="required"
      :time-accuracy="3"
      @dayclick="
        (day: any, event: any) => {
          event.target.blur();
        }
      "
      :popover="popover">
      <template #default="{ inputEvents }">
        <div class="field">
          <div class="skeleton w-min-150 w-p-100 h-34" v-if="loading" />
          <input
            class="cursor-pointer"
            :class="error && !disabled ? 'error' : '' + ' ' + customClass"
            :value="modelValue ? stringifiedDate(modelValue) : ''"
            :name="label"
            :placeholder="placeholder"
            :disabled="disabled"
            :readonly="true"
            v-on="inputEvents"
            @change="change"
            @focus="onFocus"
            @blur="onBlur" />
          <calendar
            class="prefix-icon"
            v-on="!disabled ? inputEvents : {}"
            v-if="!loading" />
          <close
            class="suffix-icon"
            v-if="modelValue && !required && !disabled"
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
