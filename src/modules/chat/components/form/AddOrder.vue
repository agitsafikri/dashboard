<script setup lang="ts">
import { useRoute } from 'vue-router';

import TextAreaCustom from '~/components/common/TextAreaCustom.vue';
import InputCustom from '~/components/common/InputCustom.vue';
import SelectCustom from '~/components/common/SelectCustom.vue';
import ButtonCustom from '~/components/common/ButtonCustom.vue';
import Modal from '~/components/common/Modal.vue';

const props = defineProps<{
  formData: any;

  productOptions: any[];
  attributeOptions: any[];
  paymentOptions: any[];

  provinceOptions: any[];
  cityOptions: any[];
  districtOptions: any[];
  statusOrderList: any[];

  selectedProductName: string;
  selectedAttributeName: string;
  selectedAttributeData: any;
  selectedRegionNames: { provinsi: string; kota: string; kecamatan: string };

  isLoadingAttributes: boolean;
  /** opsi produk dipasok server halaman demi halaman */
  isLoadingProducts?: boolean;
  hasMoreProducts?: boolean;
  isSubmitting: boolean;
  showConfirmModal: boolean;
  grandTotal: number;
}>();

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'simpan'): void;
  (e: 'confirm'): void;
  (e: 'cancel-modal'): void;

  (e: 'select-product', item: any): void;
  (e: 'search-product', keyword: string): void;
  (e: 'load-more-product'): void;
  (e: 'select-attribute', item: any): void;
  (e: 'select-payment', item: any): void;

  (e: 'select-provinsi', item: any): void;
  (e: 'select-kota', item: any): void;
  (e: 'select-kecamatan', item: any): void;
  (e: 'select-status', item: any): void;
}>();

const route = useRoute();
onMounted(() => {
  if (route.query.name) {
    props.formData.nama = String(route.query.name);
  }

  if (route.query.phone) {
    props.formData.nomorHandphone = String(route.query.phone);
  }
});
</script>

<template>
  <div class="d-flex border-1-solid-neutral">
    <div
      class="w-p-65 p-20 border-right-1-solid-neutral d-flex flex-direction-column gap-20">
      <div class="p-20-bottom border-bottom-1-solid-neutral">
        <p class="fz-px-20 fw-bold primary">Tambah Pesanan</p>
      </div>
      <div class="d-grid grid-template-columns-2 gap-20">
        <!-- grid kiri -->
        <div class="d-flex flex-direction-column">
          <InputCustom
            label="Nama"
            v-model="formData.nama"
            required
            placeholder="Masukkan nama" />
          <InputCustom
            label="Nomor Handphone"
            v-model="formData.nomorHandphone"
            required
            disabled
            placeholder="Masukkan nomor handaphone" />
          <TextAreaCustom label="Alamat" v-model="formData.alamat" />

          <SelectCustom
            label="Provinsi"
            class="w-auto"
            :ro-value="selectedRegionNames.provinsi"
            @select="(e) => emit('select-provinsi', e)"
            :list="provinceOptions"
            is-combobox
            placeholder="Pilih Provinsi" />

          <SelectCustom
            label="Kota"
            class="w-auto"
            :ro-value="selectedRegionNames.kota"
            @select="(e) => emit('select-kota', e)"
            :list="cityOptions"
            is-combobox
            placeholder="Pilih Kota"
            :disabled="!formData.provinsiId" />

          <SelectCustom
            label="Kecamatan"
            class="w-auto"
            :ro-value="selectedRegionNames.kecamatan"
            @select="(e) => emit('select-kecamatan', e)"
            :list="districtOptions"
            is-combobox
            placeholder="Pilih Kecamatan"
            :disabled="!formData.kotaId" />
        </div>
        <!-- grid kanan -->
        <div class="d-flex flex-direction-column">
          <!-- is-combobox membuat kotaknya bisa diketik, is-find-external
               membuat ketikan itu dicari ke server alih-alih menyaring
               daftar yang sudah termuat. -->
          <SelectCustom
            label="Produk"
            class="w-auto"
            :ro-value="selectedProductName"
            :list="productOptions"
            is-combobox
            is-find-external
            :options-loading="isLoadingProducts"
            :has-more="hasMoreProducts"
            placeholder="Cari atau pilih produk"
            @find-external="(e: string) => emit('search-product', e)"
            @load-more="emit('load-more-product')"
            @select="(e) => emit('select-product', e)" />

          <SelectCustom
            label="Variasi Produk"
            class="w-auto"
            :ro-value="selectedAttributeName"
            @select="(e) => emit('select-attribute', e)"
            :list="attributeOptions"
            :is-combobox="false"
            :placeholder="
              isLoadingAttributes ? 'Memuat variasi...' : 'Pilih Variasi Produk'
            "
            :disabled="!formData.productId || isLoadingAttributes" />

          <TextAreaCustom label="Notes" v-model="formData.notes" />

          <SelectCustom
            label="Metode Pembayaran"
            class="w-auto"
            :ro-value="formData.metodePembayaran"
            @select="(e) => emit('select-payment', e)"
            :list="paymentOptions"
            :is-combobox="false"
            :placeholder="'Pilih Metode Pembayaran'"
            :disabled="!formData.productId" />

          <InputCustom
            type="number"
            label="Diskon Rp"
            v-model="formData.diskon"
            required
            placeholder="0" />

          <SelectCustom
            label="Status Pesanan"
            class="w-auto"
            :ro-value="formData.status"
            @select="(e) => emit('select-status', e)"
            :list="statusOrderList"
            :is-combobox="false"
            placeholder="Status Pesanan" />
        </div>
      </div>
      <div class="d-flex align-items-center justify-content-flex-end gap-10">
        <ButtonCustom color="danger" type="outline" @click="emit('back')"
          >Batal</ButtonCustom
        >
        <ButtonCustom
          type="outline"
          @click="emit('simpan')"
          :loading="isSubmitting"
          >Simpan</ButtonCustom
        >
      </div>
    </div>
    <div class="w-p-35">
      <p class="p-20-y text-align-center primary fw-bold">Ringkasan Pesanan</p>
      <div
        class="border-2-solid-primary border-radius-10 w-p-90 h-500 m-auto d-flex flex-direction-column justify-content-space-between p-20">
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
            Harga :
            <span class="fw-normal">{{
              selectedAttributeData?.harga
                ? `Rp ${selectedAttributeData.harga.toLocaleString('id-ID')}`
                : 'Rp 0'
            }}</span>
          </p>
          <p class="fw-bold">
            Ongkos kirim :
            <span class="fw-normal"
              >Rp {{ formData.ongkir.toLocaleString('id-ID') }}</span
            >
          </p>
          <p class="fw-bold">
            Potongan diskon :
            <span class="fw-normal danger"
              >- Rp {{ Number(formData.diskon).toLocaleString('id-ID') }}</span
            >
          </p>
        </div>
        <div
          class="d-flex align-items-center justify-content-space-between fz-px-20 fw-bold border-top-2-solid-primary p-10-top">
          <p>Total</p>
          <p>Rp {{ grandTotal.toLocaleString('id-ID') }}</p>
        </div>
      </div>
    </div>
  </div>
  <Modal :visible="showConfirmModal" size="small" position="center">
    <template #header="{ class: cls }">
      <div class="d-flex align-items-center" :class="cls">
        <span class="fw-bold">Konfirmasi Pesanan</span>
      </div>
    </template>
    <template #content="{ class: cls }">
      <p :class="cls" class="text-align-center p-20-y fz-px-16">
        Apakah data pesanan sudah benar?
      </p>
    </template>
    <template #action="{ class: cls }">
      <div class="d-flex justify-content-center gap-10" :class="cls">
        <ButtonCustom
          type="outline"
          color="danger"
          @click="emit('cancel-modal')">
          Batal
        </ButtonCustom>
        <ButtonCustom
          color="primary"
          :loading="isSubmitting"
          @click="emit('confirm')">
          Simpan
        </ButtonCustom>
      </div>
    </template>
  </Modal>
</template>
