<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';

import ButtonCustom from '~/components/common/ButtonCustom.vue';
import Modal from '~/components/common/Modal.vue';
import TextAreaCustom from '~/components/common/TextAreaCustom.vue';
import InputCustom from '~/components/common/InputCustom.vue';
import SelectCustom from '~/components/common/SelectCustom.vue';

import { useLocationStore } from '~/modules/chat/store/locationStore';
import { useProdukStore } from '~/modules/produk/stores/produkStore';
import { useOrderStore } from '~/modules/chat/store/orderStore';
import { useAuthStore } from '~/modules/auth/stores/authStore';

const route = useRoute();
const router = useRouter();

const locationStore = useLocationStore();
const produkStore = useProdukStore();
const orderStore = useOrderStore();
const authStore = useAuthStore();

const { items: products } = storeToRefs(produkStore);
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

const selectedRegionNames = reactive({
  provinsi: '',
  kota: '',
  kecamatan: '',
});
const selectedProductName = ref('');
const selectedAttributeName = ref('');
const selectedAttributeData = ref<any>(null);

const productAttributes = ref<any[]>([]);
const productPayments = ref<string[]>([]);
const isLoadingAttributes = ref(false);
const isLoadingPayment = ref(false);
const isSubmitting = ref(false);
const showConfirmModal = ref(false);
const isPageLoading = ref(false);

const statusOrderList = [
  { name: 'Mark as Paid', value: 'PAID' },
  { name: 'Mark as Not Paid', value: 'UNPAID' },
  { name: 'Mark as Cancelled', value: 'CANCELLED' },
];

onMounted(async () => {
  const orderId = route.params.id;

  if (!orderId) {
    console.error('ID Order tidak ditemukan di URL');
    return;
  }

  isPageLoading.value = true;

  try {
    const workspaceId = authStore.user.activeWorkspace?.id;

    const promises = [];
    if (workspaceId) {
      promises.push(produkStore.onIndex({ page: 1, limit: 100, workspaceId }));
    }
    promises.push(locationStore.fetchProvinces());

    await Promise.all(promises);

    const res = await orderStore.fetchOrderDetail(String(orderId));

    if (res.success && res.data) {
      const data = res.data;

      formData.nama = data.namaPenerima;
      formData.nomorHandphone = data.nomorWhatsapp;
      formData.alamat = data.alamat;
      formData.notes = data.notes || '';
      formData.diskon = data.diskon;
      formData.status = data.status;
      formData.metodePembayaran = data.metodePembayaran;
      formData.ongkir = data.ongkir || 0;

      if (data.idProduk) {
        formData.productId = data.idProduk;

        const currentProd = products.value?.find(
          (p: any) => String(p.id) === String(data.idProduk)
        );
        if (currentProd) selectedProductName.value = currentProd.namaProduk;

        await fetchAttributes(data.idProduk);
        await fetchPayments(data.idProduk);

        if (data.atributProduk && data.atributProduk.id) {
          formData.variantId = data.atributProduk.id;

          selectedAttributeName.value = data.atributProduk.deskripsi;
          selectedAttributeData.value = data.atributProduk;
        }
      }

      if (data.provinsi && data.provinsi.id) {
        formData.provinsiId = data.provinsi.id;
        selectedRegionNames.provinsi = data.provinsi.provinceName;

        await locationStore.fetchCities(data.provinsi.id);
      }

      if (data.kota && data.kota.id) {
        formData.kotaId = data.kota.id;
        selectedRegionNames.kota = data.kota.cityName;

        await locationStore.fetchDistricts(data.kota.id);
      }

      if (data.kecamatan && data.kecamatan.id) {
        formData.kecamatanId = data.kecamatan.id;
        selectedRegionNames.kecamatan = data.kecamatan.districtName;
      }
    } else {
      console.error('Gagal load detail: Data null atau success false');
    }
  } catch (error) {
    console.error('Error on mounted edit:', error);
  } finally {
    isPageLoading.value = false;
  }
});

const fetchAttributes = async (productId: string) => {
  isLoadingAttributes.value = true;
  productAttributes.value = [];
  try {
    const res = await produkStore.onGetProductAttribute(productId);
    if (res?.data)
      productAttributes.value = Array.isArray(res.data) ? res.data : [];
  } finally {
    isLoadingAttributes.value = false;
  }
};

const fetchPayments = async (productId: string) => {
  isLoadingPayment.value = true;
  productPayments.value = [];
  try {
    const res = await produkStore.onGetProductPayment(productId);
    if (res?.data) productPayments.value = res.data;
  } finally {
    isLoadingPayment.value = false;
  }
};

const onSelectProduct = (item: any) => {
  selectedProductName.value = item.name;
  formData.productId = String(item.value);

  formData.variantId = '';
  selectedAttributeName.value = '';
  selectedAttributeData.value = null;
  formData.metodePembayaran = '';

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
  formData.kecamatanId = '';
  selectedRegionNames.kecamatan = '';
  await locationStore.fetchCities(item.value);
};

const onSelectKota = async (item: any) => {
  formData.kotaId = item.value;
  selectedRegionNames.kota = item.name;
  formData.kecamatanId = '';
  selectedRegionNames.kecamatan = '';
  await locationStore.fetchDistricts(item.value);
};

const onSelectKecamatan = (item: any) => {
  formData.kecamatanId = item.value;
  selectedRegionNames.kecamatan = item.name;
};

const productOptions = computed(
  () =>
    products.value?.map((p: any) => ({ name: p.namaProduk, value: p.id })) || []
);
const attributeOptions = computed(() =>
  productAttributes.value.map((a: any) => ({
    name: `${a.deskripsi} - Rp ${a.harga}`,
    value: a,
  }))
);
const paymentOptions = computed(() =>
  productPayments.value.map((p: string) => ({
    name: p.replace('_', ' '),
    value: p,
  }))
);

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
  const harga = Number(selectedAttributeData.value?.harga || 0);
  const ongkir = Number(formData.ongkir || 0);
  const diskon = Number(formData.diskon || 0);
  return harga + ongkir - diskon;
});

const handleSimpan = () => {
  showConfirmModal.value = true;
};

const onConfirmSave = async () => {
  showConfirmModal.value = false;
  isSubmitting.value = true;

  try {
    const payload = {
      id: route.params.id,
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

    const res = await orderStore.updateOrder(payload);

    if (res.success) {
      router.back();
    } else {
      alert('Gagal update pesanan: ' + res.message);
    }
  } catch (error) {
    console.error(error);
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <DashboardContent>
    <div v-if="isPageLoading" class="d-flex justify-content-center p-20">
      Loading data order...
    </div>
    <div v-else class="edit-pesanan border-1-solid-neutral">
      <div
        class="edit-pesanan-wrapper p-20 border-right-1-solid-neutral d-flex flex-direction-column gap-20">
        <div class="p-20-bottom border-bottom-1-solid-neutral">
          <p class="fz-px-20 fw-bold primary">Edit Pesanan</p>
        </div>
        <div class="d-flex gap-20">
          <!-- grid kiri -->
          <div class="d-flex flex-direction-column flex-1">
            <InputCustom
              label="Nama"
              v-model="formData.nama"
              required
              placeholder="Masukkan nama" />
            <InputCustom
              label="Nomor Handaphone"
              v-model="formData.nomorHandphone"
              required
              disabled
              placeholder="Masukkan nomor handaphone" />
            <TextAreaCustom label="Alamat" v-model="formData.alamat" />
            <SelectCustom
              label="Provinsi"
              class="w-auto"
              :ro-value="selectedRegionNames.provinsi"
              @select="onSelectProvinsi"
              :list="provinceOptions"
              :is-combobox="false"
              placeholder="Pilih Provinsi" />
            <SelectCustom
              label="Kiota/Kabupaten"
              class="w-auto"
              :ro-value="selectedRegionNames.kota"
              @select="onSelectKota"
              :list="cityOptions"
              :is-combobox="false"
              placeholder="Pilih Variasi Kiota/Kabupaten" />
            <SelectCustom
              label="Kecamatan"
              class="w-auto"
              :ro-value="selectedRegionNames.kecamatan"
              @select="onSelectKecamatan"
              :list="districtOptions"
              :is-combobox="false"
              placeholder="Pilih Variasi Kecamatan" />
          </div>
          <!-- grid kanan -->
          <div class="d-flex flex-direction-column flex-1">
            <SelectCustom
              label="Produk"
              class="w-auto"
              :ro-value="selectedProductName"
              @select="onSelectProduct"
              :list="productOptions"
              :is-combobox="false"
              placeholder="Pilih Produk" />
            <SelectCustom
              label="Variasi Produk"
              class="w-auto"
              :ro-value="selectedAttributeName"
              @select="onSelectAttribute"
              :list="attributeOptions"
              :is-combobox="false"
              :disabled="!formData.productId"
              placeholder="Pilih Variasi Produk" />
            <TextAreaCustom label="Notes" v-model="formData.notes" />
            <InputCustom
              type="number"
              label="Diskon Rp"
              v-model="formData.diskon"
              required
              placeholder="Masukkan diskon" />
            <SelectCustom
              label="Status Pesanan"
              class="w-auto"
              :ro-value="formData.status"
              @select="(e) => (formData.status = e.value)"
              :list="statusOrderList"
              :is-combobox="false"
              placeholder="Pilih Status Pesanan" />
            <SelectCustom
              label="Metode Pembayaran"
              class="w-auto"
              :ro-value="formData.metodePembayaran"
              @select="(e) => (formData.metodePembayaran = e.value)"
              :list="paymentOptions"
              :is-combobox="false"
              :disabled="!formData.productId"
              placeholder="Pilih Metode pembayaran" />
          </div>
        </div>
        <div class="d-flex align-items-center justify-content-flex-end gap-10">
          <ButtonCustom @click="router.back()" color="danger" type="outline"
            >Batal</ButtonCustom
          >
          <ButtonCustom
            type="outline"
            @click="handleSimpan"
            :loading="isSubmitting"
            >Simpan</ButtonCustom
          >
        </div>
      </div>
      <div class="ringkasan-pesanan-wrapper">
        <p class="p-20-y text-align-center primary fw-bold">
          Ringkasan Pesanan
        </p>
        <div
          class="border-1-solid-primary border-radius-10 w-p-90 h-500 m-auto d-flex flex-direction-column justify-content-space-between p-20">
          <div class="d-flex flex-direction-column gap-10 fz-px-14">
            <p class="fw-bold">
              Tanggal Order :
              <span class="fw-normal">{{
                new Date().toLocaleDateString('id-ID')
              }}</span>
            </p>
            <p class="fw-bold">
              Nama Produk :
              <span class="fw-normal">{{ selectedProductName || '-' }}</span>
            </p>
            <p class="fw-bold">
              Variasi :
              <span class="fw-normal">{{
                selectedAttributeData?.deskripsi || '-'
              }}</span>
            </p>
            <p class="fw-bold">
              Ongkos kirim :
              <span class="fw-normal"
                >Rp {{ Number(formData.ongkir).toLocaleString('id-ID') }}</span
              >
            </p>
            <p class="fw-bold">
              Potongan diskon :
              <span class="fw-normal text-danger"
                >- Rp
                {{ Number(formData.diskon).toLocaleString('id-ID') }}</span
              >
            </p>
          </div>
          <div
            class="d-flex align-items-center justify-content-space-between text-xl fw-bold border-top-1-solid-primary p-10-top">
            <p>Total</p>
            <p>Rp {{ grandTotal.toLocaleString('id-ID') }}</p>
          </div>
        </div>
      </div>
    </div>
  </DashboardContent>

  <Modal
    :visible="showConfirmModal"
    size="small"
    position="center"
    overflow="visible">
    <template #header>
      <div
        class="d-flex justify-content-space-between align-items-center border-bottom-2-solid-neutral p-10-bottom">
        <h3 class="fw-bold fz-px-18 m-0">Edit Pesanan</h3>
      </div>
    </template>

    <template #content>
      <p class="text-align-center p-20-y fz-px-16">Konfirmasi Edit pesanan?</p>
    </template>

    <template #action>
      <div class="d-flex justify-content-center gap-10 p-10-top">
        <ButtonCustom
          color="danger"
          type="outline"
          @click="showConfirmModal = false">
          Batal
        </ButtonCustom>
        <ButtonCustom
          type="outline"
          @click="onConfirmSave"
          :loading="isSubmitting">
          Simpan
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>

<style>
.edit-pesanan {
  display: flex;
}

.edit-pesanan-wrapper {
  width: 65%;
  border-right: 1px solid #e5e5e5;
}

.ringkasan-pesanan-wrapper {
  width: 35%;
}

@media (max-width: 768px) {
  .edit-pesanan {
    flex-direction: column;
  }

  .edit-pesanan-wrapper,
  .ringkasan-pesanan-wrapper {
    width: 100% !important;
    border: none;
  }
}
</style>

<route lang="yaml">
name: edit-pesanan
path: /chat/edit-pesanan/:id
meta:
  parent: chat
  layout: dashboardLayout
  requiredAuth: 1
  rolePermission: ['OWNER', 'ADMIN', 'CUSTOMER_SERVICE']
  breadcrumb:
    - name: Chat
      route: { name: 'chat' }
    - name: Edit Pesanan
      route: null
</route>
