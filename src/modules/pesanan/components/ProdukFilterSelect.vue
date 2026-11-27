<script setup lang="ts">
import magnify from 'icons/Magnify.vue';
import menuDown from 'icons/MenuDown.vue';
import menuUp from 'icons/MenuUp.vue';
import close from 'icons/Close.vue';

interface optionInterface {
  name: string;
  value: any;
}

interface propsInterface {
  /** opsi yang sudah dimuat dari server */
  options?: optionInterface[];
  /** produk yang sedang dipilih */
  selected?: optionInterface[];
  /** sedang memuat halaman opsi */
  loading?: boolean;
  /** masih ada halaman opsi berikutnya */
  hasMore?: boolean;
  /** 0 berarti tanpa batas */
  maxSelected?: number;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}

const props = withDefaults(defineProps<propsInterface>(), {
  options: () => [],
  selected: () => [],
  loading: false,
  hasMore: false,
  maxSelected: 0,
  label: 'Produk',
  placeholder: 'Pilih Produk',
  disabled: false,
});

const emits = defineEmits<{
  /** kata kunci untuk dicari ke server; '' berarti kembali ke daftar penuh */
  (e: 'search', keyword: string): void;
  (e: 'loadMore'): void;
  (e: 'select', option: optionInterface): void;
  (e: 'remove', value: any): void;
  (e: 'clear'): void;
}>();

const rootRef = ref<HTMLElement | null>(null);
const showDropdown = ref(false);

/** kata kunci untuk server — menyaring daftar opsi di dalam dropdown */
const optionKeyword = ref('');
/**
 * Kata kunci kedua, murni lokal: menyaring chip yang sudah dipilih. Keduanya
 * sengaja berdiri sendiri — saat sudah memilih puluhan produk, mencari di
 * antara pilihan sendiri adalah kebutuhan yang berbeda dari mencari produk
 * baru ke server.
 */
const chipKeyword = ref('');

let searchTimer: any = null;

const selectedValues = computed(
  () => new Set(props.selected.map((item) => item.value))
);

const isLimitReached = computed(
  () => props.maxSelected > 0 && props.selected.length >= props.maxSelected
);

const summaryText = computed(() =>
  props.selected.length > 0 ? `${props.selected.length} Produk Dipilih` : ''
);

const visibleChips = computed(() => {
  const keyword = chipKeyword.value.trim().toLowerCase();
  if (!keyword) return props.selected;

  return props.selected.filter((item) =>
    String(item.name ?? '')
      .toLowerCase()
      .includes(keyword)
  );
});

const isChecked = (option: optionInterface) =>
  selectedValues.value.has(option.value);

const isDisabledOption = (option: optionInterface) =>
  isLimitReached.value && !isChecked(option);

const toggleDropdown = () => {
  if (props.disabled) return;

  showDropdown.value = !showDropdown.value;
};

const toggleOption = (option: optionInterface) => {
  if (isChecked(option)) return emits('remove', option.value);

  // Batas ditegakkan backend. Di sini baris yang belum tercentang memang sudah
  // dinonaktifkan saat batasnya tercapai, jadi ini jaring terakhir saja.
  if (isLimitReached.value) return;

  emits('select', option);
};

watch(optionKeyword, (value) => {
  if (searchTimer) clearTimeout(searchTimer);

  // Debounce 300ms: tanpa ini tiap huruf berarti satu permintaan ke server.
  searchTimer = setTimeout(() => emits('search', value.trim()), 300);
});

onClickOutside(rootRef, () => {
  showDropdown.value = false;
});

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<template>
  <div class="produk-filter" ref="rootRef">
    <label v-if="label" class="produk-filter-label">{{ label }}</label>

    <!--
      Pemicunya hanya menampilkan ringkasan, bukan kotak ketik: pencariannya ada
      di dalam dropdown. Satu kotak untuk dua peran — menampilkan pilihan
      sekaligus menerima kata kunci — membuat keduanya saling menghapus.
    -->
    <div class="produk-filter-trigger">
      <input
        type="text"
        readonly
        class="white-bg"
        :class="disabled ? 'cursor-not-allowed' : 'cursor-pointer'"
        :value="summaryText"
        :placeholder="placeholder"
        :disabled="disabled"
        @click="toggleDropdown" />
      <menuUp v-if="showDropdown" class="suffix-icon" @click="toggleDropdown" />
      <menuDown v-else class="suffix-icon" @click="toggleDropdown" />

      <div
        v-if="showDropdown"
        class="produk-filter-dropdown white-bg border-1-solid-neutral-6">
        <div class="p-8 border-bottom-1-solid-neutral">
          <InputCustom
            v-model="optionKeyword"
            custom-class="white-bg"
            placeholder="Cari produk"
            field-id="cari-opsi-produk"
            field-name="cari-opsi-produk"
            :with-message="false">
            <template #suffix-icon="{ class: cls }">
              <magnify :class="cls" />
            </template>
          </InputCustom>
        </div>

        <div class="produk-filter-options">
          <div
            v-if="loading && options.length === 0"
            class="produk-filter-empty fz-px-12 neutral-500">
            Memuat...
          </div>
          <div
            v-else-if="options.length === 0"
            class="produk-filter-empty fz-px-12 neutral-500">
            {{ optionKeyword ? 'Produk tidak ditemukan.' : 'Belum ada produk.' }}
          </div>

          <label
            v-for="option in options"
            :key="`produk-${option.value}`"
            class="produk-filter-option d-flex align-items-center gap-8"
            :class="[
              isChecked(option) ? 'primary fw-bold' : '',
              isDisabledOption(option) ? 'disabled' : '',
            ]">
            <input
              type="checkbox"
              :checked="isChecked(option)"
              :disabled="isDisabledOption(option)"
              @change="toggleOption(option)" />
            <span>{{ option.name }}</span>
          </label>

          <!--
            Tombol, bukan gulir sampai dasar: daftar produk bisa ratusan, dan
            pemuatan otomatis membuat user sulit berhenti di tempat yang ia mau.
          -->
          <div
            v-if="hasMore"
            class="produk-filter-more p-8 border-top-1-solid-neutral">
            <ButtonCustom
              type="text"
              color="primary"
              :loading="loading"
              @click="emits('loadMore')">
              <span class="fz-px-12 fw-bold">Muat lebih banyak</span>
            </ButtonCustom>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="selected.length > 0"
      class="produk-filter-selected m-8-top p-8 border-1-solid-neutral-6">
      <div class="d-flex align-items-center gap-8 m-8-bottom">
        <div class="flex-grow-1">
          <InputCustom
            v-model="chipKeyword"
            custom-class="white-bg"
            placeholder="Cari Produk"
            field-id="cari-produk-terpilih"
            field-name="cari-produk-terpilih"
            :with-message="false">
            <template #suffix-icon="{ class: cls }">
              <magnify :class="cls" />
            </template>
          </InputCustom>
        </div>
        <ButtonCustom type="outline" color="neutral" @click="emits('clear')">
          <span class="fz-px-12">Clear All</span>
        </ButtonCustom>
      </div>

      <div class="d-flex flex-wrap-wrap gap-8">
        <div
          v-for="item in visibleChips"
          :key="`chip-${item.value}`"
          class="produk-filter-chip white-bg border-1-solid-neutral-6 d-flex align-items-center gap-4 p-6">
          <span class="fz-px-12">{{ item.name }}</span>
          <close
            class="danger cursor-pointer"
            @click="emits('remove', item.value)" />
        </div>
      </div>

      <p
        v-if="chipKeyword && visibleChips.length === 0"
        class="fz-px-12 neutral-500">
        Tidak ada produk terpilih yang cocok.
      </p>

      <p v-if="isLimitReached" class="fz-px-12 secondary m-8-top">
        Maksimal {{ maxSelected }} produk dapat dipilih.
      </p>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.produk-filter {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;

  .produk-filter-label {
    font-size: 0.8rem;
  }

  .produk-filter-trigger {
    position: relative;

    input {
      padding-right: 2rem;
    }

    .suffix-icon {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      cursor: pointer;
      height: 1rem;
      width: 1rem;
    }
  }

  /*
   * Berpaut ke .produk-filter-trigger, bukan ke akar komponen: akar juga
   * memuat panel chip di bawahnya, sehingga `top: 100%` dari sana akan
   * menjatuhkan daftar opsi di bawah seluruh daftar terpilih. Menutupi panel
   * chip justru yang diinginkan.
   *
   * Daftar opsi tidak memakai .dropdown-custom global: di sana max-height
   * dipatok 100px — tiga baris — sementara daftar ini memang untuk digulir.
   * Tingginya tetap dijaga di bawah tinggi satu halaman opsi supaya daftarnya
   * punya scroll sendiri dan gulirannya tidak jatuh ke modal di belakangnya.
   */
  .produk-filter-dropdown {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    right: 0;
    z-index: 5;
    border-radius: 5px;
    overflow: hidden;

    .produk-filter-options {
      max-height: 260px;
      overflow-y: auto;
      overscroll-behavior: contain;
    }

    .produk-filter-empty {
      padding: 0.75rem 1rem;
    }

    .produk-filter-option {
      padding: 0.5rem 1rem;
      font-size: 0.8rem;
      cursor: pointer;

      input {
        width: auto;
        cursor: pointer;
      }

      &:hover {
        background-color: rgba(0, 0, 0, 0.04);
      }

      &.disabled {
        cursor: not-allowed;
        opacity: 0.5;

        input {
          cursor: not-allowed;
        }
      }
    }

    .produk-filter-more {
      display: flex;
      justify-content: center;
    }
  }

  .produk-filter-selected {
    border-radius: 5px;

    .produk-filter-chip {
      border-radius: 5px;
    }
  }
}
</style>
