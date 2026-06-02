<script setup lang="ts">
import { useResponsiveStore } from '~/stores/responsiveStore';
const props = withDefaults(defineProps<propsInterface>(), {
  label: 'Data',
  columns: [],
  listData: {},
  customKey: 'filled',
  request: {},
  loading: false,
  search: '',
  isSearch: true,
  searchPlaceholder: 'Cari Data . . ',
  withFilter: false,
  withDropdown: false,
  withPagination: true,
  selects: {},
});

const emits = defineEmits([
  'setShow',
  'setPage',
  'search',
  'onFilter',
  'searchBy',
  'selectBy',
]);
const showSelect = ref('');
const responsiveStore = useResponsiveStore();

interface propsInterface {
  label?: string;
  columns?: any;
  customKey?: string;
  listData?: any;
  request?: any;
  loading?: boolean;
  search?: string;
  isSearch?: boolean;
  searchPlaceholder?: string;
  withPagination: boolean;
  withFilter?: boolean;
  withDropdown?: boolean;
  selects?: any;
}
const loading = ref(false);
const loadingTime: any = ref(null);
const data = computed(() => props.listData?.data || []);
const columns = computed(() => {
  return [
    {
      label: 'No',
      isSortable: false,
      fieldName: 'index',
      class: '',
    },
    ...props.columns,
  ];
});
const searchValue = ref('');
const curNumber = (index: number) => {
  return (
    index + props.listData.per_page * (props.listData.current_page - 1) + 1
  );
};
const clearTime = () => {
  if (loadingTime.value) clearTimeout(loadingTime.value);
};
const emitSetPage = (page: number) => {
  emits('setPage', page);
  loading.value = false;
};

const onSetPage = (page: number) => {
  loading.value = true;
  clearTime();
  loadingTime.value = setTimeout(() => emitSetPage(page), 1000);
};

const selectAction = (data: any) => {
  showSelect.value = props.selects.select.labelItem
    ? data.name
    : props.selects.select.labelCombine(data);
  emits('searchBy', data.value);
  emits('selectBy', data);
};

const emitSearchData = () => {
  emits('search', searchValue);
  loading.value = false;
};
const setTime = () => {
  loading.value = true;
  clearTime();
  loadingTime.value = setTimeout(() => emitSearchData(), 1000);
};

watch(
  () => props.selects.default,
  (newValue, oldValue) => {
    if (newValue !== oldValue)
      showSelect.value =
        props.selects.default === null ? null : props.selects.default;
  }
);

onMounted(() => {
  showSelect.value =
    props.selects.default === null ? null : props.selects.default;
});
</script>

<template>
  <div
    v-if="isSearch || props.withDropdown"
    class="d-flex bg-white p-10 border-top-1-solid-secondary-lighter border-left-1-solid-secondary-lighter border-right-1-solid-secondary-lighter">
    <div class="d-flex flex-wrap-wrap justify-content-space-between w-p-100">
      <div class="d-flex align-items-center">
        <SelectCustom
          v-if="props.withDropdown && !responsiveStore.isMobile"
          :placeholder="props.selects.placeholder"
          :show="showSelect === props.selects.variable"
          :label="props.selects.label"
          :error="props.selects.error"
          :list="props.selects.select.list"
          :error-msg="props.selects.errorMsg"
          :ro-value="showSelect"
          :with-error="false"
          @mouseleave="showSelect = props.selects.default"
          @on-click="showSelect = props.selects.variable"
          @select="selectAction($event)"
          @on-remove="selectAction({})">
          <template #autocompleteitem="prop">
            {{
              props.selects.select.labelItem
                ? prop.data[selects.select.labelItem]
                : props.selects.select.labelCombine(prop.data)
            }}
          </template>
        </SelectCustom>
        <Input
          v-if="isSearch"
          v-model="searchValue"
          :placeholder="props.searchPlaceholder"
          class="w-max-200 w-min-200"
          :loading="false"
          :with-error="false"
          @keyup="setTime()"
          @keydown="clearTime()">
          <!-- <template #right-icon>
            <IconCustom
              icon="search"
              :size="18"
              type="bold"
              class="e-icon"
              color="primary"
            />
            </template> -->
        </Input>
        <ButtonCustom v-if="isSearch" min-width="80">
          <div class="d-flex align-items-center">
            <IconCustom
              icon="search"
              :size="18"
              type="bold"
              class="icon"
              color="white" />
            <p class="color-white m-5-left">Cari</p>
          </div>
        </ButtonCustom>
      </div>
      <div class="d-flex align-items-center">
        <ButtonCustom
          v-if="props.withFilter"
          color="neutral"
          :icon="{
            name: 'filter2',
            color: 'black',
            size: 18,
            isActive: true,
            type: 'bold',
          }"
          class="h-max-20 h-min-20"
          @click="emits('onFilter')">
          {{ `${!responsiveStore.isMobile ? 'Filter' : ''}` }}
        </ButtonCustom>
      </div>
    </div>
  </div>
  <div class="table">
    <table class="position-relative">
      <TheadCustom v-if="data.length > 0" :columns="columns" />

      <tr v-for="(item, index) in data" :key="`row-${item.id}`">
        <template v-for="c in columns" :key="`column-${c}`">
          <FieldCustom :label="c.label" :class-name="c.class">
            <slot :name="c.fieldName" :row="item" :index="index">
              <template v-if="c.fieldName === 'index'">
                {{ curNumber(index) }}
              </template>
              <template v-else>
                {{ item[c.fieldName] || '-' }}
              </template>
            </slot>
          </FieldCustom>
        </template>
      </tr>

      <tr v-if="props.loading || loading" class="table-loading">
        <td :colspan="columns.length" class="p-32-y">
          <div
            class="w-p-100 d-flex flex-direction-column align-items-center justify-content-center">
            <img src="@/images/icons/loader.svg" />
          </div>
          <div class="m-8-top d-flex align-items-center justify-content-center">
            Mengambil data...
          </div>
        </td>
      </tr>

      <tr v-if="data.length === 0">
        <td :colspan="columns.length">
          <div
            class="w-p-100 d-flex flex-direction-column align-items-center justify-content-center">
            <img
              src="@/images/icons/empty-state.svg"
              alt=""
              class="w-max-100 w-min-100" />
            <template v-if="searchValue">
              <p class="fw-600">Data tidak ditemukan</p>
              <p class="fw-400 p-10-bottom">
                Silahkan lakukan pencarian dengan kata kunci lain
              </p>
            </template>
            <slot v-else name="emptyData">
              <p class="fw-600">Data Belum Tersedia</p>
              <p class="fw-400 p-10-bottom">
                Daftar {{ label }} akan tampil disini
              </p>
            </slot>
          </div>
        </td>
      </tr>
    </table>
    <PaginationCustom
      v-if="props.listData != null && withPagination"
      :request="props.request"
      :data="props.listData"
      @set-page="onSetPage($event)"
      @set-show="(item) => emits('setShow', item)" />
  </div>
</template>
