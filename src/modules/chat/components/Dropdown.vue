<script setup lang="ts">
import { ref } from 'vue';
import { onClickOutside } from '@vueuse/core';
import Badge from '~/components/common/Badge.vue';
import { formatDate } from '~/functions/moment';
import { useRouter } from 'vue-router';

import squareEditOutline from 'icons/SquareEditOutline.vue';
import informationBoxOutline from 'icons/InformationBoxOutline.vue';
import checkCircleOutline from 'icons/CheckCircleOutline.vue';
import { IConversationOrder } from '../types';

interface Props {
  items?: IConversationOrder[];
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  disabled: false,
});

const show = ref(false);
const dropdownRef = ref<HTMLElement | null>(null);

onClickOutside(dropdownRef, () => {
  show.value = false;
});

const emit = defineEmits(['select']);

const handleSelectOrder = (item: IConversationOrder) => {
  emit('select', item);
  show.value = false;
};

const router = useRouter();

const goToEditOrder = (id: string) => {
  router.push({ name: 'edit-pesanan', params: { id } });
};
const goToDetailOrder = (id: string) => {
  router.push({ name: 'detail-pesanan', params: { id } });
};
</script>

<template>
  <div ref="dropdownRef" class="position-relative d-inline-block">
    <div @click.prevent="show = !show" class="cursor-pointer">
      <slot />
    </div>

    <div
      v-if="show && !props.disabled"
      class="position-absolute white-bg border-radius-6 z-5 position-right shadow-custom"
      style="min-width: 336px; border: 1px solid #eee; right: 0">
      <slot name="content">
        <div
          v-if="props.items.length === 0"
          class="p-10 text-center neutral-500 fz-px-12">
          Tidak ada riwayat order
        </div>

        <div
          v-else
          v-for="(item, index) in props.items"
          :key="index"
          class="d-flex justify-content-space-between align-items-flex-start border-bottom-1-solid-neutral p-10 transition-all"
          :class="{
            'bg-primary-50 border-left-4-solid-primary': item.isSelected,
          }">
          <div
            class="d-flex flex-direction-column justify-content-space-between h-100 gap-5 cursor-default">
            <span class="fw-bold fz-px-12">{{ formatDate(item.time) }}</span>
            <span class="fz-px-14 fw-bold">{{ item.productName }}</span>
            <span class="fz-px-12">{{ item.variation }}</span>

            <span
              v-if="item.isSelected"
              class="fz-px-10 primary fw-bold mt-5 d-flex align-items-center gap-5">
              <checkCircleOutline
                class="v-mid"
                style="width: 14px; height: 14px" />
              Sedang Dipilih
            </span>
          </div>

          <div
            class="d-flex flex-direction-column justify-content-space-between align-items-end h-100 gap-10">
            <Badge :variant="item.variant" class="w-fit" />

            <button
              v-if="!item.isSelected"
              class="btn-text fz-px-12 fw-bold cursor-pointer"
              style="background: none; border: none; padding: 0"
              @click.stop="handleSelectOrder(item)">
              Pilih Order Ini
            </button>
            <div v-else style="height: 18px"></div>
            <div class="d-flex align-items-center justify-content-end gap-10">
              <squareEditOutline
                @click.stop="goToEditOrder(item.id)"
                class="cursor-pointer primary"
                style="font-size: 18px" />
              <informationBoxOutline
                @click.stop="goToDetailOrder(item.id)"
                class="cursor-pointer primary"
                style="font-size: 18px" />
            </div>
          </div>
        </div>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.btn-text:hover {
  text-decoration: underline;
}
.bg-primary-50 {
  background-color: #f0fdf4;
}
.border-left-4-solid-primary {
  border-left: 4px solid var(--primary-color, #3b82f6);
}
</style>
