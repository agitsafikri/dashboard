<script setup lang="ts">
import { setMoneyDelimiter } from '~/functions/delimiter';
import { formatDateTime } from '~/functions/moment';
import ChipCustom from '~/components/common/ChipCustom.vue';
import Phone from 'icons/Phone.vue';
import Home from 'icons/Home.vue';

const getStatusType = (status: string) => {
  if (status === 'PAID') return 'success';
  if (status === 'UNPAID') return 'warning';
  if (status === 'CANCELLED') return 'danger';
  return 'neutral';
};

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  data: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(['close']);

const pesananStore = usePesananStore();
const detail = ref<any>(null);
const logs = ref<any[]>([]);
const loading = ref(false);

// Kartu "Informasi Tambahan" — customFields dari GET /order/{id} (snapshot saat order dibuat)
const customFields = computed(() => {
  const cf = detail.value?.customFields;
  if (!Array.isArray(cf)) return [];
  return [...cf].sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
});

const paymentLabel = computed(() =>
  formatPaymentMethod(detail.value?.metodePembayaran)
);

const fetchDetail = async () => {
  if (!props.data?.id) return;
  loading.value = true;

  await pesananStore.onDetail(props.data.id);
  detail.value = pesananStore.item;

  try {
    const logRes = await pesananStore.onGetLogs(props.data.id);
    if (logRes && logRes.data) {
      logs.value = logRes.data;
    }
  } catch (e) {
    console.error(e);
  }

  loading.value = false;
};

onMounted(() => {
  fetchDetail();
});
</script>

<template>
  <Modal
    class="detail-pesanan-modal"
    :visible="visible"
    size="large"
    @close="emit('close')">
    <template #header="{ class: cls }">
      <div :class="cls">
        <span class="fw-bold fz-14">Detail Pesanan</span>
      </div>
    </template>

    <template #content="{ class: cls }">
      <div :class="cls" class="p-16">
        <div v-if="loading" class="d-flex justify-content-center p-20">
          <span>Loading...</span>
        </div>
        <div v-else-if="detail" class="w-p-100">
          <!-- Top Section: Customer & Info -->
          <div class="d-flex justify-content-space-between m-16-bottom">
            <!-- Customer Info -->
            <div class="customer-info">
              <div class="fw-bold fz-16 m-8-bottom">
                {{ detail.namaPenerima || '-' }}
              </div>
              <div class="d-flex align-items-center m-4-bottom gap-8">
                <Phone />
                <!-- Placeholder icon if needed, or use text -->
                <span>{{ detail.nomorWhatsapp || '-' }}</span>
              </div>
              <div class="d-flex align-items-start gap-8">
                <Home />
                <div style="max-width: 250px">
                  {{ detail.alamat || '-' }}
                  <br
                    v-if="detail.kecamatan || detail.kota || detail.provinsi" />
                  {{ detail.kecamatan.districtName }},
                  {{ detail.kota.cityName }}, {{ detail.provinsi.provinceName }}
                </div>
              </div>
            </div>

            <!-- Order Info Right Side -->
            <div class="text-align-right">
              <div class="m-8-bottom">
                <span class="fw-bold">PIC: </span> {{ detail.handleBy || '-' }}
              </div>
              <div class="m-8-bottom">
                <ChipCustom
                  :type="getStatusType(detail.status)"
                  :text="detail.status || 'UNKNOWN'" />
              </div>
              <div class="m-8-bottom">
                <span class="fw-bold">Metode Pembayaran: </span>
                {{ paymentLabel }}
              </div>
              <div>
                <span class="fw-bold">Tanggal Order: </span>
                {{ formatDateTime(detail.tanggalOrder) }}
              </div>
            </div>
          </div>

          <!-- Products Table -->
          <div class="products-section m-16-bottom">
            <div
              class="d-flex justify-content-space-between fw-bold border-bottom-1-solid-neutral p-8-y">
              <span>Produk</span>
              <span>Harga</span>
            </div>
            <div
              class="product-item d-flex justify-content-space-between p-8-y border-bottom-1-solid-neutral-light">
              <span>{{ detail.namaProduk }}</span>
              <span>{{ setMoneyDelimiter(detail.atributProduk.harga) }}</span>
            </div>
            <!-- Ongkir if available -->
            <div
              v-if="detail.ongkir"
              class="d-flex justify-content-space-between p-8-y border-bottom-1-solid-neutral-light">
              <span>Ongkos Kirim</span>
              <span>{{ setMoneyDelimiter(detail.ongkir) }}</span>
            </div>

            <!-- Total -->
            <div
              class="d-flex justify-content-space-between fw-bold p-16-y fz-16 border-top-1-solid-neutral">
              <span>Total</span>
              <span class="primary">{{
                setMoneyDelimiter(
                  (detail.atributProduk?.harga || 0) + (detail.ongkir || 0)
                )
              }}</span>
            </div>
          </div>

          <!-- Informasi Tambahan (Custom Fields) -->
          <div v-if="customFields.length" class="m-16-bottom">
            <div class="fw-bold border-bottom-1-solid-neutral p-8-y m-8-bottom">
              Informasi Tambahan
            </div>
            <div
              v-for="cf in customFields"
              :key="cf.fieldKey"
              class="d-flex justify-content-space-between gap-16 p-8-y border-bottom-1-solid-neutral-light">
              <span class="text-grey">{{ cf.fieldLabel }}</span>
              <span
                class="text-align-right"
                :class="{ 'pre-wrap': cf.fieldType === 'TEXTAREA' }">
                {{ cf.value || '-' }}
              </span>
            </div>
            <p class="fz-px-12 text-grey m-8-top">
              Label ditampilkan sebagaimana saat pesanan dibuat.
            </p>
          </div>

          <FollowupStatus
            :order-id="String(props.data.id)"
            :followup="detail.followup"
            @updated="fetchDetail" />

          <div class="d-flex justify-content-end">
            <ButtonCustom type="outline" color="neutral" @click="emit('close')">
              Tutup
            </ButtonCustom>
          </div>
        </div>
      </div>

      <!-- Logs Section (Outside the main content padding if desired, or inside) -->
      <!-- Design shows it below with a separator or separate box -->
      <div class="p-16 border-top-1-solid-neutral" v-if="!loading">
        <h4 class="fw-bold m-16-bottom">Histori Log</h4>
        <div
          class="log-container border-1-solid-neutral border-radius-4 p-16 h-max-200 overflow-y-auto">
          <div v-for="(log, idx) in logs" :key="idx" class="m-8-bottom">
            <span class="text-grey">{{ formatDateTime(log.time) }}</span> -
            <span v-if="log.log">"{{ log.log }}"</span>
          </div>
          <div v-if="logs.length === 0" class="text-center text-grey">
            Tidak ada histori log.
          </div>
        </div>
      </div>
    </template>

    <!-- Footer is unused if we put button in content, or use it -->
    <!-- Design has button inside the white box before logs? -->
    <!-- I'll stick to the structure above -->
  </Modal>
</template>

<style scoped>
.text-grey {
  color: #888;
}
.pre-wrap {
  white-space: pre-wrap;
}
</style>
