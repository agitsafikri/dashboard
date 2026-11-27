<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';

import { useProdukStore } from '~/modules/produk/stores/produkStore';
import { useAuthStore } from '~/modules/auth/stores/authStore';
import { useOrderStore } from '~/modules/chat/store/orderStore';
import { useChatLocationStore } from '~/modules/chat/store/locationStore';

import AddOrder from '~/modules/chat/components/form/AddOrder.vue';

const route = useRoute();
const router = useRouter();
const produkStore = useProdukStore();
const authStore = useAuthStore();
const orderStore = useOrderStore();
const alertStore = useAlertStore();
const locationStore = useChatLocationStore();

/**
 * Opsi produk dipegang halaman ini, bukan dibaca dari `produkStore.items`.
 * State itu milik daftar produk di menu Produk — dipakai bersama berarti
 * membuka halaman ini menimpa daftar yang sedang digulir di sana, dan
 * sebaliknya.
 */
const PRODUK_LIMIT = 20;

const productOptions = ref<{ name: string; value: any }[]>([]);
const productKeyword = ref('');
const productPage = ref(1);
const productLast = ref(true);
const isLoadingProducts = ref(false);

// Nomor urut permintaan: respons lama yang datang belakangan diabaikan
// supaya hasil "ka" tidak menimpa hasil "kaos".
let productRequestId = 0;
const { provinces, cities, districts } = storeToRefs(locationStore);

const formData = reactive({
  nama: '',
  nomorHandphone: '',
  alamat: '',
  provinsiId: '',
  kotaId: '',
  kecamatanId: '',
  productId: '',
  variantId: '',
  metodePembayaran: '',
  status: '',
  notes: '',
  diskon: 0,
  ongkir: 0,
});

const selectedProductName = ref('');
const selectedAttributeName = ref('');
const selectedAttributeData = ref<any>(null);
const productAttributes = ref<any[]>([]);
const isLoadingAttributes = ref(false);
const isSubmitting = ref(false);
const showConfirmModal = ref(false);
const selectedRegionNames = reactive({
  provinsi: '',
  kota: '',
  kecamatan: '',
});
const productPayments = ref<string[]>([]);

const statusOrderList = [
  { name: 'Paid', value: 'PAID' },
  { name: 'Unpaid', value: 'UNPAID' },
  { name: 'Cancelled', value: 'CANCELLED' },
];

onMounted(async () => {
  // ChatDetail sudah mengirim nama dan nomor lewat query saat membuka
  // halaman ini; sebelumnya query itu tidak pernah dibaca sehingga agen
  // harus mengetik ulang data yang sudah ada di layar sebelumnya.
  if (typeof route.query.name === 'string') {
    formData.nama = route.query.name;
  }

  if (typeof route.query.phone === 'string') {
    formData.nomorHandphone = route.query.phone;
  }

  await fetchProducts(1);
  await locationStore.fetchProvinces();
});

/**
 * Satu halaman opsi produk. Sebelumnya seluruh produk ditarik sekaligus
 * dengan limit 1000 lewat `/produk` — berat, dan tetap memotong workspace
 * yang produknya lebih dari itu. `/produk/list-dropdown` memang untuk ini:
 * payload-nya hanya id dan nama, serta menerima pencarian dan halaman.
 */
const fetchProducts = async (page = 1) => {
  const workspaceId = authStore.user.activeWorkspace?.id;
  if (!workspaceId) return;

  const requestId = ++productRequestId;
  isLoadingProducts.value = true;

  const response = await produkStore.onDropdownPage({
    workspaceId,
    search: productKeyword.value,
    page,
    limit: PRODUK_LIMIT,
  });

  // Sudah ada permintaan yang lebih baru; hasil ini tidak boleh menimpanya.
  if (requestId !== productRequestId) return;

  isLoadingProducts.value = false;
  if (!response?.success) return;

  const mapped = (response.data?.content ?? []).map((item: any) => ({
    name: item.namaProduk,
    value: item.id,
  }));

  productOptions.value =
    page === 1
      ? mapped
      : [
          ...productOptions.value,
          ...mapped.filter(
            (item: any) =>
              !productOptions.value.some((opt) => opt.value === item.value)
          ),
        ];

  productPage.value = page;
  productLast.value = response.data?.last ?? true;
};

const onSearchProduct = (keyword: string) => {
  productKeyword.value = keyword;
  fetchProducts(1);
};

const onLoadMoreProduct = () => {
  if (isLoadingProducts.value || productLast.value) return;

  fetchProducts(productPage.value + 1);
};

const fetchPayments = async (productId: string) => {
  productPayments.value = [];
  try {
    const res = await produkStore.onGetProductPayment(productId);
    if (res && res.data && Array.isArray(res.data)) {
      productPayments.value = res.data;
    }
  } catch (error) {
    console.error('Gagal ambil pembayaran:', error);
  }
};

const fetchAttributes = async (productId: string) => {
  if (!productId) return;
  isLoadingAttributes.value = true;
  productAttributes.value = [];

  try {
    const res = await produkStore.onGetProductAttribute(productId);
    if (res && res.data && Array.isArray(res.data)) {
      productAttributes.value = res.data;
    }
  } catch (error) {
    console.error('Gagal ambil variasi:', error);
  } finally {
    isLoadingAttributes.value = false;
  }
};

const onSelectProduct = (item: any) => {
  selectedProductName.value = item.name;
  formData.productId = String(item.value);

  formData.variantId = '';
  selectedAttributeName.value = '';
  selectedAttributeData.value = null;
  productAttributes.value = [];

  formData.metodePembayaran = '';
  productPayments.value = [];

  fetchAttributes(String(item.value));
  fetchPayments(String(item.value));
};

const onSelectAttribute = (item: any) => {
  selectedAttributeName.value = item.name;
  formData.variantId = item.value.id;
  selectedAttributeData.value = item.value;
};

const onSelectProvinsi = async (item: any) => {
  formData.provinsiId = item.value;
  selectedRegionNames.provinsi = item.name;

  formData.kotaId = '';
  selectedRegionNames.kota = '';
  locationStore.cities = [];

  formData.kecamatanId = '';
  selectedRegionNames.kecamatan = '';
  locationStore.districts = [];

  await locationStore.fetchCities(item.value);
};

const onSelectKota = async (item: any) => {
  formData.kotaId = item.value;
  selectedRegionNames.kota = item.name;

  formData.kecamatanId = '';
  selectedRegionNames.kecamatan = '';
  locationStore.districts = [];

  await locationStore.fetchDistricts(item.value);
};

const onSelectKecamatan = (item: any) => {
  formData.kecamatanId = item.value;
  selectedRegionNames.kecamatan = item.name;
};


const paymentOptions = computed(() => {
  return productPayments.value.map((payment: string) => ({
    name: payment.replace('_', ' '),
    value: payment,
  }));
});

const attributeOptions = computed(() => {
  return productAttributes.value.map((attr: any) => ({
    name: `${attr.deskripsi || 'Variasi'} - Rp ${attr.harga?.toLocaleString()}`,
    value: attr,
  }));
});

const provinceOptions = computed(() =>
  provinces.value.map((p: any) => ({ name: p.provinceName, value: p.id }))
);
const cityOptions = computed(() =>
  cities.value.map((c: any) => ({ name: c.cityName, value: c.id }))
);
const districtOptions = computed(() =>
  districts.value.map((d: any) => ({ name: d.districtName, value: d.id }))
);

const grandTotal = computed(() => {
  const hargaBarang = Number(selectedAttributeData.value?.harga || 0);
  const ongkir = Number(formData.ongkir || 0);
  const diskon = Number(formData.diskon || 0);

  return hargaBarang + ongkir - diskon;
});

const handleSimpan = () => {
  if (
    !formData.nama ||
    !formData.productId ||
    !formData.variantId ||
    !formData.metodePembayaran
  ) {
    alertStore.setAlert(
      'Mohon lengkapi Nama, Produk, Variasi, dan Metode Pembayaran.',
      'danger'
    );
    return;
  }
  showConfirmModal.value = true;
};

const onConfirmSave = async () => {
  showConfirmModal.value = false;
  isSubmitting.value = true;

  try {
    const payload = {
      idProduk: formData.productId,
      idAtributProduk: formData.variantId,
      namaLengkap: formData.nama,
      nomorWhatsapp: formData.nomorHandphone,
      alamat: formData.alamat,
      idProvinsi: Number(formData.provinsiId),
      idKota: Number(formData.kotaId),
      idKecamatan: Number(formData.kecamatanId),
      metodePembayaran: formData.metodePembayaran,
      status: formData.status,
      notes: formData.notes,
      diskon: Number(formData.diskon),
      source: 'chat',
    };

    const res = await orderStore.createOrder(payload);

    if (res.success) {
      alertStore.setAlert('Pesanan berhasil dibuat', 'success');
      router.push({ name: 'chat' });
    } else {
      alertStore.setAlert(
        res.message || 'Gagal membuat pesanan',
        'danger'
      );
    }
  } catch (error) {
    console.error('Error submit:', error);
    alertStore.setAlert('Terjadi kesalahan sistem', 'danger');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <DashboardContent>
    <AddOrder
      :form-data="formData"
      :selected-product-name="selectedProductName"
      :selected-attribute-name="selectedAttributeName"
      :selected-attribute-data="selectedAttributeData"
      :selected-region-names="selectedRegionNames"
      :product-options="productOptions"
      :attribute-options="attributeOptions"
      :payment-options="paymentOptions"
      :province-options="provinceOptions"
      :city-options="cityOptions"
      :district-options="districtOptions"
      :status-order-list="statusOrderList"
      :is-loading-attributes="isLoadingAttributes"
      :is-loading-products="isLoadingProducts"
      :has-more-products="!productLast"
      :is-submitting="isSubmitting"
      :show-confirm-modal="showConfirmModal"
      :grand-total="grandTotal"
      @select-product="onSelectProduct"
      @search-product="onSearchProduct"
      @load-more-product="onLoadMoreProduct"
      @select-attribute="onSelectAttribute"
      @select-provinsi="onSelectProvinsi"
      @select-kota="onSelectKota"
      @select-kecamatan="onSelectKecamatan"
      @select-status="(item: any) => (formData.status = item.value)"
      @select-payment="(item: any) => (formData.metodePembayaran = item.value)"
      @simpan="handleSimpan"
      @confirm="onConfirmSave"
      @cancel-modal="showConfirmModal = false"
      @back="router.back()" />
  </DashboardContent>
</template>

<route lang="yaml">
name: tambah-pesanan
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  breadcrumb:
    - name: Chat
      route: { name: 'chat' }
    - name: Tambah Pesanan
      route: null
</route>
