<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useOrderStore } from '~/modules/chat/store/orderStore';
import { formatDate } from '~/functions/moment';

import phone from 'icons/Phone.vue';
import home from 'icons/Home.vue';
import arrowLeft from 'icons/ArrowLeft.vue';
import Badge from '~/components/common/Badge.vue';
import ButtonCustom from '~/components/common/ButtonCustom.vue';

const route = useRoute();
const router = useRouter();
const orderStore = useOrderStore();

const order = ref<any>(null);
const orderLogs = ref<any[]>([]);
const isLoading = ref(false);
const errorMessage = ref('');

// Backend ini kadang mengirim `data` sebagai string JSON — pola yang sama
// sudah ditangani di useWebSocket. Tanpa diurai, string yang truthy lolos
// sebagai order dan kartunya render dengan seluruh field kosong.
const parsePayload = (payload: any) => {
  if (typeof payload !== 'string') return payload;

  try {
    return JSON.parse(payload);
  } catch {
    return null;
  }
};

// Penjaga lama hanya memeriksa truthy, sehingga {} atau string pun diterima.
const isOrderPayload = (payload: any) =>
  !!payload && typeof payload === 'object' && !Array.isArray(payload);

const loadDetail = async () => {
  const orderId = route.params.id;

  if (!orderId) {
    errorMessage.value = 'ID pesanan tidak ada di URL.';
    return;
  }

  isLoading.value = true;
  errorMessage.value = '';

  try {
    const [resOrder, resLogs] = await Promise.all([
      orderStore.fetchOrderDetail(String(orderId)),
      orderStore.fetchOrderLogs(String(orderId)),
    ]);

    const detail = parsePayload(resOrder?.data);

    if (resOrder?.success && isOrderPayload(detail)) {
      order.value = detail;
    } else {
      order.value = null;
      errorMessage.value =
        resOrder?.message || 'Detail pesanan tidak terbaca.';
      // Bentuk balasan mentah dicatat supaya kejadian intermiten berikutnya
      // bisa dilacak tanpa harus direproduksi lebih dulu.
      console.warn('[detail-pesanan] balasan tidak sesuai', {
        orderId: String(orderId),
        success: resOrder?.success,
        tipeData: typeof resOrder?.data,
        data: resOrder?.data,
      });
    }

    const logs = parsePayload(resLogs?.data);
    orderLogs.value = resLogs?.success && Array.isArray(logs) ? logs : [];
  } catch (error) {
    order.value = null;
    errorMessage.value = 'Gagal memuat detail pesanan.';
    console.error('Gagal load detail pesanan:', error);
  } finally {
    isLoading.value = false;
  }
};

onMounted(loadDetail);

const fullAddress = computed(() => {
  if (!order.value) return '-';
  const { alamat, kecamatan, kota, provinsi } = order.value;

  const parts = [
    alamat,
    kecamatan?.districtName,
    kota?.cityName,
    provinsi?.provinceName,
  ].filter(Boolean);

  return parts.join(', ');
});

const paymentLabel = computed(() =>
  formatPaymentMethod(order.value?.metodePembayaran)
);

const productPrice = computed(() => {
  return Number(order.value?.atributProduk?.harga || 0);
});

const totalPrice = computed(() => {
  if (!order.value) return 0;
  const price = productPrice.value;
  const ongkir = Number(order.value.ongkir || 0);
  const diskon = Number(order.value.diskon || 0);

  return price + ongkir - diskon;
});

// Badge di sini dulunya di-hardcode "paid", sehingga pesanan UNPAID,
// CANCELLED, maupun DELETE semuanya tampil lunas.
const statusVariant = computed(() =>
  order.value?.status ? String(order.value.status).toLowerCase() : ''
);

// moment(undefined) mengembalikan waktu sekarang, jadi order tanpa tanggal
// dulunya tampil sebagai tanggal hari ini — salah, dan menyesatkan saat
// menelusuri data yang tidak lengkap.
const orderDate = computed(() =>
  order.value?.tanggalOrder ? formatDate(order.value.tanggalOrder) : '-'
);

const formatRp = (val: number) => {
  return 'Rp ' + val.toLocaleString('id-ID');
};
</script>

<template>
  <DashboardContent>
    <div v-if="isLoading" class="d-flex justify-content-center p-20">
      Loading detail pesanan...
    </div>

    <div v-else-if="order" class="card">
      <div
        class="border-bottom-2-solid-neutral p-10-top p-20-bottom d-flex align-items-center gap-20">
        <arrowLeft @click="router.back" />
        <p class="fz-px-20 primary fw-bold">Detail Pesanan</p>
      </div>
      <div
        class="d-flex align-items-center justify-content-space-between p-20-y">
        <div class="d-flex flex-direction-column gap-20 w-max-p-50">
          <p class="fw-bold">{{ order.namaPenerima }}</p>
          <div class="d-flex align-items-center gap-5">
            <div>
              <phone />
            </div>
            {{ order.nomorWhatsapp }}
          </div>
          <div class="d-flex align-items-flex-start gap-5">
            <div>
              <home />
            </div>
            {{ fullAddress }}
          </div>
        </div>
        <div class="d-flex flex-direction-column align-items-flex-end gap-20">
          <p class="fw-bold">
            PIC <span class="fw-normal">{{ order.handlyBy || '' }}</span>
          </p>
          <Badge v-if="statusVariant" :variant="statusVariant" />
          <p class="fw-bold">
            Metode Pembayaran :
            <span class="fw-normal">{{ paymentLabel }}</span>
          </p>
          <p class="fw-bold">
            Tanggal Order :
            <span class="fw-normal">{{ orderDate }}</span>
          </p>
        </div>
      </div>
      <div
        class="d-flex align-items-center justify-content-space-between p-20-y fz-px-20 fw-bold border-bottom-2-solid-neutral">
        <p>Produk</p>
        <p>Harga</p>
      </div>
      <div
        class="p-20-y border-bottom-2-solid-neutral d-flex flex-direction-column gap-10">
        <div class="d-flex align-items-center justify-content-space-between">
          <!-- <div> -->
          <p>{{ order.namaProduk }}</p>
          <!-- <span class="fz-px-14">{{ order.atributProduk?.deskripsi }}</span> -->
          <!-- </div> -->
          <p class="fw-bold">{{ formatRp(productPrice) }}</p>
        </div>
      </div>
      <div
        class="p-20-y border-bottom-2-solid-neutral d-flex flex-direction-column gap-5 fz-px-14">
        <div class="d-flex justify-content-space-between">
          <p>Ongkos Kirim</p>
          <p>{{ formatRp(order.ongkir) }}</p>
        </div>
        <div
          class="d-flex justify-content-space-between"
          v-if="order.diskon > 0">
          <p>Diskon</p>
          <p class="danger">- {{ formatRp(order.diskon) }}</p>
        </div>
      </div>
      <div
        class="d-flex align-items-center justify-content-space-between p-20-y fz-px-20 fw-bold">
        <p>Total</p>
        <p class="primary">{{ formatRp(totalPrice) }}</p>
      </div>

      <div class="d-flex justify-content-flex-end m-20-bottom">
        <ButtonCustom @click="router.back()" type="outline">
          Tutup
        </ButtonCustom>
      </div>

      <div class="border-top-2-solid-neutral p-20-top">
        <p class="fw-bold">History log</p>
        <div
          class="card h-max-500 m-10-top overflow-auto d-flex flex-direction-column gap-10">
          <div
            v-if="orderLogs.length === 0"
            class="text-align-center neutral-500 fz-px-12">
            Belum ada histori log.
          </div>
          <div
            v-else
            v-for="(log, index) in orderLogs"
            :key="index"
            class="fz-px-14 d-flex gap-5">
            <span>{{ formatDate(log.time) }} - </span>
            <span class="fw-bold">{{ log.log }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Tanpa cabang ini kegagalan berakhir sebagai layar kosong tanpa
         pesan, dan satu-satunya jalan keluar bagi user adalah reload. -->
    <div v-else class="card d-flex flex-direction-column gap-20 p-20">
      <div class="d-flex align-items-center gap-20">
        <arrowLeft class="cursor-pointer" @click="router.back()" />
        <p class="fz-px-20 primary fw-bold">Detail Pesanan</p>
      </div>
      <p>
        {{ errorMessage || 'Detail pesanan tidak dapat ditampilkan.' }}
      </p>
      <div class="d-flex gap-10">
        <ButtonCustom type="outline" @click="router.back()">
          Kembali
        </ButtonCustom>
        <ButtonCustom color="primary" @click="loadDetail">
          Coba Lagi
        </ButtonCustom>
      </div>
    </div>
  </DashboardContent>
</template>

<route lang="yaml">
name: detail-pesanan
path: /chat/detail-pesanan/:id
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  # breadcrumb:
  #   - name: Chat
  #     route: { name: 'chat' }
  #   - name: Detail Pesanan
  #     route: null
</route>
