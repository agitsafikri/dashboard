<script setup lang="ts">
import calendar from 'icons/Calendar.vue';
import close from 'icons/Close.vue';
import moment from 'moment';
import { formatDate, formatDateTime } from '~/functions/moment';

interface propsInterface {
  label?: string;
  modelValue: { start: string; end: string } | null;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  customClass?: string;
  calendarMode?: 'date' | 'dateTime';
}

const props = withDefaults(defineProps<propsInterface>(), {
  label: '',
  placeholder: 'Pilih Periode',
  disabled: false,
  required: false,
  customClass: '',
  calendarMode: 'date',
});

const emits = defineEmits(['update:modelValue']);

const range = ref<{ start: Date; end: Date } | null>(null);

const popover = ref({
  visibility: 'click',
  autoHide: true,
  placement: 'bottom-start',
  showDelay: 0,
  hideDelay: 110,
});

const stringifiedDate = computed(() => {
  if (!range.value || !range.value.start || !range.value.end) return '';
  const formatFunc =
    props.calendarMode === 'date' ? formatDate : formatDateTime;
  return `${formatFunc(range.value.start)} - ${formatFunc(range.value.end)}`;
});

const onInput = (val: any) => {
  if (val && val.start && val.end) {
    const format =
      props.calendarMode === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss';
    emits('update:modelValue', {
      start: moment(val.start).format(format),
      end: moment(val.end).format(format),
    });
  } else {
    emits('update:modelValue', null);
  }
};

watch(
  () => props.modelValue,
  (val) => {
    if (val && val.start && val.end) {
      range.value = {
        start: moment(val.start).toDate(),
        end: moment(val.end).toDate(),
      };
    } else {
      range.value = null;
    }
  },
  { immediate: true }
);

const onReset = () => {
  range.value = null;
  emits('update:modelValue', null);
};
</script>

<template>
  <div class="input-group">
    <label v-if="label">
      {{ label }} <span class="danger" v-if="required">*</span>
    </label>
    <VDatePicker
      v-model.range="range"
      color="indigo"
      timezone="Asia/Bangkok"
      :popover="popover"
      is24hr
      :mode="calendarMode"
      :time-accuracy="3"
      @dayclick="
        (day: any, event: any) => {
          event?.target?.blur?.();
        }
      "
      @update:modelValue="onInput">
      <template #default="{ inputEvents }">
        <div class="field">
          <input
            class="cursor-pointer"
            :class="customClass"
            :value="stringifiedDate"
            :placeholder="placeholder"
            :disabled="disabled"
            readonly
            v-on="inputEvents.start" />
          <calendar
            class="prefix-icon"
            v-on="!disabled ? inputEvents.start : {}" />
          <close
            class="suffix-icon"
            v-if="range && !required && !disabled"
            @click="onReset" />
        </div>
      </template>
    </VDatePicker>
  </div>
</template>
