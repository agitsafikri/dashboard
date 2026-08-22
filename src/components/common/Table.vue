<script setup lang="ts">
import chevronLeft from 'icons/ChevronLeft.vue';
import chevronRight from 'icons/ChevronRight.vue';
import magnify from 'icons/Magnify.vue';
import menuSwap from 'icons/MenuSwap.vue';
import menuDown from 'icons/MenuDown.vue';
import menuUp from 'icons/MenuUp.vue';

export interface columnInterface {
  label: string;
  fieldName: string;
  isSortable: boolean;
  class?: string;
}
interface paginationInterface {
  page: number;
  show: number;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
  totalPage: number;
}
interface propsInterface {
  columns: columnInterface[];
  listData: any[];
  pagination?: paginationInterface;
  loading: boolean;
  search?: string;
  isWithHeader?: boolean;
  isWithFooter?: boolean;
  isWithCheckbox?: boolean;
  isWithTableAction?: boolean;
  isOverflowX?: boolean;
  isWithSearchCategory?: boolean;
  searchCategory?: { name: string; value: string };
  searchCategorylist?: any[];
}

const props = withDefaults(defineProps<propsInterface>(), {
  columns: () => [],
  listData: () => [],
  pagination: () => ({
    page: 1,
    show: 10,
    sortBy: 'produk',
    sortDirection: 'desc',
    totalPage: 1,
  }),
  loading: false,
  search: '',
  isWithHeader: true,
  isWithFooter: true,
  isWithCheckbox: false,
  isWithTableAction: true,
  isOverflowX: false,
  isWithSearchCategory: false,
  searchCategory: () => ({ name: 'Semua', value: '' }),
  searchCategoryList: () => [],
});

const emits = defineEmits([
  'setShow',
  'setPage',
  'setSort',
  'setSelectAll', // emit array id terpilih saat selectAll
  'setSelect', // emit array id terpilih saat pilih row
  'search',
  'setSearchCategory',
]);
const searchValue = ref('');
const typingTimer: any = ref(null);
const selectedRows = ref<Set<number | string>>(new Set()); // simpan id row terpilih
const searchCategoryValue = ref('');
const searchCategoryName = ref('');

const resetSelectedRows = () => {
  selectedRows.value.clear();
  emits('setSelectAll', []);
};

const onSetPage = (page: number) => {
  resetSelectedRows();
  emits('setPage', page);
};

const onSetShow = (show: number) => {
  resetSelectedRows();
  emits('setShow', show);
};

const onSetSort = (sortBy: string, sortDirection: 'asc' | 'desc') => {
  resetSelectedRows();
  emits('setSort', sortBy, sortDirection);
};

const onSearch = () => {
  resetSelectedRows();
  emits('search', searchValue.value);
};

const handleWithCheckbox = () => {
  if (props.isWithCheckbox) {
    props.columns.unshift({
      label: 'checkbox',
      fieldName: 'checkbox',
      isSortable: false,
    });
  }
};

const clearTime = () => {
  if (typingTimer.value) {
    clearTimeout(typingTimer.value);
  }
};

const handleTimer = () => {
  clearTime();
  typingTimer.value = setTimeout(() => {
    onSearch();
  }, 500);
};

// Toggle select per row
const onToggleRow = (row: any, index: number) => {
  const key = row.id ?? index; // fallback ke index kalau tidak ada id
  if (selectedRows.value.has(key)) {
    selectedRows.value.delete(key);
  } else {
    selectedRows.value.add(key);
  }
  emits('setSelect', Array.from(selectedRows.value));
};

// Toggle select all
const onToggleSelectAll = (checked: boolean) => {
  selectedRows.value.clear();
  if (checked) {
    props.listData.forEach((row, index) => {
      const key = row.id ?? index;
      selectedRows.value.add(key);
    });
  }
  emits('setSelectAll', Array.from(selectedRows.value));
};

// Computed buat status checkbox "Select All"
const isAllSelected = computed(() => {
  return (
    props.listData.length > 0 &&
    props.listData.every((row, index) =>
      selectedRows.value.has(row.id ?? index)
    )
  );
});

const onSetSearchCategory = (data: any) => {
  searchCategoryValue.value = data.value;
  searchCategoryName.value = data.name;
  emits('setSearchCategory', searchCategoryValue.value);
};

// debounce pencarian: ikut setiap perubahan nilai (termasuk paste), bukan keyup
watch(searchValue, () => {
  handleTimer();
});

watch(
  () => props.isWithCheckbox,
  () => {
    handleWithCheckbox();
  },
  { immediate: true }
);

watch(
  () => props.searchCategory,
  () => {
    searchCategoryValue.value = props.searchCategory.value;
    searchCategoryName.value = props.searchCategory.name;
  },
  { immediate: true }
);
</script>

<template>
  <div class="table-action" v-if="isWithTableAction">
    <slot name="additional-action" class="additional-action">
      <div></div>
    </slot>
    <div class="search">
      <SelectCustom
        class="search-category"
        v-if="isWithSearchCategory"
        :list="searchCategorylist"
        :selected="searchCategoryValue"
        :ro-value="searchCategoryName"
        :with-message="false"
        @select="onSetSearchCategory($event)" />
      <!-- sengaja tanpa :loading — skeleton meng-unmount <input> dan membuat
           kursor/fokus hilang tiap kali data di-fetch -->
      <InputCustom
        placeholder="Cari"
        custom-class="white-bg"
        :with-message="false"
        field-id="search"
        field-name="search"
        v-model="searchValue">
        <template #suffix-icon="{ class: cls }">
          <magnify :class="cls" @click="onSearch()" />
        </template>
      </InputCustom>
    </div>
  </div>
  <div class="table-container" :class="{ 'overflow-x-auto': isOverflowX }">
    <table class="table-custom w-min-p-100">
      <thead v-if="isWithHeader">
        <th v-for="(column, index) in columns" :key="'column-' + index">
          <div
            class="d-flex align-items-center justify-content-center w-fit"
            v-if="column.label === 'checkbox'">
            <input
              type="checkbox"
              :checked="isAllSelected"
              @change="
                onToggleSelectAll(($event.target! as HTMLInputElement).checked)
              " />
          </div>
          <div
            class="d-flex align-items-center justify-content-center gap-4"
            v-else>
            <span>{{ column.label }}</span>
            <div
              class="sort-icon d-flex align-items-center cursor-pointer"
              v-if="column.isSortable">
              <menuUp
                v-if="
                  column.fieldName === pagination.sortBy &&
                  pagination.sortDirection === 'asc'
                "
                @click="onSetSort(column.fieldName, 'desc')"
                class="secondary w-18 h-18" />
              <menuDown
                v-else-if="
                  column.fieldName === pagination.sortBy &&
                  pagination.sortDirection === 'desc'
                "
                @click="onSetSort(column.fieldName, 'asc')"
                class="secondary w-18 h-18" />
              <menuSwap
                v-else
                class="w-18 h-18"
                @click="onSetSort(column.fieldName, 'asc')" />
            </div>
          </div>
        </th>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td :colspan="columns.length" class="p-32-y h-300">
            <div
              class="w-p-100 d-flex flex-direction-column align-items-center justify-content-center">
              <div class="spinner w-30 h-30" />
            </div>
            <div
              class="m-8-top d-flex align-items-center justify-content-center">
              Mengambil data...
            </div>
          </td>
        </tr>
        <tr v-else-if="listData.length === 0">
          <td :colspan="columns.length" class="p-32-y h-300">
            <div
              class="m-8-top d-flex align-items-center justify-content-center">
              {{ search ? 'Data tidak ditemukan' : 'Belum ada data' }}
            </div>
          </td>
        </tr>
        <tr v-else v-for="(item, index) in listData" :key="'row-' + index">
          <template v-for="c in columns" :key="`column-${c}`">
            <td :data-label="c.label" :class="c.class">
              <slot :name="c.fieldName" :row="item" :index="index">
                <template v-if="c.fieldName === 'checkbox'">
                  <div
                    class="d-flex align-items-center justify-content-center w-fit">
                    <input
                      type="checkbox"
                      :checked="selectedRows.has(item.id ?? index)"
                      @change="onToggleRow(item, index)" />
                  </div>
                </template>
                <template v-else>
                  {{ item[c.fieldName] || '-' }}
                </template>
              </slot>
            </td>
          </template>
        </tr>
      </tbody>
    </table>
  </div>
  <div
    class="pagination d-flex justify-content-space-between fz-px-14 m-16-top"
    v-if="isWithFooter && listData.length > 0 && !loading">
    <div class="show-control d-flex align-items-center">
      <div class="show-label">Menampilkan</div>
      <div class="show-select m-4-x">
        <select
          class="w-fit white-bg p-4-x p-4-y"
          v-model="pagination.show"
          @change="onSetShow(pagination.show)">
          <option value="10">10</option>
          <option value="25">25</option>
          <option value="50">50</option>
          <option value="100">100</option>
        </select>
      </div>
      <div class="show-label">data</div>
    </div>
    <div class="pagination-control d-flex align-items-center">
      <button
        class="prev-page btn-neutral-outline w-fit d-flex align-items-center justify-content-center p-8-x p-5-y"
        :disabled="pagination.page === 1"
        @click="onSetPage(pagination.page - 1)">
        <chevron-left />
      </button>
      <div
        class="pagination-select d-flex align-items-center border-1-solid-neutral-6 m-4-x p-4-y p-4-x">
        <select
          class="w-fit white-bg border-none p-0"
          v-model="pagination.page"
          @change="onSetPage(pagination.page)">
          <option v-for="i in pagination.totalPage" :key="i" :value="i">
            {{ i }}
          </option>
        </select>
        <div class="pagination-label">dari {{ pagination.totalPage }}</div>
      </div>
      <button
        class="prev-page btn-neutral-outline w-fit d-flex align-items-center justify-content-center p-8-x p-5-y"
        :disabled="pagination.page === pagination.totalPage"
        @click="onSetPage(pagination.page + 1)">
        <chevron-right />
      </button>
    </div>
  </div>
</template>
