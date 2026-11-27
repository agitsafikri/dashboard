<script setup lang="ts">
import { setMoneyDelimiter, removeDelimiter } from '~/functions/delimiter';
import { formatDateTime } from '~/functions/moment';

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

const emit = defineEmits(['close', 'refresh']);

const pesananStore = usePesananStore();
const locationStore = useLocationStore();
const produkStore = useProdukStore();
const alertStore = useAlertStore();
const authStore = useAuthStore();
const workspaceId = ref(authStore.user.activeWorkspace.id);
const selectedProvince = ref<any>(null);
const selectedCity = ref<any>(null);
const selectedDistrict = ref<any>(null);
const selectedProduct = ref<any>(null);
const selectedVariation = ref<any>(null);
const variationPrice = ref<any>(null);
const loading = ref(false);
const detail = ref<any>(null);
const vMaskaOption = ref({
  reversed: true,
  number: {
    locale: 'id',
    fraction: 2,
    unsigned: true,
  },
});

const form = ref({
  id: '',
  idProduk: '',
  idAtributProduk: '',
  namaLengkap: '',
  nomorWhatsapp: '',
  alamat: '',
  idProvinsi: null,
  idKota: null,
  idKecamatan: null,
  metodePembayaran: '',
  notes: '',
  diskon: 0 as any, // can be string during input
  status: '',
});

/* INFO / VALIDATION STATE */
const info = ref({
  namaLengkap: { type: '', message: '' },
  nomorWhatsapp: { type: '', message: '' },
  alamat: { type: '', message: '' },
  idProvinsi: { type: '', message: '' },
  idKota: { type: '', message: '' },
  idKecamatan: { type: '', message: '' },
  idProduk: { type: '', message: '' },
  idAtributProduk: { type: '', message: '' },
  metodePembayaran: { type: '', message: '' },
  status: { type: '', message: '' },
});

const ongkir = computed(() => detail.value?.ongkir || 0);
const total = computed(() => {
  const price = variationPrice.value || 0;
  const diskonVal =
    typeof form.value.diskon === 'string'
      ? removeDelimiter(form.value.diskon)
      : form.value.diskon;
  return price + ongkir.value - (diskonVal || 0);
});

const fetchDetail = async () => {
  if (!props.data?.id) return;
  loading.value = true;

  // 1. Fetch Order Detail
  await pesananStore.onDetail(props.data.id);
  detail.value = pesananStore.item;

  if (detail.value) {
    // Map to form
    form.value.id = detail.value.id;
    form.value.namaLengkap = detail.value.namaPenerima;
    form.value.nomorWhatsapp = detail.value.nomorWhatsapp;
    form.value.alamat = detail.value.alamat;
    form.value.idProvinsi = detail.value.provinsi?.id;
    form.value.idKota = detail.value.kota?.id;
    form.value.idKecamatan = detail.value.kecamatan?.id;
    form.value.idProduk = detail.value.idProduk;
    form.value.idAtributProduk = detail.value.atributProduk?.id;
    form.value.metodePembayaran = detail.value.metodePembayaran;
    form.value.notes = detail.value.notes || '';
    form.value.diskon = detail.value.diskon || 0;
    form.value.status = detail.value.status;
    selectedProvince.value = detail.value?.provinsi?.provinceName;
    selectedCity.value = detail.value?.kota?.cityName;
    selectedDistrict.value = detail.value?.kecamatan?.districtName;
    selectedProduct.value = detail.value?.namaProduk;
    selectedVariation.value = detail.value?.atributProduk?.deskripsi;
    variationPrice.value = detail.value?.atributProduk?.harga;

    // Initial fetch for location dependent dropdowns
    if (form.value.idProvinsi)
      await locationStore.onIndexCity(form.value.idProvinsi);
    if (form.value.idKota)
      await locationStore.onIndexDistrict(form.value.idKota);
  }

  // 2. Fetch Product List
  await fetchProducts(1);
  await produkStore.onGetProductAttribute(form.value.idProduk);
  await produkStore.onGetProductPayment(form.value.idProduk);

  loading.value = false;
};

/**
 * Opsi produk dipegang modal ini sendiri, bukan `produkStore.availableProducts`.
 * State itu diisi `onList()` yang menarik seluruh produk sekaligus dan masih
 * dipakai modal ubah abandoned cart; menimpanya dengan satu halaman hasil
 * pencarian akan melenyapkan produk yang sedang dipilih di sana.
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

/** produk yang menunggu konfirmasi sebelum benar-benar diganti */
const pendingProduct = ref<any>(null);

/**
 * Satu halaman opsi produk, dengan pencarian ke server. Sebelumnya seluruh
 * produk ditarik sekaligus lewat `onList()` dan disaring di browser — berat
 * untuk workspace dengan ratusan produk.
 *
 * Nama produk yang sedang terpasang tetap tampil karena dibaca dari
 * `selectedProduct`, bukan dicari di daftar opsi.
 */
const fetchProducts = async (page = 1) => {
  const requestId = ++productRequestId;
  isLoadingProducts.value = true;

  const response = await produkStore.onDropdownPage({
    workspaceId: workspaceId.value,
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

const handleSearchProduct = (keyword: string) => {
  productKeyword.value = keyword;
  fetchProducts(1);
};

const handleLoadMoreProduct = () => {
  if (isLoadingProducts.value || productLast.value) return;

  fetchProducts(productPage.value + 1);
};

const resetSelectedVariation = () => {
  form.value.idAtributProduk = '';
  selectedVariation.value = null;
  variationPrice.value = null;
};
const resetSelectedPayment = () => {
  form.value.metodePembayaran = '';
};

const getVariationPrice = (id: string) => {
  return produkStore.availableAttributes.find((attr) => attr.value === id)
    ?.harga;
};
const applyProduct = (selected: any) => {
  selectedProduct.value = selected.name;
  form.value.idProduk = selected.value;
  produkStore.onGetProductAttribute(selected.value);
  produkStore.onGetProductPayment(selected.value);
  resetSelectedVariation();
  resetSelectedPayment();
};

/**
 * Mengganti produk ikut membuang variasi dan metode pembayaran yang sudah
 * dipilih — pada pesanan yang sudah ada, itu kerugian yang tidak terlihat
 * sampai terlambat. Karena itu ditahan dulu dengan konfirmasi.
 *
 * Pengisian pertama (produk masih kosong) tidak membuang apa pun, jadi
 * tidak perlu ditanya.
 */
const handleSelectProduct = (selected: any) => {
  if (String(selected.value) === String(form.value.idProduk)) return;
  if (!form.value.idProduk) return applyProduct(selected);

  pendingProduct.value = selected;
};

const confirmChangeProduct = () => {
  if (pendingProduct.value) applyProduct(pendingProduct.value);

  pendingProduct.value = null;
};
const handleSelectVariation = (selected: any) => {
  selectedVariation.value = selected.name;
  form.value.idAtributProduk = selected.value;
  variationPrice.value = getVariationPrice(selected.value);
};
const handleSelectPayment = (selected: any) => {
  form.value.metodePembayaran = selected.value;
};

const resetSelectedCity = () => {
  form.value.idKota = null;
  selectedCity.value = null;
};
const resetSelectedDistrict = () => {
  form.value.idKecamatan = null;
  selectedDistrict.value = null;
};

/* Location Handlers */
const handleSelectProvince = async (selected: any) => {
  form.value.idProvinsi = selected.value;
  resetSelectedCity();
  resetSelectedDistrict();
  selectedProvince.value = selected.name;
  await locationStore.onIndexCity(selected.value);
};
const handleSelectCity = async (selected: any) => {
  form.value.idKota = selected.value;
  resetSelectedDistrict();
  selectedCity.value = selected.name;
  await locationStore.onIndexDistrict(selected.value);
};
const handleSelectDistrict = (selected: any) => {
  form.value.idKecamatan = selected.value;
  selectedDistrict.value = selected.name;
};

const handleSelectStatus = (selected: any) => {
  form.value.status = selected.value;
};

import { validateForm } from '~/functions/formHelper';

const validate = () => {
  let err = 0;
  const validation = {
    namaLengkap: {
      label: 'Nama',
      required: true,
    },
    nomorWhatsapp: {
      label: 'Nomor Handphone',
      required: true,
    },
    alamat: {
      label: 'Alamat',
      required: true,
    },
    idProvinsi: {
      label: 'Provinsi',
      required: true,
    },
    idKota: {
      label: 'Kota',
      required: true,
    },
    idKecamatan: {
      label: 'Kecamatan',
      required: true,
    },
    idProduk: {
      label: 'Produk',
      required: true,
    },
    idAtributProduk: {
      label: 'Variasi',
      required: true,
    },
    status: {
      label: 'Status',
      required: true,
    },
  };

  err += validateForm(validation, form.value, info.value);
  return err;
};

const submit = async () => {
  const error = validate();
  if (error > 0) {
    alertStore.setAlert(
      'Terdapat beberapa kesalahan pada form. Silakan periksa kembali.',
      'danger'
    );
    return;
  }

  loading.value = true;
  const payload = { ...form.value };
  if (typeof payload.diskon === 'string') {
    payload.diskon = removeDelimiter(payload.diskon);
  }
  if (payload.nomorWhatsapp) {
    payload.nomorWhatsapp = payload.nomorWhatsapp.replace(/\D/g, '');
  }

  const res = await pesananStore.onUpdate(payload);
  loading.value = false;

  if (res && res.success) {
    emit('refresh');
    emit('close');
  }
};

onMounted(() => {
  locationStore.onIndexProvince();
  fetchDetail();
  pesananStore.onGetStatus();
});
</script>

<template>
  <Modal
    class="edit-pesanan-modal"
    :visible="visible"
    size="extra-large"
    @close="emit('close')">
    <template #header="{ class: cls }">
      <div :class="cls">
        <span class="fw-bold fz-px-18 primary">Edit Pesanan</span>
      </div>
    </template>

    <template #content="{ class: cls }">
      <div :class="cls" class="p-16-top">
        <div
          v-if="loading && !detail"
          class="d-flex justify-content-center p-20">
          <!-- Loading state when initializing -->
          <span>Loading...</span>
        </div>
        <div v-else class="d-flex gap-24 flex-wrap-wrap">
          <!-- Left Column: Form -->
          <div class="d-flex flex-direction-row flex-1 w-min-300 gap-24">
            <!-- Customer Section -->
            <div class="d-flex flex-direction-column flex-1">
              <InputCustom
                label="Nama"
                required
                v-model="form.namaLengkap"
                :message="info.namaLengkap.message"
                :message-type="info.namaLengkap.type"
                placeholder="John Doe" />
              <InputCustom
                label="Nomor Handphone"
                required
                v-model="form.nomorWhatsapp"
                :message="info.nomorWhatsapp.message"
                :message-type="info.nomorWhatsapp.type"
                mask="+62 #### #### #### ####"
                placeholder="+62 xxxx xxxx xxxx" />
              <TextAreaCustom
                label="Alamat"
                required
                v-model="form.alamat"
                :message="info.alamat.message"
                :message-type="info.alamat.type"
                placeholder="Jalan..." />
              <SelectCustom
                label="Provinsi"
                required
                is-combobox
                :list="locationStore.provinces"
                :selected="form.idProvinsi"
                :ro-value="selectedProvince"
                @select="handleSelectProvince"
                :message="info.idProvinsi.message"
                :message-type="info.idProvinsi.type"
                placeholder="Pilih Provinsi" />
              <SelectCustom
                label="Kota/Kabupaten"
                required
                is-combobox
                :list="locationStore.cities"
                :selected="form.idKota"
                :ro-value="selectedCity"
                :disabled="!form.idProvinsi"
                @select="handleSelectCity"
                :message="info.idKota.message"
                :message-type="info.idKota.type"
                placeholder="Pilih Kota" />
              <SelectCustom
                label="Kecamatan"
                required
                is-combobox
                :list="locationStore.districts"
                :selected="form.idKecamatan"
                :ro-value="selectedDistrict"
                :disabled="!form.idKota"
                @select="handleSelectDistrict"
                :message="info.idKecamatan.message"
                :message-type="info.idKecamatan.type"
                placeholder="Pilih Kecamatan" />
            </div>

            <!-- Order Section -->
            <div class="flex-1">
              <SelectCustom
                label="Produk"
                required
                is-combobox
                :list="productOptions"
                :selected="form.idProduk"
                :ro-value="selectedProduct"
                is-find-external
                :options-loading="isLoadingProducts"
                :has-more="!productLast"
                :message="info.idProduk.message"
                :message-type="info.idProduk.type"
                placeholder="Cari atau pilih produk"
                @find-external="handleSearchProduct"
                @load-more="handleLoadMoreProduct"
                @select="handleSelectProduct" />
              <SelectCustom
                label="Variasi"
                required
                :list="produkStore.availableAttributes"
                :selected="form.idAtributProduk"
                :ro-value="selectedVariation"
                @select="handleSelectVariation"
                :message="info.idAtributProduk.message"
                :message-type="info.idAtributProduk.type"
                placeholder="Pilih Variasi" />
              <SelectCustom
                label="Metode Pembayaran"
                required
                :list="produkStore.availablePayments"
                :selected="form.metodePembayaran"
                :ro-value="form.metodePembayaran"
                @select="handleSelectPayment"
                placeholder="Pilih Metode" />
              <TextAreaCustom
                label="Notes"
                v-model="form.notes"
                placeholder="Notes" />
              <!-- Diskon -->
              <div>
                <p class="fw-bold m-8-bottom text-align-center">Diskon</p>
                <div class="d-flex gap-8">
                  <InputCustom v-model="form.diskon" :mask="vMaskaOption">
                    <template #prefix-icon="{ class: cls }">
                      <span :class="cls" class="fz-em-08">Rp</span>
                    </template>
                  </InputCustom>
                </div>
              </div>
              <SelectCustom
                class="m-10-top"
                label="Status"
                required
                :list="pesananStore.actionStatus"
                :selected="form.status"
                :ro-value="form.status"
                @select="handleSelectStatus"
                placeholder="Pilih Status" />
            </div>
          </div>

          <!-- Right Column: Summary -->
          <div class="w-min-300 sticky-top-70">
            <h4
              class="fw-bold m-16-bottom text-align-center text-dcr-underline">
              Ringkasan Pesanan
            </h4>
            <div class="border-1-solid-neutral p-16 border-radius-8 fz-em-08">
              <div class="m-16-bottom">
                <p class="fw-bold">
                  Tanggal Order:
                  <span class="fw-normal">{{
                    formatDateTime(detail?.tanggalOrder)
                  }}</span>
                </p>
              </div>

              <div class="products-summary m-16-bottom">
                <p class="fw-bold m-8-bottom">
                  {{ selectedProduct?.name || detail?.namaProduk || '-' }}
                </p>
                <p class="fw-bold m-8-bottom">Variasi:</p>

                <div class="d-flex justify-content-space-between m-4-bottom">
                  <span class="text-grey fz-px-14">
                    {{ selectedVariation || '-' }}</span
                  >
                  <span class="fz-px-14">{{
                    setMoneyDelimiter(variationPrice || 0)
                  }}</span>
                </div>
                <div class="d-flex justify-content-space-between m-4-bottom">
                  <span class="text-grey fz-px-14">Ongkos kirim</span>
                  <span class="fz-px-14">{{ setMoneyDelimiter(ongkir) }}</span>
                </div>
                <div class="d-flex justify-content-space-between m-4-bottom">
                  <span class="text-grey fz-px-14">Potongan Diskon</span>
                  <span class="fz-px-14">{{
                    setMoneyDelimiter(removeDelimiter(form.diskon))
                  }}</span>
                </div>
              </div>

              <div
                class="d-flex justify-content-space-between border-top-1-solid-neutral p-16-top fw-bold fz-px-18 primary">
                <span>Total</span>
                <span>{{ setMoneyDelimiter(total) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <template #action="{ class: cls }">
      <div class="d-flex justify-content-end gap-10" :class="cls">
        <ButtonCustom type="outline" color="neutral" @click="emit('close')">
          Batal
        </ButtonCustom>
        <ButtonCustom color="primary" @click="submit" :loading="loading">
          Simpan
        </ButtonCustom>
      </div>
    </template>
  </Modal>

  <Modal :visible="!!pendingProduct" size="small" position="center">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <span class="fw-bold">Ubah Produk</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <p :class="cls" class="text-align-center p-20-y fz-px-16">
        Apakah kamu yakin ingin merubah produk?
      </p>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="pendingProduct = null">
          Batal
        </ButtonCustom>
        <ButtonCustom color="primary" @click="confirmChangeProduct">
          Ya
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.text-grey {
  color: #666;
}
.sticky-top-70 {
  position: sticky;
  top: 70px;
}
</style>
