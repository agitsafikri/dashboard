<script lang="ts" setup>
import magnify from 'icons/Magnify.vue';
import closeCircle from 'icons/CloseCircle.vue';
interface listInterface {
  name: string;
  value: string | number;
}
interface propsInterface {
  roValue?: string;
  required?: boolean;
  label?: string;
  placeholder?: string;
  isSearch?: boolean;
  error?: boolean;
  message?: string;
  disabled?: boolean;
  readonly?: boolean;
  list?: listInterface[];
  selected?: listInterface[];
  isChild?: any;
  loading?: boolean;
  withClearData?: boolean;
  withMessage?: boolean;
  messageType?: string | 'error' | 'info';
  customClass?: string;
  fieldId?: string;
  fieldName?: string;
}
const props = withDefaults(defineProps<propsInterface>(), {
  roValue: '',
  required: false,
  label: '',
  placeholder: '',
  errorMsg: '',
  selected: () => [],
  isSearch: false,
  error: false,
  disabled: false,
  isChild: false,
  loading: false,
  withClearData: false,
  customClass: '',
  list: () => [],
  fieldId: '',
  fieldName: '',
  withMessage: true,
});

const emits = defineEmits([
  'focus',
  'onClick',
  'close',
  'select',
  'mouseleave',
  'blur',
  'input',
  'change',
  'update:modelValue',
  'addData',
  'onRemove',
]);

const searchValue = ref('');
const filterredList: Ref<listInterface[]> = ref([]);
const typingTimer: any = ref(null);
const showDropdown = ref(false);

const clearTime = () => {
  if (typingTimer.value) {
    clearTimeout(typingTimer.value);
  }
};

const onSearch = (value: string) => {
  if (!value) return (filterredList.value = props.list!);
  searchValue.value = value;
  filterredList.value = props.list!.filter((item: any) =>
    item.name.toLowerCase().includes(value.toLowerCase())
  );
};

const handleTimer = (value: string) => {
  clearTime();
  typingTimer.value = setTimeout(() => {
    onSearch(value);
  }, 500);
};
const selectData = (e: any) => {
  showDropdown.value = false;
  emits('select', e);
};
const blur = (e: any) => {
  emits('blur', e);
};

watch(
  () => props.list,
  () => {
    filterredList.value = props.list!;
  },
  { immediate: true }
);

watch(
  () => props.roValue,
  () => {
    searchValue.value = props.roValue;
  },
  { immediate: true }
);

watch(
  () => props.selected,
  () => {
    if (!props.selected) return;
    else
      props.selected.forEach((item: any) => {
        filterredList.value = filterredList.value.filter(
          (i: any) => i.value !== item.value
        );
      });
  }
);
</script>

<template>
  <InputCustom
    v-if="!readonly"
    :custom-class="
      error && !disabled
        ? 'error'
        : disabled
          ? 'cursor-not-allowed'
          : '' + 'white-bg cursor-pointer ' + customClass
    "
    :disabled="disabled"
    :readonly="false"
    v-model="searchValue"
    type="text"
    :placeholder="placeholder"
    :with-message="withMessage"
    :message="message"
    :message-type="messageType"
    :label="label"
    :loading="loading"
    :required="required"
    :field-id="fieldId"
    :field-name="fieldName"
    @click.prevent="showDropdown = !showDropdown"
    @blur="blur"
    @keyup="handleTimer(searchValue)">
    <template #suffix-icon="{ class: cls }">
      <magnify :class="cls" />
    </template>
    <div
      v-if="showDropdown"
      class="dropdown-custom"
      :style="label ? 'margin-top: 4rem' : ''"
      @mouseleave="showDropdown = false">
      <div v-if="filterredList.length === 0" class="no-data">
        Data tidak ditemukan
      </div>
      <div
        v-for="(data, index) in filterredList"
        :key="`data-${index}`"
        :ref="`data-item-${index}`"
        class="dropdown-item"
        @click.prevent="selectData(data)">
        {{ data.name }}
      </div>
    </div>
    <div class="selected-items m-8-top d-flex flex-wrap gap-8">
      <div
        v-for="(item, index) in selected"
        :key="`item-${index}`"
        class="selected-item border-1-solid-primary-6 primary d-flex align-items-center p-6">
        {{ item.name }}
        <div class="selected-item-close" @click="emits('onRemove', item.value)">
          <closeCircle />
        </div>
      </div>
    </div>
  </InputCustom>
</template>

<style lang="scss" scoped>
.selected-items {
  .selected-item {
    font-size: 0.8rem;
    .selected-item-close {
      margin-left: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      .material-design-icon {
        display: inline-block;
        width: 1.1em;
        height: 1.1em;
      }
    }
  }
}
</style>
