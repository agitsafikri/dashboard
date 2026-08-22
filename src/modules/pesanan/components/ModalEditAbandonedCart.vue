<script setup lang="ts">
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
  source: 'ABANDONED',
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
});

const fetchDetail = async () => {
  if (!props.data?.id) return;
  loading.value = true;

  // 1. Fetch Order Detail
  await pesananStore.onDetailAbandoned(props.data.id);
  detail.value = pesananStore.item;

  if (detail.value) {
    // Map to form
    form.value.id = detail.value.id;
    form.value.namaLengkap = detail.value.namaCustomer;
    // '+62' sudah jadi teks tetap pada mask input, jadi kode negara dilepas
    // agar tidak terbaca dobel (mis. 6289999 -> +62 6289 999)
    form.value.nomorWhatsapp = (detail.value.nomorWhatsapp || '').replace(
      /^62/,
      ''
    );
    form.value.alamat = detail.value.alamat;
    form.value.idProvinsi = detail.value.provinsi?.id;
    form.value.idKota = detail.value.kota?.id;
    form.value.idKecamatan = detail.value.kecamatan?.id;
    form.value.idProduk = detail.value.idProduk;
    form.value.idAtributProduk = detail.value.idAtributProduk;
    form.value.metodePembayaran = detail.value.metodePembayaran;
    selectedProvince.value = detail.value?.provinsi?.nama;
    selectedCity.value = detail.value?.kota?.nama;
    selectedDistrict.value = detail.value?.kecamatan?.nama;
    selectedProduct.value = detail.value?.namaProduk;

    // Initial fetch for location dependent dropdowns
    if (form.value.idProvinsi)
      await locationStore.onIndexCity(form.value.idProvinsi);
    if (form.value.idKota)
      await locationStore.onIndexDistrict(form.value.idKota);
  }

  // 2. Fetch Product List
  await produkStore.onList(workspaceId.value);
  if (form.value.idProduk) {
    await produkStore.onGetProductAttribute(form.value.idProduk);
    await produkStore.onGetProductPayment(form.value.idProduk);
  }

  // Respons detail hanya membawa idAtributProduk (tanpa deskripsi/harga),
  // jadi label & harga variasi diambil dari daftar atribut produk.
  const attribute = produkStore.availableAttributes.find(
    (attr: any) => attr.value === form.value.idAtributProduk
  );
  selectedVariation.value = attribute?.name ?? null;
  variationPrice.value = attribute?.harga ?? null;
  // variasi sudah tidak ada pada produk -> kosongkan agar wajib dipilih ulang
  if (!attribute) form.value.idAtributProduk = '';

  loading.value = false;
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
const handleSelectProduct = (selected: any) => {
  selectedProduct.value = selected.name;
  form.value.idProduk = selected.value;
  produkStore.onGetProductAttribute(selected.value);
  produkStore.onGetProductPayment(selected.value);
  resetSelectedVariation();
  resetSelectedPayment();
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
  payload.source = 'ADM_ABANDONED';
  if (payload.nomorWhatsapp) {
    payload.nomorWhatsapp = payload.nomorWhatsapp.replace(/\D/g, '');
  }

  const res = await pesananStore.onStore(payload);
  loading.value = false;

  if (res && res.success) {
    emit('refresh');
    emit('close');
  }
};

onMounted(() => {
  locationStore.onIndexProvince();
  fetchDetail();
});
</script>

<template>
  <Modal
    class="edit-pesanan-modal"
    :visible="visible"
    size="large"
    @close="emit('close')">
    <template #header="{ class: cls }">
      <div :class="cls">
        <span class="fw-bold fz-18 primary">Edit Pesanan</span>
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
                :list="produkStore.availableProducts"
                :selected="form.idProduk"
                :ro-value="selectedProduct"
                is-search-internal
                @select="handleSelectProduct"
                :message="info.idProduk.message"
                :message-type="info.idProduk.type"
                placeholder="Pilih Produk" />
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
