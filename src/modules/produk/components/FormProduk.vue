<script setup lang="ts">
import deleteOutline from 'icons/DeleteOutline.vue';
import eye from 'icons/Eye.vue';
import percentOutline from 'icons/PercentOutline.vue';
import plus from 'icons/Plus.vue';
import slashForward from 'icons/SlashForward.vue';
import check from 'icons/Check.vue';
import contentCopy from 'icons/ContentCopy.vue';
import alertOutline from 'icons/AlertOutline.vue';
import logoFull from '~/assets/images/logo-full.png';
import codIcon from '~/assets/images/cod-icon.png';
import bankTransferIcon from '~/assets/images/bank-transfer-icon.png';
import {
  inputNumberLimitation,
  preventSpaceAndSlash,
  validateForm,
  validateArrayForm,
} from '~/functions/formHelper';
import ModalFormGudang from '~/modules/pengaturan/workspace-management/gudang/components/ModalFormGudang.vue';
import { setMoneyDelimiter } from '~/functions/delimiter';
import { useFormConfigStore } from '~/modules/produk/stores/formConfigStore';
import { effectivePlaceholder } from '~/modules/produk/utils/fieldTypeMeta';

const produkStore = useProdukStore();
const formConfigStore = useFormConfigStore();
const gudangStore = useGudangStore();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const alertStore = useAlertStore();
const masterStore = useMasterStore();
const headerStore = useHeaderStore();
// Dasar perhitungan biaya COD. Nilainya kontrak backend, jangan diubah:
// hanya-produk = harga setelah diskon, produk-pengiriman = harga + ongkir,
// hanya-pengiriman = ongkir saja.
const tipeBiayaList = ref([
  {
    name: 'Hanya Produk',
    value: 'hanya-produk',
  },
  {
    name: 'Produk + Pengiriman',
    value: 'produk-pengiriman',
  },
  {
    name: 'Hanya Pengiriman',
    value: 'hanya-pengiriman',
  },
]);
const listGudang: Ref<Array<any>> = ref([]);
const roValueGudang = ref('');
const formPage = ref(1);
const modal: Ref<string | null> = ref(null);
const loading: Ref<string | null> = ref(null);
const formState = ref(route.params.id ? 'edit' : 'create');

// Customer service hanya boleh melihat produk. Seluruh kontrol dikunci lewat
// <fieldset disabled>, jadi field yang ditambahkan nanti ikut terkunci tanpa
// perlu diingat satu per satu. Penegakan sebenarnya tetap tugas backend.
const isReadonly = computed(
  () => authStore.user.role === 'CUSTOMER_SERVICE'
);
const produkId = computed(() => (route.params.id as string) || null);
const finalUrlCheckout = ref('');
// const listFieldType = [
//   {
//     name: 'Input',
//     value: 'Input',
//   },
//   {
//     name: 'Textarea',
//     value: 'Textarea',
//   },
// ];
// Pratinjau "Data Penerima" mengikuti konfigurasi form aktif (formConfigStore)
const previewFields = computed(() =>
  formConfigStore.fields.filter((f) => f.isActive)
);
const isLocationPreview = (t: string) =>
  t === 'PROVINCE' || t === 'CITY' || t === 'DISTRICT';
const previewOptions = (opts: any) =>
  (opts || []).map((o: any) => ({ name: o.label, value: o.value }));

// Saat label disembunyikan, placeholder menjadi satu-satunya petunjuk pengisian.
// Field aktif tanpa placeholder akan tampil sebagai kotak kosong (TDD §4.4).
const fieldsWithoutPlaceholder = computed(() =>
  formConfigStore.fields
    .filter((f) => f.isActive && !f.placeholder?.trim())
    .map((f) => f.label)
);

// Pratinjau menampilkan apa yang benar-benar dilihat pelanggan: tanpa label dan
// dengan placeholder efektif ketika `hideFormLabel` aktif (TDD §4.5).
const previewLabel = (field: any) =>
  produkStore.item.hideFormLabel ? '' : field.label;

const previewPlaceholder = (field: any) =>
  effectivePlaceholder(field, !!produkStore.item.hideFormLabel);

const vMaskaOption = ref({
  reversed: true,
  number: {
    locale: 'id',
    fraction: 2,
    unsigned: true,
  },
});
const isCOD = ref(false);
const codConfig = ref({
  tipe: 'COD',
  config: {
    persentaseBiaya: 0,
    tipeBiaya: '',
    roValueTipeBiaya: '',
    minimalBiaya: 0,
    maksimalBiaya: 0,
  },
});
const isBankTransfer = ref(false);
const bankTransferConfig = ref({
  tipe: 'Bank Transfer',
  config: {
    deskripsi: '',
  },
});
const isCountdown = ref(false);
const countdownConfig = ref({
  type: 'Countdown',
  config: {
    jam: 0,
    menit: 0,
    detik: 0,
  },
});
const isFlashSale = ref(false);
const flashSaleConfig = ref({
  type: 'Flash Sale',
  config: {
    stok: 0,
    pesan: '',
  },
});
const isPesanTambahan = ref(false);
const pesanTambahanConfig = ref({
  type: 'Pesan Tambahan',
  config: {
    pesan: '',
  },
});
const idWorkspace = ref(authStore.user.activeWorkspace.id);

const initData = () => {
  produkStore.item = initProduk();
  produkStore.resetInfo();

  // produkStore.item.formConfig = [...defaultFormConfig];
  // produkStore.info.formConfig = defaultFormConfig.map(() => ({
  //   label: { type: '', message: '' },
  //   tipeField: { type: '', message: '' },
  //   placeholder: { type: '', message: '' },
  // }));
};
const addPoinProduk = () => {
  produkStore.item.poinFitur = [...produkStore.item.poinFitur, ''];
  produkStore.info.poinFitur = [
    ...produkStore.info.poinFitur,
    { type: '', message: '' },
  ];
};
const removePoinProduk = (index: number) => {
  produkStore.item.poinFitur.splice(index, 1);
  produkStore.info.poinFitur.splice(index, 1);
};

const addAtributProduk = () => {
  produkStore.item.atributProduk = [
    ...produkStore.item.atributProduk,
    { deskripsi: '', harga: '', berat: '' },
  ];
  produkStore.info.itemAtributProduk = [
    ...produkStore.info.itemAtributProduk,
    {
      deskripsi: { type: '', message: '' },
      harga: { type: '', message: '' },
      berat: { type: '', message: '' },
    },
  ];
};
const removeAtributProduk = (index: number) => {
  produkStore.item.atributProduk.splice(index, 1);
  produkStore.info.itemAtributProduk.splice(index, 1);
};

const addTestimoni = () => {
  produkStore.item.testimoni = [
    ...produkStore.item.testimoni,
    { file: null, nama: '', pesan: '', urlGambar: '' },
  ];
  produkStore.info.testimoni = [
    ...produkStore.info.testimoni,
    { type: '', message: '' },
  ];
};
const removeTestimoni = (index: number) => {
  produkStore.item.testimoni.splice(index, 1);
  produkStore.info.testimoni.splice(index, 1);
};

// const addFormConfig = () => {
//   produkStore.item.formConfig = [
//     ...produkStore.item.formConfig,
//     {
//       isMandatory: false,
//       label: '',
//       tipeField: 'Input',
//       placeholder: '',
//     },
//   ];
//   produkStore.info.formConfig = [
//     ...produkStore.info.formConfig,
//     {
//       label: { type: '', message: '' },
//       tipeField: { type: '', message: '' },
//       placeholder: { type: '', message: '' },
//     },
//   ];
// };

// const removeFormConfig = (index: number) => {
//   produkStore.item.formConfig.splice(index, 1);
//   produkStore.info.formConfig.splice(index, 1);
// };

const handleSelectTipeBiaya = (selected: any) => {
  codConfig.value.config.tipeBiaya = selected.value;
  codConfig.value.config.roValueTipeBiaya = selected.name;
};
const getListGudang = async () => {
  const response = await gudangStore.onIndex({
    workspaceId: idWorkspace.value,
  });
  if (response.success) {
    listGudang.value = response.data.content.map((item: any) => ({
      name: item.namaGudang,
      value: item.id,
    }));
  }
};

const handleSelectGudang = (selected: any) => {
  produkStore.item.idGudang = selected.value;
  roValueGudang.value = selected.name;
};

// const handleSelectFieldType = (selected: any, index: number) => {
//   produkStore.item.formConfig[index].tipeField = selected.value;
// };

const mappingData = () => {
  let item: any = produkStore.item;

  item.idGudang = item.gudang.id;
  item.idWorkspace = idWorkspace.value;
  item.facebookPixelId = item.idFacebookPixelId;
  item.googleGtmId = item.idGoogleGtmId;

  if (item.gambarProduk.length > 0) {
    item.fileGambarProduk = item.gambarProduk.map((item: any) => ({
      url: produkStore.getImageUrl(item),
      file: null,
      type: 'image/*',
    }));
  }

  if (item.poinFitur.length === 0) {
    item.poinFitur = [''];
  }

  if (item.atributProduk.length === 0) {
    item.atributProduk = [{ deskripsi: '', harga: '', berat: '' }];
  }

  roValueGudang.value = item.gudang ? item.gudang.namaGudang : '';

  if (item.pembayaran.length > 0) {
    item.pembayaran.forEach((item: any) => {
      if (item.tipe === 'COD') {
        isCOD.value = true;
        codConfig.value.config = { ...item.config };
      }
      if (item.tipe === 'Bank Transfer') {
        isBankTransfer.value = true;

        bankTransferConfig.value.config = { ...item.config };
      }
    });
  }

  // if (item.formConfig.length > 0) {
  //   info.formConfig = item.formConfig.map(() => ({
  //     label: { type: '', message: '' },
  //     tipeField: { type: '', message: '' },
  //     placeholder: { type: '', message: '' },
  //   }));
  // }

  if (item.ekstra.length > 0) {
    item.ekstra.forEach((item: any) => {
      if (item.type === 'Countdown') {
        isCountdown.value = true;
        countdownConfig.value.config = { ...item.config };
      }
      if (item.type === 'Flash Sale') {
        isFlashSale.value = true;
        flashSaleConfig.value.config = { ...item.config };
      }
      if (item.type === 'Pesan Tambahan') {
        isPesanTambahan.value = true;
        pesanTambahanConfig.value.config = { ...item.config };
      }
    });
  }

  if (item.testimoni.length > 0) {
    item.testimoni.forEach((item: any) => {
      if (!item.urlGambar) {
        item.file = null;
      } else {
        item.file = {
          type: 'image/*',
          url: produkStore.getImageUrl(item.urlGambar),
        };
      }
    });
  }

  produkStore.info.itemAtributProduk = item.atributProduk.map(() => ({
    deskripsi: { type: 'info', message: '' },
    harga: { type: 'info', message: '' },
    berat: { type: 'info', message: '' },
  }));

  produkStore.info.poinFitur = item.poinFitur.map(() => ({
    type: 'info',
    message: '',
  }));

  produkStore.info.testimoni = item.testimoni.map(() => ({
    type: 'info',
    message: '',
  }));
};

const getData = async () => {
  loading.value = 'get-data';
  const response = await produkStore.onDetail(route.params.id as string);
  if (response.success) {
    mappingData();
  }
  loading.value = null;
};

const uploadFile = async (file: any) => {
  const response = await produkStore.onUploadProductFile(file);
  return response;
};

const validate = () => {
  let error = 0;
  const validation = {
    namaProduk: {
      label: 'Nama Produk',
      required: true,
    },
    urlCheckout: {
      label: 'URL Halaman Checkout',
      required: true,
    },
    fileGambarProduk: {
      label: 'Gambar Produk',
      required: true,
      maxItems: 5,
    },
    atributProduk: {
      label: 'Atribut Produk',
      required: true,
      minItems: 1,
    },
  };

  error += validateForm(validation, produkStore.item, produkStore.info);

  const itemAtributProdukValidation = {
    deskripsi: {
      label: 'Nama Variasi',
      required: true,
    },
    harga: {
      label: 'Harga',
      required: true,
      minValue: 1,
    },
    berat: {
      label: 'Berat',
      required: true,
      minValue: 0,
    },
  };

  error += validateArrayForm(
    itemAtributProdukValidation,
    produkStore.item.atributProduk,
    produkStore.info.itemAtributProduk
  );

  return error;
};

const handleConfigsWhileSubmit = (payload: any) => {
  let isEdit: boolean = route.params.id ? true : false;
  if (!isEdit) {
    for (const item of payload.pembayaran) {
      if (item.tipe === 'COD') {
        item.config.minimalBiaya = removeDelimiter(item.config.minimalBiaya);
        item.config.maksimalBiaya = removeDelimiter(item.config.maksimalBiaya);
      }
    }

    for (const item of payload.ekstra) {
      if (item.type === 'Flash Sale') {
        item.config.stok = removeDelimiter(item.config.stok);
      }
    }
  } else {
    if (isCOD.value)
      payload.pembayaran.map((item: any) => {
        if (item.tipe === 'COD') {
          item.config = {
            ...codConfig.value.config,
            minimalBiaya: removeDelimiter(codConfig.value.config.minimalBiaya),
            maksimalBiaya: removeDelimiter(
              codConfig.value.config.maksimalBiaya
            ),
          };
        }
      });

    if (isBankTransfer.value)
      payload.pembayaran.map((item: any) => {
        if (item.tipe === 'Bank Transfer') {
          item.config = {
            ...bankTransferConfig.value.config,
          };
        }
      });

    if (isCountdown.value)
      payload.ekstra.map((item: any) => {
        if (item.type === 'Countdown') {
          item.config = {
            ...countdownConfig.value.config,
          };
        }
      });

    if (isFlashSale.value)
      payload.ekstra.map((item: any) => {
        if (item.type === 'Flash Sale') {
          item.config = {
            ...flashSaleConfig.value.config,
            stok: removeDelimiter(flashSaleConfig.value.config.stok),
          };
        }
      });

    if (isPesanTambahan.value)
      payload.ekstra.map((item: any) => {
        if (item.type === 'Pesan Tambahan') {
          item.config = {
            ...pesanTambahanConfig.value.config,
          };
        }
      });
  }
};

const mappingPayload = async (payload: any) => {
  if (payload.fileGambarProduk.length > 0) {
    payload.gambarProduk = [];
  }
  for (const item of payload.fileGambarProduk) {
    if (!item.file) payload.gambarProduk.push(item.url);
    else {
      const response = await uploadFile(item);
      payload.gambarProduk.push(response.data);
    }
  }
  for (const item of payload.atributProduk) {
    item.harga = removeDelimiter(item.harga);
    item.berat = removeDelimiter(item.berat);
  }

  handleConfigsWhileSubmit(payload);

  payload.testimoni = await Promise.all(
    payload.testimoni.map(async (item: any) => {
      if (item.file?.file) {
        item.url = await uploadFile(item.file);
        item.urlGambar = item.url.data;
      }
      delete item.file;
      delete item.url;
      return item;
    })
  );

  return payload;
};

const submitData = async () => {
  try {
    loading.value = 'submit-data';
    const error = validate();
    if (error) {
      loading.value = null;
      alertStore.setAlert(
        'Terdapat beberapa kesalahan pada form. Silakan periksa kembali.',
        'danger'
      );
      return;
    }

    const payload: any = await mappingPayload(produkStore.item);
    if (formState.value === 'create') {
      delete payload.id;
      // Konfigurasi form ikut terkirim saat membuat produk (semantik merge)
      payload.formConfig = formConfigStore.toPayloadMerge();
    } else {
      // Mode Edit: konfigurasi dikelola PUT tersendiri — jangan kirim di sini
      delete payload.formConfig;
    }

    const response = await produkStore.onStore(payload);
    if (response.success) {
      // Tandai konfigurasi sebagai tersimpan agar guard navigasi tidak menahan
      formConfigStore.syncPristine();
      modal.value = 'success';
      finalUrlCheckout.value = response.data;
    }
    loading.value = null;
  } catch (error) {
    loading.value = null;
  }
};

const toogleIsCOD = () => {
  if (isCOD.value) produkStore.item.pembayaran.push({ ...codConfig.value });
  else
    produkStore.item.pembayaran = produkStore.item.pembayaran.filter(
      (item: any) => item.tipe !== 'COD'
    );
};

const toogleIsBankTransfer = () => {
  if (isBankTransfer.value)
    produkStore.item.pembayaran.push({ ...bankTransferConfig.value });
  else
    produkStore.item.pembayaran = produkStore.item.pembayaran.filter(
      (item: any) => item.tipe !== 'Bank Transfer'
    );
};

const toogleIsCountdown = () => {
  if (isCountdown.value)
    produkStore.item.ekstra.push({ ...countdownConfig.value });
  else
    produkStore.item.ekstra = produkStore.item.ekstra.filter(
      (item: any) => item.type !== 'Countdown'
    );
};

const toogleIsFlashSale = () => {
  if (isFlashSale.value)
    produkStore.item.ekstra.push({ ...flashSaleConfig.value });
  else
    produkStore.item.ekstra = produkStore.item.ekstra.filter(
      (item: any) => item.type !== 'Flash Sale'
    );
};

const toogleIsPesanTambahan = () => {
  if (isPesanTambahan.value)
    produkStore.item.ekstra.push({ ...pesanTambahanConfig.value });
  else
    produkStore.item.ekstra = produkStore.item.ekstra.filter(
      (item: any) => item.type !== 'Pesan Tambahan'
    );
};

const copyUrl = () => {
  navigator.clipboard.writeText(finalUrlCheckout.value);
  alertStore.setAlert('Link berhasil disalin', 'success');
};

const openCheckout = () => {
  window.open(finalUrlCheckout.value, '_blank');
};

const closeModal = () => {
  modal.value = null;
  router.push({ name: 'produk' });
};

const showGudangModal = ref(false);

const openGudangModal = () => {
  showGudangModal.value = true;
};

const listFacebookPixel: Ref<Array<any>> = ref([]);
const onFindFacebookPixel = async (search: string) => {
  const response = await masterStore.onGetFacebookPixelId(search);
  if (response.success) {
    listFacebookPixel.value = response.data.map((item: any) => ({
      name: item,
      value: item,
    }));
  }
};

const listGoogleGtm: Ref<Array<any>> = ref([]);
const onFindGoogleGtm = async (search: string) => {
  const response = await masterStore.onGetGoogleTagManagerId(search);
  if (response.success) {
    listGoogleGtm.value = response.data.map((item: any) => ({
      name: item,
      value: item,
    }));
  }
};

const onGudangSubmited = async () => {
  await getListGudang();
  showGudangModal.value = false;
};

onMounted(() => {
  // Breadcrumb di meta route selalu tertulis "Ubah Produk"; untuk CS halaman
  // ini adalah detail, bukan form ubah.
  if (isReadonly.value) {
    headerStore.setBreadcrumb([
      { name: 'Produk', route: { name: 'produk' } },
      { name: 'Detail Produk', route: null },
    ]);
  }

  // formConfigStore adalah singleton yang tidak pernah direset sendiri — tanpa ini
  // pratinjau produk baru masih menampilkan konfigurasi produk yang dibuka sebelumnya.
  formConfigStore.reset();

  if (route.params.id) {
    // Konfigurasi dimuat di sini, paralel dengan detail produk, bukan menunggu
    // FormConfigTab ter-mount di step 2. Tanpa ini pratinjau "Data Penerima"
    // kosong sampai pengguna menekan "Selanjutnya".
    getData();
    formConfigStore.onGetFormConfig(route.params.id as string);
  } else {
    initData();
    formConfigStore.initForCreate();
  }

  produkStore.item.idWorkspace = idWorkspace.value;
  formPage.value = 1;
  getListGudang();
});
</script>

<template>
  <Modal
    class="success-modal"
    v-if="modal === 'success'"
    :visible="modal === 'success'">
    <template #content="{ class: cls }">
      <div
        class="text-align-center d-flex flex-direction-column align-items-center"
        :class="cls">
        <h3 class="primary">Produk berhasil disimpan</h3>
        <p class="black fw-500">Produk anda aktif dan siap dibagikan!</p>
        <p class="black fw-500">
          salin URL berikut untuk mengakses halaman Checkout Produk
        </p>
        <div class="d-flex align-items-center w-p-80 gap-8 m-16-top">
          <InputCustom
            field-id="url-produk"
            field-name="url-produk"
            v-model="finalUrlCheckout"
            readonly
            :with-message="false" />
          <ButtonCustom color="primary" type="text" @click="copyUrl">
            <contentCopy />
          </ButtonCustom>
        </div>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-space-between gap-10" :class="cls">
        <ButtonCustom color="primary" type="text" @click="openCheckout">
          <div class="d-flex align-items-center">
            <eye class="m-8-right" /> Lihat Halaman Checkout
          </div>
        </ButtonCustom>
        <ButtonCustom color="secondary" @click="closeModal">
          Selesai
        </ButtonCustom>
      </div>
    </template>
  </Modal>
  <div class="form-produk">
    <div class="left-pane">
      <div v-if="formPage === 1">
        <fieldset class="form-lock" :disabled="isReadonly">
        <div class="card">
          <p class="primary fw-bold m-16-bottom">Produk</p>
          <InputCustom
            label="Nama Produk"
            field-id="nama-produk"
            field-name="nama-produk"
            required
            v-model="produkStore.item.namaProduk"
            :message-type="produkStore.info.namaProduk.type"
            :message="produkStore.info.namaProduk.message"
            placeholder="Masukkan nama produk" />
          <InputCustom
            label="URL Halaman Checkout"
            required
            field-id="url-produk"
            field-name="url-produk"
            v-model="produkStore.item.urlCheckout"
            :message-type="produkStore.info.urlCheckout.type"
            :message="produkStore.info.urlCheckout.message"
            @keydown="preventSpaceAndSlash($event)"
            placeholder="Masukkan url halaman checkout">
            <template #prefix-icon="{ class: cls }">
              <slashForward :class="cls" />
            </template>
          </InputCustom>

          <MultipleFileUpload
            :disabled="isReadonly"
            label="Gambar Produk"
            required
            :width="100"
            :height="100"
            :files="produkStore.item.fileGambarProduk"
            :size="5000000"
            :accepted-files="'.jpg, .jpeg, .png'"
            :max-files="5"
            with-message
            :message-type="produkStore.info.fileGambarProduk.type"
            :message="produkStore.info.fileGambarProduk.message"
            @on-upload="(e) => (produkStore.item.fileGambarProduk = e)" />
          <div class="gambar-produk"></div>
        </div>
        <div class="card">
          <p class="primary fw-bold m-16-bottom">Poin-poin</p>
          <div class="points">
            <div
              class="d-flex align-items-center m-8-bottom"
              :class="'point-' + (index + 1)"
              v-for="(_, index) in produkStore.item.poinFitur"
              :key="index">
              <InputCustom
                :field-id="'poin-produk' + (index + 1)"
                :field-name="'poin-produk' + (index + 1)"
                required
                v-model="produkStore.item.poinFitur[index]"
                placeholder="Masukkan poin produk" />
              <deleteOutline
                v-if="!isReadonly"
                class="m-8-left danger cursor-pointer"
                @click="removePoinProduk(index)" />
            </div>
          </div>
          <ButtonCustom
            v-if="!isReadonly"
            color="neutral"
            type="outline"
            class="w-p-100 m-8-top"
            @click="addPoinProduk">
            <plus />
          </ButtonCustom>
        </div>
        <div class="card">
          <p class="primary fw-bold m-16-bottom">Pengaturan Harga</p>
          <div class="price-variations">
            <div
              class="d-flex align-items-center m-8-bottom"
              :class="'price-' + (index + 1)"
              v-for="(_, index) in produkStore.item.atributProduk"
              :key="index">
              <div
                class="wrap neutral-100-bg flex-wrap-wrap card w-p-100 d-flex gap-8">
                <InputCustom
                  custom-class="w-p-100"
                  label="Nama Variasi"
                  :field-id="'nama-variasi' + (index + 1)"
                  :field-name="'nama-variasi' + (index + 1)"
                  required
                  v-model="produkStore.item.atributProduk[index].deskripsi"
                  with-message
                  :message="
                    produkStore.info.itemAtributProduk[index]?.deskripsi
                      ?.message
                  "
                  :message-type="
                    produkStore.info.itemAtributProduk[index]?.deskripsi?.type
                  "
                  placeholder="Masukkan nama variasi harga" />
                <InputCustom
                  class="flex-1"
                  label="Harga"
                  placeholder="Masukkan harga"
                  :field-id="'harga' + (index + 1)"
                  :field-name="'harga' + (index + 1)"
                  :mask="vMaskaOption"
                  v-model="produkStore.item.atributProduk[index].harga"
                  with-message
                  :message="
                    produkStore.info.itemAtributProduk[index]?.harga?.message
                  "
                  :message-type="
                    produkStore.info.itemAtributProduk[index]?.harga?.type
                  "
                  required>
                  <template #prefix-icon="{ class: cls }">
                    <div :class="cls" class="fz-em-08">Rp</div>
                  </template>
                </InputCustom>
                <InputCustom
                  class="flex-1"
                  label="Berat"
                  :field-id="'berat' + (index + 1)"
                  :field-name="'berat' + (index + 1)"
                  required
                  :mask="vMaskaOption"
                  v-model="produkStore.item.atributProduk[index].berat"
                  with-message
                  :message="
                    produkStore.info.itemAtributProduk[index]?.berat?.message
                  "
                  :message-type="
                    produkStore.info.itemAtributProduk[index]?.berat?.type
                  "
                  placeholder="Masukkan berat">
                  <template #prefix-icon="{ class: cls }">
                    <div :class="cls" class="fz-em-08">(gr)</div>
                  </template>
                </InputCustom>
              </div>
              <deleteOutline
                v-if="!isReadonly"
                class="m-8-left danger cursor-pointer"
                @click="removeAtributProduk(index)" />
            </div>
          </div>
          <ButtonCustom
            v-if="!isReadonly"
            color="neutral"
            type="outline"
            class="w-p-100 m-8-top"
            @click="addAtributProduk">
            <plus />
          </ButtonCustom>
          <span
            class="message danger fz-em-07 m-8-top fw-500"
            v-if="produkStore.info.atributProduk.type === 'error'">
            {{ produkStore.info.atributProduk.message }}
          </span>

          <div class="border-top-1-solid-neutral m-16-top p-16-top">
            <SwitchButton
              :disabled="isReadonly"
              :value="produkStore.item.hidePrice"
              label="Sembunyikan harga"
              @input="produkStore.item.hidePrice = $event" />
            <p class="fz-px-12 neutral-900 m-4-top">
              Harga produk di atas nama produk tidak ditampilkan di halaman
              checkout. Harga tetap dikirim pada pesan WhatsApp konfirmasi
              pesanan.
            </p>
          </div>
        </div>
        <div class="card">
          <p class="primary fw-bold m-16-bottom">Pembayaran</p>
          <div class="payment-options">
            <div
              class="payment-option border-1-solid-neutral d-flex align-items-center p-16-x p-8-y">
              <input
                type="checkbox"
                name="cod"
                id="cod"
                class="m-8-right"
                v-model="isCOD"
                :checked="isCOD"
                @change="toogleIsCOD" />
              COD
            </div>
            <div class="neutral-100-bg border-1-solid-neutral p-16-x p-8-y">
              <p class="fw-bold">Pengaturan COD</p>
              <div class="flex-wrap-wrap w-p-100 d-flex gap-16 m-8-top">
                <div class="flex-1">
                  <InputCustom
                    label="Biaya Kurir dalam Persentase"
                    field-id="persentase-biaya-kurir"
                    field-name="persentase-biaya-kurir"
                    type="number"
                    :max="100"
                    :min="0"
                    v-model="codConfig.config.persentaseBiaya"
                    placeholder="0 - 100"
                    @keyup="
                      codConfig.config.persentaseBiaya = inputNumberLimitation(
                        $event,
                        0,
                        100
                      )
                    "
                    required>
                    <template #suffix-icon="{ class: cls }">
                      <percentOutline :class="cls" />
                    </template>
                  </InputCustom>
                  <InputCustom
                    label="Minimal Biaya Kurir"
                    field-id="minimal-biaya-kurir"
                    field-name="minimal-biaya-kurir"
                    v-model="codConfig.config.minimalBiaya"
                    :mask="vMaskaOption"
                    required>
                    <template #prefix-icon="{ class: cls }">
                      <div :class="cls" class="fz-em-08">Rp</div>
                    </template>
                  </InputCustom>
                </div>
                <div class="flex-1">
                  <SelectCustom
                    label="Tipe Biaya"
                    field-id="tipe-biaya"
                    field-name="tipe-biaya"
                    :list="tipeBiayaList"
                    :selected="codConfig.config.tipeBiaya"
                    :ro-value="codConfig.config.roValueTipeBiaya"
                    placeholder="Pilih tipe biaya"
                    @select="handleSelectTipeBiaya($event)" />
                  <InputCustom
                    label="Maksimal Biaya Kurir"
                    field-id="maksimal-biaya-kurir"
                    field-name="maksimal-biaya-kurir"
                    v-model="codConfig.config.maksimalBiaya"
                    required
                    :mask="vMaskaOption">
                    <template #prefix-icon="{ class: cls }">
                      <div :class="cls" class="fz-em-08">Rp</div>
                    </template>
                  </InputCustom>
                </div>
              </div>
            </div>
            <div
              class="payment-option border-1-solid-neutral d-flex align-items-center p-16-x p-8-y">
              <input
                type="checkbox"
                name="bank-transfer"
                class="m-8-right"
                id="bank-transfer"
                v-model="isBankTransfer"
                :checked="isBankTransfer"
                @change="toogleIsBankTransfer" />
              Bank Transfer
            </div>
            <div class="neutral-100-bg border-1-solid-neutral p-16-x p-8-y">
              <TextAreaCustom
                class="w-p-100"
                label="Deskripsi"
                field-id="deskripsi"
                field-name="deskripsi"
                placeholder="Deskripsi bank transfer"
                v-model="bankTransferConfig.config.deskripsi" />
            </div>
          </div>
        </div>
        <div class="card">
          <p class="primary fw-bold m-16-bottom">Gudang</p>
          <SelectCustom
            class="w-p-100"
            label="Pilih Gudang"
            field-id="gudang-produk"
            field-name="gudang-produk"
            :list="listGudang"
            :ro-value="roValueGudang"
            :selected="produkStore.item.idGudang"
            placeholder="Pilih gudang penyimpanan produk"
            :with-message="true"
            :message="produkStore.info.idGudang.message"
            :message-type="produkStore.info.idGudang.type"
            @select="handleSelectGudang($event)" />
          <p class="m-8-y">Atau</p>
          <ButtonCustom
            color="primary"
            type="text"
            class="m-8-top"
            @click="openGudangModal">
            Tambah Gudang Baru
          </ButtonCustom>
        </div>
        <ModalFormGudang
          :visible="showGudangModal"
          modal="add"
          @close="showGudangModal = false"
          @submited="onGudangSubmited" />
        </fieldset>
        <div
          class="button-group w-p-100 d-flex justify-content-center m-16-top">
          <ButtonCustom
            color="danger"
            type="outline"
            class="m-8-right"
            :min-width="150"
            @click="router.back()">
            Batal
          </ButtonCustom>
          <ButtonCustom color="primary" :min-width="150" @click="formPage = 2">
            Selanjutnya
          </ButtonCustom>
        </div>
      </div>

      <div v-if="formPage === 2">
        <fieldset class="form-lock" :disabled="isReadonly">
        <!-- <div class="card">
          <p class="primary fw-bold m-16-bottom">Form Penerima</p>
          <div class="form-configs">
            <div
              class="d-flex align-items-center m-8-bottom"
              :class="'price-' + (index + 1)"
              v-for="(_, index) in produkStore.item.formConfig"
              :key="index">
              <div
                class="wrap neutral-100-bg flex-wrap-wrap card w-p-100 d-flex gap-8">
                <InputCustom
                  custom-class="m-8-bottom w-p-100"
                  label="Label"
                  :field-id="'label' + (index + 1)"
                  :field-name="'label' + (index + 1)"
                  required
                  v-model="produkStore.item.formConfig[index].label"
                  with-message
                  :message="produkStore.info.formConfig[index].label.message"
                  :message-type="produkStore.info.formConfig[index].label.type"
                  placeholder="Masukkan nama label" />
                <InputCustom
                  class="flex-1"
                  label="Placeholder"
                  :field-id="'placeholder' + (index + 1)"
                  :field-name="'placeholder' + (index + 1)"
                  required
                  v-model="produkStore.item.formConfig[index].placeholder"
                  with-message
                  :message="
                    produkStore.info.formConfig[index].placeholder.message
                  "
                  :message-type="
                    produkStore.info.formConfig[index].placeholder.type
                  "
                  placeholder="Masukkan placeholder" />
                <InputCustom
                  v-if="
                    produkStore.item.formConfig[index].tipeField === 'Select'
                  "
                  class="flex-1"
                  label="Field"
                  :field-id="'fieldType' + (index + 1)"
                  :field-name="'fieldType' + (index + 1)"
                  required
                  disabled
                  v-model="produkStore.item.formConfig[index].tipeField"
                  placeholder="Masukkan field" />
                <SelectCustom
                  v-else
                  class="flex-1"
                  label="Tipe Field"
                  :field-id="'fieldType' + (index + 1)"
                  :field-name="'fieldType' + (index + 1)"
                  :list="listFieldType"
                  :selected="produkStore.item.formConfig[index].tipeField"
                  :ro-value="produkStore.item.formConfig[index].tipeField"
                  with-message
                  :message="
                    produkStore.info.formConfig[index].tipeField.message
                  "
                  :message-type="
                    produkStore.info.formConfig[index].tipeField.type
                  "
                  placeholder="Pilih tipe field"
                  @select="handleSelectFieldType($event, index)" />
              </div>
              <deleteOutline
                v-if="produkStore.item.formConfig[index].isMandatory"
                class="m-8-left neutral" />
              <deleteOutline
                v-else
                class="m-8-left danger cursor-pointer"
                @click="removeFormConfig(index)" />
            </div>
          </div>
          <ButtonCustom
            color="neutral"
            type="outline"
            class="w-p-100 m-8-top"
            @click="addFormConfig">
            <plus />
          </ButtonCustom>
        </div> -->

        <div class="m-16-bottom">
          <p class="primary fw-bold m-8-bottom">Konfigurasi Form Checkout</p>

          <div class="card m-8-bottom">
            <SwitchButton
              :disabled="isReadonly"
              :value="produkStore.item.hideFormLabel"
              label="Sembunyikan semua label form"
              @input="produkStore.item.hideFormLabel = $event" />
            <p class="fz-px-12 neutral-900 m-4-top">
              Pelanggan hanya melihat placeholder sebagai petunjuk pengisian.
              Setelan ini bagian dari produk — tersimpan lewat tombol
              <span class="fw-bold">Simpan</span>, bukan
              <span class="fw-bold">Simpan Konfigurasi</span>.
            </p>

            <!-- Placeholder menjadi satu-satunya petunjuk saat label disembunyikan.
                 Peringatan ini informatif — tidak memblokir penyimpanan (TDD §4.4). -->
            <div
              v-if="
                produkStore.item.hideFormLabel &&
                fieldsWithoutPlaceholder.length > 0
              "
              class="warning-100-bg card m-8-top d-flex gap-8">
              <alertOutline class="warning" />
              <div>
                <p class="fz-px-12 m-0">
                  {{ fieldsWithoutPlaceholder.length }} field aktif di bawah
                  belum memiliki placeholder. Ketika label disembunyikan, field
                  tersebut akan tampil tanpa petunjuk apa pun.
                </p>
                <p class="fz-px-12 fw-bold m-4-top m-0">
                  {{ fieldsWithoutPlaceholder.join(', ') }}
                </p>
              </div>
            </div>
          </div>

          <FormConfigTab :id-produk="produkId" />
        </div>

        <div class="card">
          <p class="primary fw-bold m-16-bottom">Ekstra</p>
          <div class="payment-options">
            <div
              class="payment-option border-1-solid-neutral d-flex align-items-center p-16-x p-8-y">
              <input
                type="checkbox"
                name="countdown"
                id="countdown"
                class="m-8-right"
                v-model="isCountdown"
                @change="toogleIsCountdown" />
              Countdown
            </div>
            <div class="neutral-100-bg border-1-solid-neutral p-16-x p-8-y">
              <p class="fw-bold m-8-y">Pengaturan Countdown</p>
              <div class="flex-wrap-wrap w-p-100 d-flex gap-16 m-8-top">
                <div class="flex-1">
                  <InputCustom
                    label="Jam"
                    field-id="jam"
                    field-name="jam"
                    type="number"
                    :max="23"
                    :min="0"
                    v-model="countdownConfig.config.jam"
                    @keyup="
                      countdownConfig.config.jam = inputNumberLimitation(
                        $event,
                        0,
                        23
                      )
                    "
                    required>
                  </InputCustom>
                </div>
                <div class="flex-1">
                  <InputCustom
                    label="Menit"
                    field-id="menit"
                    field-name="menit"
                    type="number"
                    :max="59"
                    :min="0"
                    v-model="countdownConfig.config.menit"
                    @keyup="
                      countdownConfig.config.menit = inputNumberLimitation(
                        $event,
                        0,
                        59
                      )
                    "
                    required>
                  </InputCustom>
                </div>
                <div class="flex-1">
                  <InputCustom
                    label="Detik"
                    field-id="detik"
                    field-name="detik"
                    type="number"
                    :max="59"
                    :min="0"
                    required
                    v-model="countdownConfig.config.detik"
                    @keyup="
                      countdownConfig.config.detik = inputNumberLimitation(
                        $event,
                        0,
                        59
                      )
                    ">
                  </InputCustom>
                </div>
              </div>
            </div>
            <div
              class="payment-option border-1-solid-neutral d-flex align-items-center p-16-x p-8-y">
              <input
                type="checkbox"
                name="flash-sale"
                id="flash-sale"
                class="m-8-right"
                v-model="isFlashSale"
                @change="toogleIsFlashSale" />
              Flash Sale
            </div>
            <div class="neutral-100-bg border-1-solid-neutral p-16-x p-8-y">
              <p class="fw-bold m-8-y">Pengaturan Flash Sale</p>
              <div class="flex-wrap-wrap w-p-100 d-flex gap-16 m-8-top">
                <div class="flex-1">
                  <InputCustom
                    label="Stok"
                    field-id="stok"
                    field-name="stok"
                    required
                    v-model="flashSaleConfig.config.stok"
                    :mask="vMaskaOption">
                  </InputCustom>
                </div>
                <TextAreaCustom
                  class="flex-3"
                  label="Pesan"
                  field-id="pesan"
                  field-name="pesan"
                  v-model="flashSaleConfig.config.pesan"
                  required>
                </TextAreaCustom>
              </div>
            </div>
            <div
              class="payment-option border-1-solid-neutral d-flex align-items-center p-16-x p-8-y">
              <input
                type="checkbox"
                name="pesan-tambahan"
                id="pesan-tambahan"
                class="m-8-right"
                v-model="isPesanTambahan"
                @change="toogleIsPesanTambahan" />
              Pesan Tambahan
            </div>
            <div class="neutral-100-bg border-1-solid-neutral p-16-x p-8-y">
              <p class="fw-bold m-8-y">Pengaturan Pesan Tambahan</p>
              <div class="flex-wrap-wrap w-p-100 d-flex gap-16 m-8-top">
                <TextAreaCustom
                  class="w-p-100"
                  label="Pesan"
                  field-id="pesan-tambahan"
                  field-name="pesan-tambahan"
                  v-model="pesanTambahanConfig.config.pesan"
                  required />
              </div>
            </div>
          </div>
        </div>
        <div class="card">
          <p class="primary fw-bold m-16-bottom">Tombol Beli</p>
          <InputCustom
            custom-class="m-8-bottom w-p-100"
            label="Teks Tombol Beli"
            field-id="label-tombol-beli"
            field-name="label-tombol-beli"
            required
            v-model="produkStore.item.narasiTombol"
            :message-type="produkStore.info.narasiTombol.type"
            :message="produkStore.info.narasiTombol.message"
            placeholder="Beli Sekarang" />
        </div>
        <div class="card">
          <p class="primary fw-bold m-16-bottom">Testimoni</p>
          <div class="price-variations">
            <div
              class="d-flex align-items-center m-8-bottom"
              :class="'price-' + (index + 1)"
              v-for="(_, index) in produkStore.item.testimoni"
              :key="index">
              <div class="flex-wrap-wrap card w-p-100 d-flex gap-8">
                <FileUpload
                  :disabled="isReadonly"
                  class="flex-1"
                  :width="150"
                  :height="150"
                  :field-id="'foto-testimoni-' + (index + 1)"
                  :field-name="'foto-testimoni-' + (index + 1)"
                  :size="5000000"
                  required
                  :file="produkStore.item.testimoni[index].file"
                  :accepted-files="'.jpg, .jpeg, .png'"
                  @on-upload="
                    (e) => (produkStore.item.testimoni[index].file = e)
                  "
                  @on-reset="produkStore.item.testimoni[index].file = null" />
                <div class="flex-3">
                  <InputCustom
                    :field-id="'nama-testimoni-' + (index + 1)"
                    :field-name="'nama-testimoni-' + (index + 1)"
                    required
                    v-model="produkStore.item.testimoni[index].nama"
                    placeholder="Nama" />

                  <TextAreaCustom
                    :field-id="'pesan-testimoni-' + (index + 1)"
                    :field-name="'pesan-testimoni-' + (index + 1)"
                    required
                    v-model="produkStore.item.testimoni[index].pesan"
                    placeholder="Pesan" />
                </div>
              </div>
              <deleteOutline
                v-if="!isReadonly"
                class="m-8-left danger cursor-pointer"
                @click="removeTestimoni(index)" />
            </div>
          </div>
          <ButtonCustom
            v-if="!isReadonly"
            color="neutral"
            type="outline"
            class="w-p-100 m-8-top"
            @click="addTestimoni">
            <plus />
          </ButtonCustom>
        </div>
        <div class="card">
          <p class="primary fw-bold m-16-bottom">Tracking</p>
          <SelectCustom
            custom-class="w-p-100"
            label="Facebook Pixel"
            field-id="facebook-pixel"
            field-name="facebook-pixel"
            required
            is-find-external
            is-allow-add
            is-combobox
            v-model="produkStore.item.facebookPixelId"
            :list="listFacebookPixel"
            :selected="produkStore.item.facebookPixelId"
            :ro-value="produkStore.item.facebookPixelId"
            :message-type="produkStore.info.facebookPixelId.type"
            :message="produkStore.info.facebookPixelId.message"
            placeholder="Masukkan Facebook Pixel ID"
            @select="
              (e: any) => {
                produkStore.item.facebookPixelId = e.value;
              }
            "
            @find-external="onFindFacebookPixel" />
          <SelectCustom
            custom-class="w-p-100"
            label="Google GTM"
            field-id="google-gtm"
            field-name="google-gtm"
            required
            is-find-external
            is-allow-add
            is-combobox
            v-model="produkStore.item.googleGtmId"
            :list="listGoogleGtm"
            :selected="produkStore.item.googleGtmId"
            :ro-value="produkStore.item.googleGtmId"
            :message-type="produkStore.info.googleGtmId.type"
            :message="produkStore.info.googleGtmId.message"
            placeholder="Masukkan Google GTM ID"
            @select="
              (e) => {
                produkStore.item.googleGtmId = e.value;
              }
            "
            @find-external="onFindGoogleGtm" />
          <TextAreaCustom
            class="w-p-100"
            label="Embed Script Check Out"
            field-id="embed-script-checkout"
            field-name="embed-script-checkout"
            v-model="produkStore.item.embededCheckoutScript"
            placeholder="Masukkan script" />
          <TextAreaCustom
            class="w-p-100"
            label="Embed Script Purchase"
            field-id="embed-script-purchase"
            field-name="embed-script-purchase"
            v-model="produkStore.item.embededPurchaseScript"
            placeholder="Masukkan script" />
        </div>
        </fieldset>
        <div
          class="button-group w-p-100 d-flex justify-content-center m-16-top">
          <ButtonCustom
            color="danger"
            type="outline"
            class="m-8-right"
            :min-width="150"
            @click="formPage = 1">
            Kembali
          </ButtonCustom>
          <ButtonCustom
            v-if="!isReadonly"
            color="primary"
            :min-width="150"
            @click="submitData">
            Simpan
          </ButtonCustom>
        </div>
      </div>
    </div>
    <div class="right-pane">
      <p class="primary fw-bold text-align-center m-16-bottom">
        Pratinjau Produk
      </p>
      <div class="card">
        <div class="content">
          <img
            :src="logoFull"
            alt="logo"
            class="m-auto-x h-30 w-auto d-block m-16-bottom" />

          <CarouselCustom
            v-if="
              produkStore.item.fileGambarProduk &&
              Object.keys(produkStore.item.fileGambarProduk[0]).length > 0
            "
            :images="
              produkStore.item.fileGambarProduk.map((item: any) =>
                item.url ? item.url : ''
              )
            "
            class="product-img" />
          <section class="product-detail">
            <h2
              class="ff-poppins product-price"
              v-if="
                !produkStore.item.hidePrice &&
                produkStore.item.atributProduk &&
                produkStore.item.atributProduk.length > 0
              ">
              {{ setMoneyDelimiter(produkStore.item.atributProduk[0].harga) }}
            </h2>
            <h3 class="ff-open-sans product-name">
              {{ produkStore.item.namaProduk }}
            </h3>
            <div class="border-1-top-solid-primary product-feature">
              <p class="title ff-open-sans">Yang Anda Dapatkan</p>
              <div class="features">
                <div
                  v-for="(feature, index) in produkStore.item.poinFitur"
                  :key="'feature-' + index"
                  :id="'feature-' + index"
                  class="feature ff-open-sans">
                  <check /> {{ feature }}
                </div>
              </div>
            </div>
          </section>
          <section class="product-option">
            <p class="title ff-open-sans">Pilihan Produk</p>
            <div class="product-option-list">
              <!-- Satu elemen per varian — lihat catatan pada halaman checkout. -->
              <div
                class="product-option-item"
                v-for="option in produkStore.item.atributProduk"
                :key="option.id">
                <input
                  type="radio"
                  name="product-option"
                  :id="'option-' + option.id"
                  :value="option.id" />
                <label class="fw-bold" :for="'option-' + option.id">
                  <span class="text">{{ option.deskripsi }}</span>
                  <span class="price">{{
                    setMoneyDelimiter(option.harga)
                  }}</span></label
                >
              </div>
            </div>
          </section>
          <section class="recipient">
            <p class="title ff-open-sans">Data Penerima</p>
            <div class="receipent-form">
              <div
                class="receipent-form-item"
                v-for="field in previewFields"
                :key="field._localId">
                <TextAreaCustom
                  v-if="field.fieldType === 'TEXTAREA'"
                  readonly
                  :label="previewLabel(field)"
                  :placeholder="previewPlaceholder(field)" />
                <SelectCustom
                  v-else-if="field.fieldType === 'SELECT'"
                  readonly
                  :label="previewLabel(field)"
                  :placeholder="previewPlaceholder(field)"
                  :list="previewOptions(field.options)" />
                <SelectCustom
                  v-else-if="isLocationPreview(field.fieldType)"
                  readonly
                  :label="previewLabel(field)"
                  :placeholder="
                    previewPlaceholder(field) || 'Pilih ' + field.label
                  "
                  :list="[]" />
                <InputCustom
                  v-else
                  readonly
                  :label="previewLabel(field)"
                  :placeholder="previewPlaceholder(field)" />
              </div>
            </div>
            <div class="payment-method">
              <p class="title ff-open-sans">Metode Pembayaran</p>
              <div class="payment-method-list" v-if="isCOD || isBankTransfer">
                <div class="payment-method-item" v-if="isCOD">
                  <label class="fw-bold" for="payment-method-1">
                    <img :src="codIcon" /> (Bayar di Tempat)</label
                  >
                  <input
                    type="radio"
                    name="payment-method"
                    id="payment-method-1" />
                </div>
                <div class="payment-method-item" v-if="isBankTransfer">
                  <label class="fw-bold" for="payment-method-2">
                    <img :src="bankTransferIcon" /> Bank Transfer</label
                  >
                  <input
                    type="radio"
                    name="payment-method"
                    id="payment-method-2" />
                </div>
              </div>
            </div>
          </section>
          <section class="product-sale">
            <div class="countdown" v-if="isCountdown">
              <div class="hours">
                <p class="counter">{{ countdownConfig.config.jam }}</p>
                <p class="label">Jam</p>
              </div>
              <div class="minute">
                <p class="counter">{{ countdownConfig.config.menit }}</p>
                <p class="label">Menit</p>
              </div>
              <div class="second">
                <p class="counter">{{ countdownConfig.config.detik }}</p>
                <p class="label">Detik</p>
              </div>
            </div>
            <div class="flash-sale" v-if="isFlashSale">
              <p class="quantity">{{ flashSaleConfig.config.stok }}</p>
              <p class="label">{{ flashSaleConfig.config.pesan }}</p>
            </div>
            <div class="guarantee" v-if="isPesanTambahan">
              <p class="title">{{ pesanTambahanConfig.config.pesan }}</p>
            </div>
          </section>
          <section class="action">
            <button class="action-btn btn-primary w-p-100 m-8-bottom">
              {{ produkStore.item.narasiTombol || 'Beli Sekarang' }}
            </button>
            <p class="syarat-ketentuan">
              Dengan melanjutkan pembayaran, kamu menyetujui
              <a href="#">S&K</a>
            </p>
            <p class="faq">
              Punya pertanyaan? Lihat FAQ
              <a href="#">disini</a>
            </p>
          </section>
          <section class="product-review">
            <p class="title ff-open-sans">Ulasan Produk</p>
            <div class="reviews">
              <div
                class="review"
                v-for="(testimoni, index) in produkStore.item.testimoni"
                :key="index">
                <img
                  v-if="testimoni.file"
                  :src="testimoni.file.url"
                  alt="reviewer"
                  class="reviewer-picture" />
                <div class="review-content">
                  <div class="reviewer-info">
                    <p class="name ff-open-sans">
                      {{ testimoni.nama }}
                      <!-- <span v-for="n in testimoni.rating" :key="n">⭐</span> -->
                    </p>
                    <div class="rating"></div>
                  </div>
                  <p class="review-text ff-open-sans">{{ testimoni.pesan }}</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<!-- <style lang="scss" scoped>
.form-produk {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;

  .left-pane {
    flex: 1 0 500px;

    .card + .card {
      margin-top: 10px;
    }
  }

  .right-pane {
    position: sticky;
    top: 0;
    flex: 1 1 350px;

    .card {
      padding-inline: 20px;

      .content {
        max-width: 300px;
        margin-inline: auto;
      }
    }
  }
}
</style> -->
