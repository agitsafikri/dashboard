<script setup lang="ts">
import InputCustom from '~/components/common/InputCustom.vue';
import SelectCustom from '~/components/common/SelectCustom.vue';
import filterOutline from 'icons/FilterOutline.vue';
import messageOutline from 'icons/MessageOutline.vue';
import messageBadgeOutline from 'icons/MessageBadgeOutline.vue';
import messageOpenOutline from 'icons/MessageProcessingOutline.vue';
import Badge from '~/components/common/Badge.vue';
import type { ChatItem, RoleOption } from '../types';
import Modal from '~/components/common/Modal.vue';
import DateRangePicker from '~/components/common/DateRangePicker.vue';
import {
  ref,
  nextTick,
  onMounted,
  onUnmounted,
  reactive,
  watch,
  computed,
} from 'vue';

import MultipleSelectCustom from '~/components/common/MultipleSelectCustom.vue';
import { useChatStore } from '~/modules/chat/store/chatStore';
import { useLabelStore } from '~/modules/chat/store/labelStore';
import { useAuthStore } from '~/modules/auth/stores/authStore';

const props = defineProps<{
  chats: ChatItem[];
  selectedChatId?: number | string;
  assignedCount: number;
  unassignedCount: number;
  activeTab: 'assigned' | 'unassigned';
  selectedRole: RoleOption;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  (e: 'select-chat', chat: ChatItem): void;
  (e: 'update:activeTab', tab: 'assigned' | 'unassigned'): void;
  (e: 'update:selectedRole', role: RoleOption): void;
  (e: 'search', keyword: string): void;
  (e: 'apply-filter', filters: any): void;
  (e: 'filter-unread', status: boolean | undefined): void;
  // tanpa payload: ChatList sudah memastikan posisinya, halaman hanya
  // memutuskan apakah masih ada halaman berikutnya
  (e: 'load-more'): void;
}>();

const chatStore = useChatStore();
const authStore = useAuthStore();
const labelStore = useLabelStore();

const roleList = ref<RoleOption[]>([]);
const selectedLabels = ref<{ name: string; value: number }[]>([]);

const labelOptions = computed(() =>
  (labelStore.list || []).map((l) => ({ name: l.name, value: l.id }))
);

const onSelectLabel = (item: { name: string; value: number }) => {
  if (!selectedLabels.value.some((s) => s.value === item.value)) {
    selectedLabels.value.push(item);
  }
};

const onRemoveLabel = (value: number) => {
  selectedLabels.value = selectedLabels.value.filter((s) => s.value !== value);
};
const orderStatusList = ref<any[]>([]);
const statusPesanList = ref<any[]>([]);

const searchQuery = ref('');
let searchTimeout: any = null;

const filterForm = reactive({
  startDate: '',
  endDate: '',
  statusMessage: '',
  statusOrder: '',
  statusPesan: '',
  jenisPembayaran: '',
});

// label tampilan disimpan terpisah agar payload filter tetap bersih
const selectedJenisPembayaranName = ref('');
const jenisPembayaranList = ref([
  {
    // value kosong -> parameter jenisPembayaran tidak dikirim sama sekali
    name: 'Semua',
    value: '',
  },
  {
    // Nilai mengikuti enum backend (JenisPembayaran), bukan label tampilannya
    // — sama seperti daftar di filter pesanan.
    name: 'Bank Transfer',
    value: 'BANK_TRANSFER',
  },
  {
    name: 'COD',
    value: 'COD',
  },
]);

const onSelectJenisPembayaran = (selected: any) => {
  filterForm.jenisPembayaran = selected.value;
  selectedJenisPembayaranName.value = selected.name;
};

const showFilterModal = ref(false);

const listRef = ref<HTMLElement | null>(null);

const isAtBottom = () => {
  const el = listRef.value;
  if (!el) return false;

  return el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
};

// Pemeriksaan posisi pindah ke sini karena elemen scroll-nya milik
// komponen ini; halaman cukup memutuskan apakah masih ada halaman
// berikutnya.
const handleScroll = () => {
  if (isAtBottom()) emit('load-more');
};

/**
 * Kalau halaman pertama tidak setinggi daftarnya, tidak akan pernah ada
 * event scroll — dan tanpa scroll, halaman berikutnya tidak pernah diminta.
 * Daftar mentok di 10 percakapan dan terasa seperti tidak bisa digulir
 * padahal di server masih ada sisanya. Tidak bisa jadi perulangan tanpa
 * henti: halaman berhenti meminta begitu halaman terakhir tercapai, dan
 * watcher ini hanya menyala ketika jumlah percakapan benar-benar bertambah.
 */
const fillViewport = async () => {
  await nextTick();

  const el = listRef.value;
  if (!el) return;

  if (el.scrollHeight <= el.clientHeight) emit('load-more');
};

watch(() => props.chats.length, fillViewport);
onMounted(() => {
  fillViewport();
  // Memperbesar jendela atau zoom out membuat daftar yang tadinya melimpah
  // jadi muat lagi — buntu yang sama kembali tanpa ini.
  window.addEventListener('resize', fillViewport);
});

const handleFilter = () => {
  showFilterModal.value = true;
};

const unreadFilterState = ref<boolean | undefined>(undefined);

const toggleUnreadFilter = () => {
  if (unreadFilterState.value === undefined) {
    unreadFilterState.value = true;
  } else if (unreadFilterState.value === true) {
    unreadFilterState.value = false;
  } else {
    unreadFilterState.value = undefined;
  }

  emit('filter-unread', unreadFilterState.value);
};

const currentFilterIcon = computed(() => {
  if (unreadFilterState.value === true) return messageBadgeOutline;
  if (unreadFilterState.value === false) return messageOpenOutline;
  return messageOutline;
});

const currentFilterColor = computed(() => {
  if (unreadFilterState.value === true) return 'danger';
  if (unreadFilterState.value === false) return 'success';
  return 'primary';
});

/**
 * Pintasan hanya mengisi kedua kolom tanggal; filternya tetap baru berjalan
 * setelah tombol Terapkan ditekan, sama seperti memilih tanggal manual.
 *
 * Mode 'date' karena kolom di sini menyimpan tanggal tanpa jam — jamnya
 * dirakit onConfirmSave saat payload dibentuk.
 */
/**
 * Jembatan v-model ke DateRangePicker, bermode `date`: kolom di sini
 * menyimpan tanggal tanpa jam, dan jamnya baru dirangkai saat payload
 * dibentuk (` 00:00` dan ` 23:59` di onConfirmSave).
 */
const periodeChat = computed<{ start: string; end: string } | null>({
  get: () =>
    filterForm.startDate && filterForm.endDate
      ? { start: filterForm.startDate, end: filterForm.endDate }
      : null,
  set: (value) => {
    filterForm.startDate = value?.start ?? '';
    filterForm.endDate = value?.end ?? '';
  },
});

const onConfirmSave = () => {
  const payload: any = { ...filterForm };

  if (payload.startDate) {
    payload.startDate = `${payload.startDate} 00:00`;
  }

  if (payload.endDate) {
    payload.endDate = `${payload.endDate} 23:59`;
  }

  payload.labelIds = selectedLabels.value.map((s) => s.value);

  emit('apply-filter', payload);
  showFilterModal.value = false;
};

// Tanpa ini, mengetik lalu langsung pindah halaman memicu emit ke komponen
// yang sudah mati dan dua request daftar chat yang tidak terpakai.
onUnmounted(() => {
  if (searchTimeout) clearTimeout(searchTimeout);
  window.removeEventListener('resize', fillViewport);
});

watch(searchQuery, (newVal) => {
  if (searchTimeout) clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    emit('search', newVal);
  }, 800);
});

const onCancelFilter = () => {
  showFilterModal.value = false;
  filterForm.startDate = '';
  filterForm.endDate = '';
  filterForm.statusOrder = '';
  filterForm.statusPesan = '';
  filterForm.jenisPembayaran = '';
  selectedJenisPembayaranName.value = '';
  selectedLabels.value = [];
};

onMounted(async () => {
  const workspaceId = authStore.user.activeWorkspace?.id;

  if (workspaceId) {
    try {
      const agentRes = await chatStore.fetchAgents(String(workspaceId));
      if (agentRes.success && Array.isArray(agentRes.data)) {
        const apiAgents = agentRes.data.map((agentName: string) => ({
          name: agentName,
          value: agentName,
        }));

        roleList.value = [{ name: 'All', value: 'all' }, ...apiAgents];
      }

      const statusRes = await chatStore.fetchOrderStatus();
      if (statusRes.success && Array.isArray(statusRes.data)) {
        const apiStatuses = statusRes.data.map((status: string) => ({
          name: status,
          value: status,
        }));

        orderStatusList.value = [
          { name: 'Semua Status Order', value: '' },
          ...apiStatuses,
        ];
      }

      const statusPesanRes = await chatStore.fetchChatStatus();
      if (statusPesanRes.success && Array.isArray(statusPesanRes.data)) {
        const apiStatusPesan = statusPesanRes.data.map((status: string) => ({
          name: status,
          value: status,
        }));

        statusPesanList.value = [
          { name: 'Semua Status Pesan', value: '' },
          ...apiStatusPesan,
        ];
      }
    } catch (error) {
      console.error('Gagal mengambil list agent:', error);
    }
  }
});
</script>

<template>
  <div
    class="white-bg w-p-100 h-p-100 d-flex flex-direction-column overflow-hidden">
    <div class="d-flex align-items-center gap-10 p-10-x">
      <SelectCustom
        class="w-auto"
        :list="roleList"
        :is-combobox="false"
        :selected="selectedRole.value"
        :ro-value="selectedRole.name"
        :with-message="false"
        placeholder="Pilih Agent"
        @select="emit('update:selectedRole', $event)" />
      <InputCustom v-model="searchQuery" placeholder="Cari Pesan" />
      <div class="d-flex align-items-center gap-10">
        <filterOutline @click="handleFilter" class="cursor-pointer primary" />
        <component
          :is="currentFilterIcon"
          class="cursor-pointer"
          :class="currentFilterColor"
          @click="toggleUnreadFilter"
          v-tooltip="
            unreadFilterState === true
              ? 'Hanya Belum Dibaca'
              : unreadFilterState === false
                ? 'Hanya Sudah Dibaca'
                : 'Tampilkan Semua'
          " />
      </div>
    </div>

    <div
      class="d-flex align-items-end justify-content-space-between p-20-x m-20-top border-bottom-1-solid-neutral">
      <div
        class="d-flex align-items-center justify-content-space-between gap-20">
        <div
          class="d-flex align-items-center gap-8 cursor-pointer p-8-bottom"
          :class="{
            'border-bottom-2-solid-primary fw-bold primary':
              activeTab === 'assigned',
          }"
          @click="emit('update:activeTab', 'assigned')">
          <p>Assigned</p>
          <span class="primary-300-bg p-5 border-radius-10">{{
            assignedCount
          }}</span>
        </div>

        <div
          class="d-flex align-items-center gap-8 cursor-pointer p-8-bottom"
          :class="{
            'border-bottom-2-solid-danger fw-bold danger':
              activeTab === 'unassigned',
          }"
          @click="emit('update:activeTab', 'unassigned')">
          <p>Unassigned</p>
          <span class="danger-300-bg p-5 border-radius-10">{{
            unassignedCount
          }}</span>
        </div>
      </div>
    </div>

    <div
      ref="listRef"
      class="flex-grow-1 overflow-y-auto position-relative"
      @scroll="handleScroll">
      <!-- top-0/left-0/z-10 bukan kelas yang ada di proyek ini, jadi overlay
           ini dulu tidak pernah menutupi daftarnya — ia hanya menumpuk di
           posisi statisnya. Penempatannya ditulis langsung. -->
      <div
        v-if="isLoading"
        class="position-absolute z-5 d-flex align-items-center justify-content-center"
        style="
          top: 0;
          right: 0;
          bottom: 0;
          left: 0;
          background: rgba(255, 255, 255, 0.7);
        ">
        <span class="fz-px-12 neutral-500 fw-bold">Mencari data...</span>
      </div>

      <template v-if="chats.length > 0">
        <div
          v-for="chat in chats"
          :key="chat.id"
          class="p-20 border-bottom-1-solid-neutral d-flex flex-direction-column gap-10 cursor-pointer transition-all"
          :class="{ 'neutral-100-bg': selectedChatId === chat.id }"
          @click="emit('select-chat', chat)">
          <div class="d-flex align-items-center justify-content-space-between">
            <p class="fw-bold">{{ chat.name }}</p>
            <p class="fz-px-14">{{ chat.time }}</p>
          </div>

          <div class="d-flex align-items-center justify-content-space-between">
            <p class="line-clamp-1 neutral-900">
              <span
                v-if="(chat as any)._raw?.lastMessageFromInactiveChannel"
                title="Pesan masuk ke nomor lama"
                aria-label="Pesan masuk ke nomor lama"
                class="warning"
                >⚠
              </span>
              {{ chat.message }}
            </p>

            <Badge
              v-if="activeTab === 'unassigned'"
              :variant="chat.chatStatus" />

            <div
              v-else-if="chat.unreadCount && chat.unreadCount > 0"
              class="unread-badge warning-bg fw-bold">
              {{ chat.unreadCount }}
            </div>
          </div>

          <LabelChips
            v-if="chat.labels && chat.labels.length > 0"
            :labels="chat.labels"
            :max="3" />
        </div>
      </template>
      <div
        v-else-if="!isLoading && chats.length === 0"
        class="h-p-100 d-flex flex-direction-column align-items-center justify-content-center p-20 text-align-center">
        <div class="m-10-bottom neutral-900">
          <messageOutline style="width: 48px; height: 48px" />
        </div>

        <p class="fw-bold fz-px-16 neutral-900 m-0">Belum ada pesan</p>
      </div>
    </div>
  </div>

  <Modal
    :visible="showFilterModal"
    size="small"
    position="center"
    overflow="visible">
    <template #header="{ class: cls }">
      <div
        :class="cls"
        class="d-flex justify-content-space-between align-items-center border-bottom-2-solid-neutral p-10-bottom">
        <h3 class="fw-bold fz-px-18 m-0 primary">Filter Chat</h3>
      </div>
    </template>

    <template #content="{ class: cls }">
      <div class="d-flex flex-direction-column gap-10 p-10-y" :class="cls">
        <p>Tanggal</p>
        <div class="neutral-100-bg card d-flex flex-direction-column gap-8">
          <!-- Mode `date`: tanpa pemilih jam, karena kolomnya memang
               menyimpan tanggal saja dan jamnya dirangkai saat dikirim. -->
          <DateRangePicker
            placeholder="Semua periode"
            calendar-mode="date"
            with-shortcuts
            with-empty
            :columns="1"
            v-model="periodeChat" />
        </div>
        <div class="d-grid grid-template-columns-2 align-items-center gap-10">
          <div>
            <SelectCustom
              label="Status Pesan"
              class="w-auto"
              :list="statusPesanList"
              :is-combobox="false"
              :selected="filterForm.statusPesan"
              :ro-value="filterForm.statusPesan"
              :with-message="false"
              placeholder="Pilih Status Pesan"
              @select="filterForm.statusPesan = $event.value" />
          </div>
          <div>
            <SelectCustom
              label="Status Order"
              class="w-auto"
              :list="orderStatusList"
              :is-combobox="false"
              :selected="filterForm.statusOrder"
              :ro-value="filterForm.statusOrder"
              :with-message="false"
              placeholder="Pilih Status Order"
              @select="filterForm.statusOrder = $event.value" />
          </div>
        </div>
        <div>
          <SelectCustom
            label="Jenis Pembayaran"
            class="w-auto"
            :list="jenisPembayaranList"
            :is-combobox="false"
            :selected="filterForm.jenisPembayaran"
            :ro-value="selectedJenisPembayaranName"
            :with-message="false"
            placeholder="Pilih Jenis Pembayaran"
            @select="onSelectJenisPembayaran($event)" />
        </div>
        <div>
          <MultipleSelectCustom
            label="Label"
            :list="labelOptions"
            :selected="selectedLabels"
            :with-message="false"
            placeholder="Pilih Label"
            @select="onSelectLabel($event)"
            @on-remove="onRemoveLabel($event)" />
        </div>
      </div>
    </template>

    <template #action="{ class: cls }">
      <div :class="cls" class="d-flex justify-content-end gap-10 p-10-top">
        <ButtonCustom color="danger" type="outline" @click="onCancelFilter">
          Batal
        </ButtonCustom>
        <ButtonCustom type="outline" @click="onConfirmSave">
          Simpan
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>

<style scoped lang="scss">
.line-clamp-1 {
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  word-break: break-word;
  flex: 1;
}

.unread-badge {
  min-width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #1a1a1a;
  flex-basis: 24px;
}
</style>
