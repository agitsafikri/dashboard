<script lang="ts" setup>
import menuDown from 'icons/MenuDown.vue';
import menuUp from 'icons/MenuUp.vue';
interface listInterface {
  name: string;
  value: string | number | boolean;
  disabled?: boolean;
  reason?: string | null;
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
  selected?: any;
  isChild?: any;
  loading?: boolean;
  withClearData?: boolean;
  isCombobox?: boolean;
  withMessage?: boolean;
  messageType?: string | 'error' | 'info';
  customClass?: string;
  fieldId?: string;
  fieldName?: string;
  isFindExternal?: boolean;
  isAllowAdd?: boolean;
  modelValue?: string;
  /** masih ada halaman opsi berikutnya (daftar yang dipasok server) */
  hasMore?: boolean;
  /**
   * Sedang memuat opsi. Sengaja terpisah dari `loading`: `loading` menukar
   * seluruh input dengan skeleton, yang di tengah pengetikan membongkar
   * elemennya dan melempar fokus user keluar.
   */
  optionsLoading?: boolean;
}
const props = withDefaults(defineProps<propsInterface>(), {
  roValue: '',
  required: false,
  label: '',
  placeholder: '',
  withMessage: true,
  errorMsg: '',
  selected: '',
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
  isFindExternal: false,
  isAllowAdd: false,
  modelValue: '',
  hasMore: false,
  optionsLoading: false,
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
  'findExternal',
  'loadMore',
]);

const searchValue = ref('');
const filterredList: Ref<listInterface[]> = ref([]);
const typingTimer: any = ref(null);
const showDropdown = ref(false);

/**
 * Penanda supaya isi kotak yang datang dari pilihan terpilih tidak
 * disalahartikan sebagai ketikan user — tanpa ini setiap pilihan yang
 * masuk akan membuka daftar dan menyaringnya dengan namanya sendiri.
 */
let isSyncingRoValue = false;

const clearTime = () => {
  if (typingTimer.value) {
    clearTimeout(typingTimer.value);
  }
};

const onSearch = (value: string) => {
  if (!value) return (filterredList.value = props.list!);

  if (props.isFindExternal) {
    emits('findExternal', value);
    return;
  }

  const keyword = value.toLowerCase();
  // Sebagian daftar hanya punya value (dropdown merender value sebagai
  // label bila name kosong); tanpa cadangan ini item seperti itu melempar
  // saat disaring.
  filterredList.value = props.list!.filter((item: any) =>
    String(item?.name ?? item?.value ?? '')
      .toLowerCase()
      .includes(keyword)
  );
};
const selectData = (e: any) => {
  showDropdown.value = false;
  emits('select', e);
};
const blur = (e: any) => {
  emits('blur', e);

  if (!props.isCombobox) return;

  showDropdown.value = false;
  // Kata kunci yang tidak jadi dipilih dikembalikan ke nilai terpilih.
  // Dibiarkan, kotaknya menampilkan "kao" seolah itulah produk yang
  // tersimpan, padahal form masih memegang pilihan lama.
  isSyncingRoValue = true;
  searchValue.value = props.roValue ?? '';
  nextTick(() => {
    isSyncingRoValue = false;
  });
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
    isSyncingRoValue = true;
    searchValue.value = props.roValue ?? '';
    nextTick(() => {
      isSyncingRoValue = false;
    });
  },
  { immediate: true }
);

/**
 * Penyaringan mengikuti isi kotaknya, bukan event keyup. keyup melewatkan
 * tempel lewat mouse, perubahan dari IME, dan tombol hapus bawaan
 * peramban — tiga cara yang membuat pencarian terasa mati padahal
 * teksnya berubah.
 */
watch(searchValue, (value) => {
  if (!props.isCombobox || isSyncingRoValue) return;

  emits('update:modelValue', value);
  // Mengetik selalu membuka daftarnya: hasil saringan yang tersembunyi
  // sama saja dengan pencarian yang tidak bekerja.
  showDropdown.value = true;

  clearTime();
  typingTimer.value = setTimeout(() => onSearch(value), 300);
});

watch(showDropdown, (isOpen) => {
  // Dibuka ulang selalu menampilkan daftar penuh, bukan sisa saringan
  // pencarian sebelumnya.
  if (isOpen && props.isCombobox) filterredList.value = props.list!;
});
</script>

<template>
  <InputCustom
    :custom-class="
      error && !disabled
        ? 'error'
        : disabled
          ? 'cursor-not-allowed'
          : '' + 'white-bg cursor-pointer ' + customClass
    "
    :disabled="disabled"
    :readonly="readonly || !isCombobox"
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
    @click.prevent="
      readonly || disabled
        ? ''
        : (showDropdown = isCombobox ? true : !showDropdown)
    "
    @blur="blur">
    <template #suffix-icon="{ class: cls }" v-if="!showDropdown">
      <menuDown :class="cls" />
    </template>
    <template #suffix-icon="{ class: cls }" v-else>
      <menuUp :class="cls" />
    </template>
    <!-- mousedown ditahan supaya input tidak kehilangan fokus sebelum klik
         item terbaca; blur yang menutup daftar jadi tidak mendahului
         pilihannya. Menutup lewat mouseleave hanya untuk mode non-combobox:
         saat mengetik, daftar yang menyusut karena tersaring akan lepas
         dari bawah kursor dan menutup dirinya sendiri. -->
    <div
      v-if="showDropdown"
      class="dropdown-custom"
      :class="{ 'is-server-list': isFindExternal }"
      :style="label ? 'margin-top: 4rem' : ''"
      @mouseleave="isCombobox ? null : (showDropdown = false)">
      <div
        v-if="optionsLoading && filterredList.length === 0"
        class="no-data">
        Memuat...
      </div>
      <div
        v-else-if="isAllowAdd && searchValue && filterredList.length === 0"
        class="dropdown-item"
        :class="searchValue === selected ? 'selected' : ''"
        @mousedown.prevent
        @click.prevent="
          selectData({
            name: searchValue,
            value: searchValue,
          })
        ">
        {{ searchValue }}
      </div>
      <div
        v-else-if="filterredList.length === 0 && !isAllowAdd"
        class="no-data">
        Data tidak ditemukan
      </div>
      <div
        v-else
        v-for="(data, index) in filterredList"
        :key="`data-${index}`"
        :ref="`data-item-${index}`"
        class="dropdown-item"
        :class="[
          data.value === selected ? 'selected' : '',
          data.disabled ? 'is-disabled' : '',
        ]"
        :aria-disabled="data.disabled ? 'true' : undefined"
        @mousedown.prevent
        @click.prevent="
          !data.disabled &&
            selectData({
              ...data,
              name: data.name ? data.name : data.value,
            })
        ">
        {{ data.name ? data.name : data.value }}
      </div>
      <div
        v-if="optionsLoading && filterredList.length > 0"
        class="no-data">
        Memuat...
      </div>
      <!-- Tombol, bukan gulir sampai dasar: daftarnya bisa ratusan dan
           pemuatan otomatis membuat user sulit berhenti di tempat yang ia
           mau. mousedown ditahan supaya input tidak kehilangan fokus
           sebelum kliknya terbaca. -->
      <div
        v-else-if="hasMore"
        class="dropdown-more"
        @mousedown.prevent
        @click.prevent="emits('loadMore')">
        Muat lebih banyak
      </div>
    </div>
  </InputCustom>
</template>

<style lang="scss" scoped>
/*
 * .dropdown-custom global dibatasi max-height 100px — tiga baris. Cukup
 * untuk daftar pendek yang dimuat sekaligus, tapi tidak untuk daftar yang
 * dipasok server halaman demi halaman.
 *
 * Tingginya tetap dijaga di bawah tinggi satu halaman opsi: daftar yang
 * lebih pendek dari batas ini tidak punya scroll sendiri, dan gulirannya
 * jatuh ke elemen di belakangnya.
 */
.dropdown-custom.is-server-list {
  max-height: 220px;
  overscroll-behavior: contain;
}

.dropdown-more {
  padding: 0.5rem 1rem;
  text-align: center;
  font-weight: bold;
  cursor: pointer;

  &:hover {
    background-color: rgba(0, 0, 0, 0.04);
  }
}

.dropdown-item.is-disabled {
  color: #9ca3af;
  cursor: not-allowed;
  background: transparent;
}
</style>
