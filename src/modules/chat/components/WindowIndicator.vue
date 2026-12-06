<script setup lang="ts">
interface Props {
  /** ISO Instant; null = provider tanpa window atau belum ada pesan masuk */
  expiresAt?: string | null;
  /** null/undefined = provider tanpa window (GOWA): tidak ditampilkan */
  windowOpen?: boolean | null;
}
const props = defineProps<Props>();
const emits = defineEmits<{ (e: 'expired'): void }>();

const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | null = null;

const remainingMs = computed(() =>
  props.expiresAt ? new Date(props.expiresAt).getTime() - now.value : null
);

const open = computed(() => {
  if (props.windowOpen === false) return false;
  if (remainingMs.value !== null) return remainingMs.value > 0;
  return props.windowOpen === true;
});

const label = computed(() => {
  if (!open.value) return 'Sesi 24 jam berakhir';
  const ms = remainingMs.value;
  if (ms === null) return 'Sesi 24 jam terbuka';
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `Sesi tersisa ${h} jam ${m} menit` : `Sesi tersisa ${m} menit`;
});

// Kurang dari 2 jam → peringatan
const urgent = computed(
  () => open.value && remainingMs.value !== null && remainingMs.value < 2 * 3600000
);

const visible = computed(
  () => props.windowOpen !== null && props.windowOpen !== undefined
);

watch(open, (v, old) => {
  if (old === true && v === false) emits('expired');
});

onMounted(() => {
  timer = setInterval(() => (now.value = Date.now()), 30000);
});
onBeforeUnmount(() => timer && clearInterval(timer));
</script>

<template>
  <span
    v-if="visible"
    class="window-indicator"
    :class="{ closed: !open, urgent }"
    :title="
      open
        ? 'Pesan bebas bisa dikirim selama sesi 24 jam masih terbuka'
        : 'Di luar sesi 24 jam hanya template yang bisa dikirim'
    "
    data-test="window-indicator">
    <span aria-hidden="true">{{ open ? '🕒' : '🔒' }}</span>
    {{ label }}
  </span>
</template>

<style scoped>
.window-indicator {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  background: #e6f4ea;
  color: #1e7e34;
}
.window-indicator.urgent {
  background: #fff4e5;
  color: #8a5300;
}
.window-indicator.closed {
  background: #fdecea;
  color: #b71c1c;
}
</style>
