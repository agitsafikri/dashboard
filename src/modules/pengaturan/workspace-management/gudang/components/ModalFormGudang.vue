<script setup lang="ts">
import squareEditOutline from 'icons/SquareEditOutline.vue';
import plus from 'icons/Plus.vue';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  modal: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['close', 'submited']);
const gudangStore = useGudangStore();
const locationStore = useLocationStore();
const loading = ref<string | null>(null);
const alertStore = useAlertStore();
const authStore = useAuthStore();
const roValueProvince = ref('');
const roValueCity = ref('');
const roValueDistrict = ref('');
const route = useRoute();
const idWorkspace = route.params.id as string;

const closeModal = () => {
  emit('close');
  // Reset form or state if needed
  gudangStore.resetInfo();
};

const getProvince = async () => {
  await locationStore.onIndexProvince();
};

const getCity = async (id: number) => {
  await locationStore.onIndexCity(id);
};

const getDistrict = async (id: number) => {
  await locationStore.onIndexDistrict(id);
};

const handleSelectProvince = async (selected: any) => {
  if (!selected) return;

  if (gudangStore.item.idProvinsi !== selected.value) {
    gudangStore.item.idKota = null;
    roValueCity.value = '';
    gudangStore.item.idKecamatan = null;
    roValueDistrict.value = '';
  }

  gudangStore.item.idProvinsi = selected.value;
  roValueProvince.value = selected.name;

  await getCity(selected.value);
};

const handleSelectCity = async (selected: any) => {
  if (!selected) return;

  if (gudangStore.item.idKota !== selected.value) {
    gudangStore.item.idKecamatan = null;
    roValueDistrict.value = '';
  }

  gudangStore.item.idKota = selected.value;
  roValueCity.value = selected.name;

  await getDistrict(selected.value);
};

const handleSelectDistrict = (selected: any) => {
  gudangStore.item.idKecamatan = selected.value;
  roValueDistrict.value = selected.name;
};

const getDetailGudang = async () => {
  await gudangStore.onDetail(gudangStore.item.id!);

  if (gudangStore.item.provinsi) {
    gudangStore.item.idProvinsi = gudangStore.item.provinsi.id;
  }
  if (gudangStore.item.kota) {
    gudangStore.item.idKota = gudangStore.item.kota.id;
  }
  if (gudangStore.item.kecamatan) {
    gudangStore.item.idKecamatan = gudangStore.item.kecamatan.id;
  }
  // If getting detail data and initializing form for edit

  getProvince().then(() => {
    const prov = locationStore.provinces.find(
      (p: any) => p.value === gudangStore.item.idProvinsi
    );
    if (prov) roValueProvince.value = prov.name;
  });

  if (gudangStore.item.idKota)
    getCity(gudangStore.item.idProvinsi!).then(() => {
      const city = locationStore.cities.find(
        (c: any) => c.value === gudangStore.item.idKota
      );
      if (city) roValueCity.value = city.name;
    });

  if (gudangStore.item.idKecamatan)
    getDistrict(gudangStore.item.idKota!).then(() => {
      const dist = locationStore.districts.find(
        (d: any) => d.value === gudangStore.item.idKecamatan
      );
      if (dist) roValueDistrict.value = dist.name;
    });
};

const validateData = () => {
  let error = 0;
  let validation: any = {
    namaGudang: {
      label: 'Nama Gudang',
      required: true,
      minLength: 3,
    },
    alamat: {
      label: 'Alamat Gudang',
      required: true,
      minLength: 3,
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
  };

  error += validateForm(validation, gudangStore.item, gudangStore.info);

  return error;
};

const submitData = async () => {
  loading.value = 'submit-data';
  const errors = validateData();
  if (errors > 0) {
    loading.value = null;
    alertStore.setAlert(
      'Terdapat data yang belum valid. Silakan periksa kembali',
      'danger'
    );
    return;
  }

  const payload = {
    ...gudangStore.item,
    idWorkspace: idWorkspace ?? authStore.user.activeWorkspace.id,
  };

  const response = await gudangStore.onStore(payload);
  if (response.success) {
    closeModal();
    emit('submited');
  }
  loading.value = null;
};

onMounted(() => {
  if (props.modal === 'edit') {
    getDetailGudang();
  } else {
    getProvince();
  }
});
</script>

<template>
  <Modal class="form-modal" size="medium" :visible="visible">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <plus class="m-8-right primary" v-if="modal === 'add'" />
        <squareEditOutline class="m-8-right primary" v-else />
        <span class="fw-bold"
          >{{ modal === 'add' ? 'Tambah' : 'Ubah' }} Gudang</span
        >
      </div>
    </template>
    <template #content="{ class: cls }">
      <div :class="cls">
        <div class="d-flex gap-16">
          <div class="flex-1">
            <InputCustom
              label="Nama Gudang"
              field-id="nama-gudang"
              field-name="nama-gudang"
              required
              v-model="gudangStore.item.namaGudang"
              :message-type="gudangStore.info.namaGudang.type"
              :message="gudangStore.info.namaGudang.message"
              placeholder="Nama Gudang" />
          </div>
          <div class="flex-1">
            <SelectCustom
              label="Provinsi"
              :list="locationStore.provinces"
              is-combobox
              field-id="provinsi"
              field-name="provinsi"
              placeholder="Pilih Provinsi"
              :ro-value="roValueProvince"
              :selected="gudangStore.item.idProvinsi"
              @select="handleSelectProvince($event)"
              required
              :message-type="gudangStore.info.idProvinsi.type"
              :message="gudangStore.info.idProvinsi.message" />
          </div>
        </div>

        <div class="d-flex gap-16 m-8-top">
          <div class="flex-1">
            <TextAreaCustom
              custom-class="h-min-100"
              label="Alamat Gudang"
              field-id="alamat-gudang"
              field-name="alamat-gudang"
              required
              v-model="gudangStore.item.alamat"
              :message-type="gudangStore.info.alamat.type"
              :message="gudangStore.info.alamat.message"
              placeholder="Alamat Gudang" />
          </div>
          <div class="flex-1">
            <SelectCustom
              label="Kota/Kabupaten"
              :list="locationStore.cities"
              is-combobox
              field-id="kota"
              field-name="kota"
              placeholder="Pilih Kota/Kabupaten"
              :ro-value="roValueCity"
              :selected="gudangStore.item.idKota"
              :disabled="!gudangStore.item.idProvinsi"
              @select="handleSelectCity($event)"
              required
              :message-type="gudangStore.info.idKota.type"
              :message="gudangStore.info.idKota.message" />

            <SelectCustom
              label="Kecamatan"
              :list="locationStore.districts"
              is-combobox
              field-id="kecamatan"
              field-name="kecamatan"
              placeholder="Pilih Kecamatan"
              :ro-value="roValueDistrict"
              :selected="gudangStore.item.idKecamatan"
              :disabled="!gudangStore.item.idKota"
              @select="handleSelectDistrict($event)"
              required
              :message-type="gudangStore.info.idKecamatan.type"
              :message="gudangStore.info.idKecamatan.message" />
          </div>
        </div>
      </div>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-right gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="closeModal()"
          :loading="loading === 'submit-data'">
          <span>Batal</span>
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          @click="submitData"
          :loading="loading === 'submit-data'">
          <span>Simpan</span>
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>
