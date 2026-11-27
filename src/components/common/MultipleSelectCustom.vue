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
  /**
   * Menaruh chip terpilih di bawah input, bukan di atasnya. Opt-in supaya
   * pemakai lama tidak ikut berubah; lihat catatan di template.
   */
  chipsBelow?: boolean;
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
  chipsBelow: false,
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
const searchKeyword = ref('');
const typingTimer: any = ref(null);
const showDropdown = ref(false);

/**
 * Penanda supaya isi kotak yang datang dari luar tidak disalahartikan sebagai
 * ketikan user — tanpa ini setiap nilai yang masuk akan membuka daftarnya.
 */
let isSyncingRoValue = false;

const clearTime = () => {
  if (typingTimer.value) {
    clearTimeout(typingTimer.value);
  }
};

// Dihitung ulang, bukan ref yang dimutasi: opsi yang chip-nya dihapus kembali
// muncul, dan opsi yang sudah terpilih tidak pernah tampil dua kali.
const filterredList = computed<listInterface[]>(() => {
  const selectedValues = (props.selected ?? []).map((item) => item.value);
  const keyword = searchKeyword.value.trim().toLowerCase();

  return (props.list ?? []).filter(
    (item) =>
      !selectedValues.includes(item.value) &&
      (!keyword ||
        String(item?.name ?? item?.value ?? '')
          .toLowerCase()
          .includes(keyword))
  );
});

/** Mengosongkan kotak pencarian tanpa dianggap sebagai ketikan user. */
const clearKeyword = () => {
  clearTime();
  isSyncingRoValue = true;
  searchValue.value = '';
  searchKeyword.value = '';
  nextTick(() => {
    isSyncingRoValue = false;
  });
};

const selectData = (e: any) => {
  // Daftar sengaja dibiarkan terbuka: ini pilihan jamak, dan menutupnya tiap
  // satu item berarti membuka-tutup sebanyak jumlah yang ingin dipilih.
  // Kata kunci ikut dibersihkan supaya daftar kembali utuh untuk pilihan
  // berikutnya.
  clearKeyword();

  emits('select', e);
};

const blur = (e: any) => {
  emits('blur', e);

  // Penutup satu-satunya sejak mouseleave dilepas. Klik pada item tidak sampai
  // ke sini karena dropdown menahan mousedown, jadi fokusnya tidak lepas.
  showDropdown.value = false;

  clearKeyword();
};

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
 * tempel lewat mouse, perubahan dari IME, dan tombol hapus bawaan peramban —
 * tiga cara mengubah teks yang membuat pencarian terasa mati.
 */
watch(searchValue, (value) => {
  if (isSyncingRoValue) return;

  // Mengetik selalu membuka daftarnya: hasil saringan yang tersembunyi sama
  // saja dengan pencarian yang tidak bekerja.
  showDropdown.value = true;

  clearTime();
  typingTimer.value = setTimeout(() => {
    searchKeyword.value = value;
  }, 300);
});

onUnmounted(clearTime);
</script>

<template>
  <div class="multiple-select" v-if="!readonly">
    <label v-if="label" :for="fieldId">
      {{ label }} <span class="danger" v-if="required">*</span>
    </label>

    <!--
      Bawaannya chip di atas input: daftar opsi melayang menutupi apa pun
      yang ada di bawah input, sehingga chip yang baru dipilih tersembunyi
      persis saat daftarnya dibiarkan terbuka.

      `chipsBelow` menukar urutannya lewat `order`, bukan dengan
      menggandakan markup — akar komponen ini memang flex kolom, jadi satu
      aturan sudah cukup dan chipnya tetap satu blok di DOM. Yang memilih
      mode itu menerima konsekuensi di atas: chip tertutup selama daftar
      opsi terbuka.
    -->
    <div
      v-if="selected.length > 0"
      class="selected-items d-flex flex-wrap-wrap gap-8"
      :class="{ 'chips-below': chipsBelow }">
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

    <InputCustom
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
      :loading="loading"
      :required="required"
      :field-id="fieldId"
      :field-name="fieldName"
      @click.prevent="showDropdown = true"
      @blur="blur">
      <template #suffix-icon="{ class: cls }">
        <magnify :class="cls" />
      </template>
      <!--
        mousedown ditahan di tiap item, bukan di kotaknya: menahan di kotak
        ikut membatalkan seretan batang gulir. Yang dicegah adalah input
        kehilangan fokus sebelum klik item terbaca, supaya blur yang menutup
        daftar tidak mendahului pilihannya.

        Penutupan lewat mouseleave dilepas: daftar yang menyusut karena
        tersaring akan lepas dari bawah kursor dan menutup dirinya sendiri di
        tengah pencarian.
      -->
      <div v-if="showDropdown" class="dropdown-custom">
        <div v-if="filterredList.length === 0" class="no-data">
          Data tidak ditemukan
        </div>
        <div
          v-for="(data, index) in filterredList"
          :key="`data-${index}`"
          class="dropdown-item"
          @mousedown.prevent
          @click.prevent="selectData(data)">
          {{ data.name }}
        </div>
      </div>
    </InputCustom>
  </div>
</template>

<style lang="scss" scoped>
.multiple-select {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;

  > label {
    font-size: 0.8rem;
  }
}

/*
 * .dropdown-custom global dibatasi max-height 100px — cukup untuk tiga baris,
 * sementara daftar di sini bisa puluhan opsi. Dilonggarkan hanya untuk
 * komponen ini.
 *
 * Angkanya sengaja tetap di bawah tinggi daftar yang panjang. Kalau max-height
 * melampaui isinya, daftar tidak punya scroll sendiri dan gulirannya jatuh ke
 * elemen di belakangnya — modal ikut bergerak, dan pemuatan halaman berikutnya
 * yang bersandar pada posisi gulir daftar tidak akan pernah terpicu.
 */
.multiple-select :deep(.dropdown-custom) {
  max-height: 200px;
  /* Sampai di ujung daftar, gulirannya berhenti di sini — tidak diteruskan ke
     modal di belakangnya. */
  overscroll-behavior: contain;
}

/*
 * Akar komponen ini flex kolom, dan semua anaknya ber-order 0 sehingga
 * urutannya mengikuti DOM. Menaikkan order chip ke 1 memindahkannya ke
 * belakang input tanpa menyentuh markup.
 */
.selected-items.chips-below {
  order: 1;
}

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
