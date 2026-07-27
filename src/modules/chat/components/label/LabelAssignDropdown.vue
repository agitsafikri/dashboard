<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import plus from 'icons/Plus.vue';
import type { LabelDto } from '~/modules/chat/types';
import { useLabelStore } from '~/modules/chat/store/labelStore';
import { textColorOn } from '~/modules/chat/utils/labelColor';

const props = defineProps<{
  conversationId: string | number;
  assigned: LabelDto[];
}>();

const emit = defineEmits<{
  (e: 'changed', labels: LabelDto[]): void;
  (e: 'close'): void;
}>();

const router = useRouter();
const labelStore = useLabelStore();

const search = ref('');

const filteredList = computed(() => {
  const q = search.value.trim().toLowerCase();
  const list = labelStore.list || [];
  if (!q) return list;
  return list.filter((l) => l.name.toLowerCase().includes(q));
});

const isAssigned = (id: number) =>
  (props.assigned || []).some((a) => a.id === id);

const toggle = async (label: LabelDto) => {
  if (labelStore.actionLoading) return;

  if (isAssigned(label.id)) {
    const ok = await labelStore.unassign(String(props.conversationId), label.id);
    if (ok) {
      emit(
        'changed',
        (props.assigned || []).filter((x) => x.id !== label.id)
      );
    }
  } else {
    const labels = await labelStore.assign(String(props.conversationId), [label.id]);
    if (labels) emit('changed', labels);
  }
};

const goToManager = () => {
  emit('close');
  router.push({ name: 'chat-label' });
};

onMounted(() => {
  if (!labelStore.list.length) labelStore.fetchList();
});
</script>

<template>
  <div>
    <!-- backdrop for outside-click close -->
    <div class="label-dropdown-backdrop" @click="emit('close')" />

    <div class="label-dropdown card p-0">
      <div class="p-10 border-bottom-1-solid-neutral">
        <InputCustom
          v-model="search"
          placeholder="Cari label..."
          :with-message="false" />
      </div>

      <div class="label-dropdown-body">
        <div
          v-if="labelStore.loadingList"
          class="d-flex justify-content-center p-16">
          <div class="spinner w-20 h-20" />
        </div>

        <template v-else-if="filteredList.length > 0">
          <label
            v-for="l in filteredList"
            :key="l.id"
            class="label-row d-flex align-items-center gap-10 p-10 cursor-pointer"
            :class="{ 'label-row--disabled': labelStore.actionLoading }">
            <input
              type="checkbox"
              :checked="isAssigned(l.id)"
              :disabled="labelStore.actionLoading"
              @change="toggle(l)" />
            <span
              class="label-swatch"
              :style="{ backgroundColor: l.colorHex, color: textColorOn(l.colorHex) }">
              {{ l.name }}
            </span>
          </label>
        </template>

        <div v-else class="p-16 text-align-center neutral-900 fz-px-12">
          {{ search ? 'Label tidak ditemukan' : 'Belum ada label. Buat dulu di menu Label.' }}
        </div>
      </div>

      <div class="border-top-1-solid-neutral p-8">
        <button type="button" class="add-label-btn d-flex align-items-center gap-5" @click="goToManager">
          <plus style="width: 16px; height: 16px" />
          <span>Tambah Label</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.label-dropdown-backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
}

.label-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 21;
  width: 260px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.15);
  overflow: hidden;
}

.label-dropdown-body {
  max-height: 260px;
  overflow-y: auto;
}

.label-row {
  &:hover {
    background: #f6f6f6;
  }
  &--disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.label-swatch {
  display: inline-flex;
  align-items: center;
  max-width: 180px;
  padding: 2px 10px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.add-label-btn {
  width: 100%;
  padding: 8px 10px;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: #003e6a;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;

  &:hover {
    background: #e1f1fa;
  }
}
</style>
