<script setup lang="ts">
import calendar from 'icons/Calendar.vue';
import close from 'icons/Close.vue';
import moment from 'moment';
import {
  dateRangeShortcuts,
  matchDateRangeShortcut,
  resolveDateRangeShortcut,
} from '~/functions/dateRange';
import { formatDate, formatDateTime } from '~/functions/moment';

/**
 * Nilai pengosong rentang. Sengaja bukan string kosong: string kosong juga
 * berarti "tidak ada pintasan yang cocok" (rentang yang dipilih manual lewat
 * kalender), dan keduanya tidak boleh tertukar.
 */
const EMPTY_VALUE = 'none';

interface propsInterface {
  label?: string;
  modelValue: { start: string; end: string } | null;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  customClass?: string;
  calendarMode?: 'date' | 'dateTime';
  /**
   * Mengganti popover bawaan v-calendar dengan panel sendiri: daftar pintasan
   * di kiri, kalender di kanan, dan tombol Batal/Terapkan di bawah. Opt-in
   * supaya pemakai lama tetap berperilaku persis seperti sebelumnya, yaitu
   * langsung menerapkan begitu rentang lengkap dipilih.
   */
  withShortcuts?: boolean;
  /** Menambah pilihan pengosong rentang di puncak daftar pintasan. */
  withEmpty?: boolean;
  emptyLabel?: string;
  /** Jumlah bulan yang ditampilkan berdampingan. */
  columns?: number;
}

const props = withDefaults(defineProps<propsInterface>(), {
  label: '',
  placeholder: 'Pilih Periode',
  disabled: false,
  required: false,
  customClass: '',
  calendarMode: 'date',
  withShortcuts: false,
  withEmpty: false,
  emptyLabel: 'Semua Periode',
  columns: 1,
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

const outputFormat = computed(() =>
  props.calendarMode === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'
);

const stringifiedDate = computed(() => {
  if (!range.value || !range.value.start || !range.value.end) return '';
  const formatFunc =
    props.calendarMode === 'date' ? formatDate : formatDateTime;
  return `${formatFunc(range.value.start)} - ${formatFunc(range.value.end)}`;
});

const toPayload = (value: { start: Date; end: Date } | null) =>
  value && value.start && value.end
    ? {
        start: moment(value.start).format(outputFormat.value),
        end: moment(value.end).format(outputFormat.value),
      }
    : null;

const onInput = (val: any) => {
  emits('update:modelValue', toPayload(val));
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

/* ===================== mode panel (withShortcuts) ===================== */

const fieldRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const isOpen = ref(false);

/**
 * Pilihan ditahan di sini sampai Terapkan ditekan. Tanpa penahan ini setiap
 * klik pintasan langsung memicu permintaan ke server, padahal user biasanya
 * mencoba beberapa pintasan sebelum memutuskan.
 */
const draft = ref<{ start: Date; end: Date } | null>(null);

const shortcutList = computed(() =>
  props.withEmpty
    ? [{ name: props.emptyLabel, value: EMPTY_VALUE }, ...dateRangeShortcuts]
    : [...dateRangeShortcuts]
);

/**
 * Pintasan aktif dibaca dari isi draft, bukan disimpan terpisah: begitu user
 * menggeser salah satu tanggal lewat kalender atau mengubah jamnya,
 * pintasannya tidak lagi cocok dan sorotannya hilang dengan sendirinya.
 */
const activeShortcut = computed(() => {
  const payload = toPayload(draft.value);
  if (!payload) return props.withEmpty ? EMPTY_VALUE : '';

  return matchDateRangeShortcut(payload.start, payload.end, props.calendarMode);
});

/**
 * Jam bawaan: awal periode 00:00:00, akhir 23:59:59 — tanpa yang kedua, data
 * di hari terakhir periode tidak ikut terhitung.
 *
 * Tidak bisa diserahkan ke prop `rules` v-calendar: `rules` mengunci nilainya,
 * sehingga pemilih jamnya jadi mati. Yang diinginkan adalah nilai awal yang
 * masih boleh diubah, jadi penormalan dilakukan di sini dan hanya saat
 * *tanggalnya* berganti. Mengubah jam tidak mengganti tanggal, sehingga jam
 * yang sudah disetel user tidak ikut tertimpa.
 */
const dayOf = (value: Date) => moment(value).format('YYYY-MM-DD');
let lastDays = { start: '', end: '' };

const rememberDays = () => {
  lastDays = draft.value
    ? { start: dayOf(draft.value.start), end: dayOf(draft.value.end) }
    : { start: '', end: '' };
};

watch(draft, (val) => {
  if (props.calendarMode !== 'dateTime') return;
  if (!val || !val.start || !val.end) {
    lastDays = { start: '', end: '' };
    return;
  }

  const startDay = dayOf(val.start);
  const endDay = dayOf(val.end);
  if (startDay === lastDays.start && endDay === lastDays.end) return;

  const next = {
    start:
      startDay === lastDays.start
        ? val.start
        : moment(val.start).startOf('day').toDate(),
    end:
      endDay === lastDays.end ? val.end : moment(val.end).endOf('day').toDate(),
  };
  lastDays = { start: startDay, end: endDay };

  if (
    next.start.getTime() !== val.start.getTime() ||
    next.end.getTime() !== val.end.getTime()
  ) {
    draft.value = next;
  }
});

/**
 * Panel dipasang ke <body>, bukan di dalam komponen.
 *
 * Alasannya modal: `.modal-container` memakai `overflow-x: hidden` dan
 * lebarnya hanya 600px, jadi panel yang diposisikan absolut di dalamnya akan
 * terpotong. `.modal` juga memakai `backdrop-filter`, yang membuat elemen
 * `position: fixed` di dalamnya berpaut ke modal, bukan ke viewport. Keluar
 * dari pohon modal menyelesaikan keduanya sekaligus.
 */
const panelStyle = ref<Record<string, string>>({ top: '0px', left: '0px' });

const updatePosition = () => {
  const field = fieldRef.value;
  if (!field) return;

  const rect = field.getBoundingClientRect();
  const panel = panelRef.value;
  const width = panel?.offsetWidth ?? 0;
  const height = panel?.offsetHeight ?? 0;
  const margin = 8;

  let top = rect.bottom + 4;
  let left = rect.left;

  // Tidak muat ke bawah: dibalik ke atas field, dan kalau di atas pun tidak
  // muat, ditempelkan ke tepi bawah layar supaya tombolnya tetap terjangkau.
  if (height && top + height > window.innerHeight - margin) {
    const above = rect.top - 4 - height;
    top =
      above > margin
        ? above
        : Math.max(margin, window.innerHeight - margin - height);
  }

  if (width && left + width > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - margin - width);
  }

  panelStyle.value = { top: `${top}px`, left: `${left}px` };
};

const openPanel = async () => {
  if (props.disabled) return;

  draft.value = range.value ? { ...range.value } : null;
  // Jam tidak dinormalkan saat membuka: nilai yang sedang berlaku dipakai apa
  // adanya, termasuk jam yang pernah diubah sendiri oleh user.
  rememberDays();
  isOpen.value = true;

  // Dua tahap: tahap pertama menaruh panel supaya terukur, tahap kedua
  // memperbaiki letaknya setelah tingginya diketahui.
  await nextTick();
  updatePosition();
  await nextTick();
  updatePosition();
};

const closePanel = () => {
  isOpen.value = false;
};

const selectShortcut = (item: { name: string; value: string }) => {
  if (item.value === EMPTY_VALUE) {
    draft.value = null;
    lastDays = { start: '', end: '' };
    return;
  }

  const resolved = resolveDateRangeShortcut(item.value, props.calendarMode);
  if (!resolved) return;

  draft.value = {
    start: moment(resolved.start).toDate(),
    end: moment(resolved.end).toDate(),
  };
  rememberDays();
};

/**
 * Rentang kosong hanya boleh diterapkan kalau memang ada pilihan untuk
 * mengosongkannya. Tanpa penjaga ini, draft yang belum lengkap — misalnya
 * baru satu ujung yang diklik — bisa diterapkan sebagai `null`, dan pemakai
 * yang membaca `modelValue.start` tanpa pemeriksaan akan ikut gagal.
 */
const canApply = computed(() => props.withEmpty || !!toPayload(draft.value));

const applyDraft = () => {
  if (!canApply.value) return;

  emits('update:modelValue', toPayload(draft.value));
  closePanel();
};

onClickOutside(
  panelRef,
  () => {
    // Menutup tanpa menerapkan, sama seperti Batal: panel ini bermodel draft,
    // dan menerapkan diam-diam saat user mengklik ke luar akan memicu
    // permintaan yang tidak pernah ia minta.
    if (isOpen.value) closePanel();
  },
  { ignore: [fieldRef] }
);

// `capture` supaya guliran di dalam modal ikut tertangkap, bukan hanya
// guliran dokumen.
useEventListener(window, 'scroll', () => isOpen.value && updatePosition(), true);
useEventListener(window, 'resize', () => isOpen.value && updatePosition());
</script>

<template>
  <!-- ===================== panel: pintasan + Terapkan ===================== -->
  <div v-if="withShortcuts" class="input-group">
    <label v-if="label">
      {{ label }} <span class="danger" v-if="required">*</span>
    </label>

    <div class="field" ref="fieldRef" @click="openPanel">
      <input
        class="cursor-pointer"
        :class="customClass"
        :value="stringifiedDate"
        :placeholder="placeholder"
        :disabled="disabled"
        readonly />
      <calendar class="prefix-icon" />
      <close
        class="suffix-icon"
        v-if="range && !required && !disabled"
        @click.stop="onReset" />
    </div>

    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="panelRef"
        class="date-range-popover white-bg"
        :style="panelStyle">
        <div class="date-range-body">
          <ul class="date-range-shortcuts">
            <li
              v-for="item in shortcutList"
              :key="item.value"
              class="date-range-shortcut-item cursor-pointer fz-px-14"
              :class="{ 'is-active': activeShortcut === item.value }"
              @click="selectShortcut(item)">
              {{ item.name }}
            </li>
          </ul>

          <div class="date-range-calendar">
            <VDatePicker
              v-model.range="draft"
              color="indigo"
              timezone="Asia/Bangkok"
              is24hr
              borderless
              :mode="calendarMode"
              :columns="columns"
              :time-accuracy="3" />
          </div>
        </div>

        <div
          class="date-range-footer d-flex justify-content-flex-end gap-10 p-12">
          <ButtonCustom type="outline" color="primary" @click="closePanel">
            <span>Batal</span>
          </ButtonCustom>
          <ButtonCustom
            color="primary"
            :disabled="!canApply"
            @click="applyDraft">
            <span>Terapkan</span>
          </ButtonCustom>
        </div>
      </div>
    </Teleport>
  </div>

  <!-- ===================== perilaku lama: popover bawaan ===================== -->
  <div v-else class="input-group">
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

<style lang="scss">
/*
 * Tidak `scoped`: panelnya di-teleport ke <body>, di luar jangkauan atribut
 * scope komponen ini. Nama kelasnya diawali date-range- supaya tetap terbatas.
 */
.date-range-popover {
  position: fixed;
  z-index: 1000;
  border: 1px solid #e4e9ec;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  /*
   * Lebarnya mengikuti isi, bukan lebar field: field-nya bisa jauh lebih
   * sempit daripada dua bulan berdampingan.
   */
  width: max-content;
  max-width: calc(100vw - 16px);

  .date-range-body {
    display: flex;
    align-items: stretch;
  }

  .date-range-shortcuts {
    list-style: none;
    margin: 0;
    padding: 8px 0;
    min-width: 150px;
    border-right: 1px solid #e4e9ec;
    /*
     * Daftar pintasan bisa lebih tinggi daripada kalendernya di layar pendek,
     * jadi ia menggulir sendiri alih-alih memanjangkan seluruh panel.
     */
    max-height: 360px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .date-range-shortcut-item {
    padding: 8px 16px;
    white-space: nowrap;
    color: #003e6a;

    &:hover {
      background-color: #f6f6f6;
    }

    &.is-active {
      background-color: #003e6a;
      color: #ffffff;
      font-weight: 600;
    }
  }

  .date-range-calendar {
    padding: 4px;
    overflow-y: auto;
    max-height: 420px;
    overscroll-behavior: contain;
  }

  .date-range-footer {
    border-top: 1px solid #e4e9ec;
  }
}

/*
 * Di layar sempit pintasan pindah ke atas kalender sebagai baris yang bisa
 * digeser mendatar: panel dua kolom tidak muat, dan menumpuknya ke bawah
 * membuat kalender terdorong keluar layar.
 */
@media (max-width: 800px) {
  .date-range-popover {
    .date-range-body {
      flex-direction: column;
    }

    .date-range-shortcuts {
      display: flex;
      gap: 4px;
      min-width: 0;
      max-height: none;
      padding: 8px;
      border-right: none;
      border-bottom: 1px solid #e4e9ec;
      overflow-x: auto;
    }

    .date-range-shortcut-item {
      border-radius: 4px;
      padding: 6px 12px;
    }
  }
}
</style>
