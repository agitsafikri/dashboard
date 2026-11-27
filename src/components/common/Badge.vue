<script setup lang="ts">
import { computed } from 'vue';
interface Props {
  // Nilai yang dikenal: open, pending, closed (status percakapan) dan
  // paid, unpaid, cancelled, delete (status pesanan). Sengaja string,
  // bukan union: nilainya datang dari backend, jadi daftar tertutup di
  // sini hanya akan berbohong begitu status baru ditambahkan di server.
  variant?: string;
  label?: string;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'open',
  label: '',
});

// Nilainya harus salah satu nama warna yang benar-benar dibuat di
// color.scss (primary, secondary, success, danger, warning, info,
// neutral). 'cancel' sebelumnya ada di sini padahal bukan nama warna,
// sehingga badge "closed" tampil tanpa latar sama sekali.
const colorMap: Record<string, string> = {
  open: 'secondary',
  pending: 'danger',
  closed: 'neutral',
  paid: 'success',
  unpaid: 'danger',
  cancelled: 'danger',
  delete: 'neutral',
};

// Status yang belum terdaftar dulunya menghasilkan kelas
// "undefined-200-bg" — badge polos tanpa warna. Sekarang jatuh ke
// neutral, jadi status baru dari backend tetap terbaca.
const color = computed(() => colorMap[props.variant] || 'neutral');
const displayLabel = computed(() => props.label || props.variant.toUpperCase());
</script>

<template>
  <span
    :class="`
      badge
      ${color}-200-bg
      ${color}
      text-uppercase
      fz-px-12
      fw-bold
      p-12-x
      p-4-y
      border-radius-10
      d-inline-block
    `">
    {{ displayLabel }}
  </span>
</template>
