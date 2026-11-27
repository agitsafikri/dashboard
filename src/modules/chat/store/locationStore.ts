import { defineStore } from 'pinia';
import { getData, errorHelper } from '~/apiConfig/method';

// Store ini sempat memakai id yang sama dengan store lokasi gudang
// (src/modules/pengaturan/workspace-management/gudang/stores/locationStore.ts).
// Pinia mengunci instance per id, jadi definisi mana pun yang dipakai lebih
// dulu dalam satu sesi akan dikembalikan ke semua pemanggil berikutnya —
// termasuk yang mengharapkan API berbeda. Nama composable juga dibedakan
// supaya file chat tidak bisa diam-diam mendapat store gudang lewat
// auto-import ketika impor eksplisitnya terlupa.
export const useChatLocationStore = defineStore('chatLocationStore', {
  state: () => ({
    provinces: [] as any[],
    cities: [] as any[],
    districts: [] as any[],
  }),

  actions: {
    async fetchProvinces() {
      try {
        const response = await getData('api_url', '/location/province');
        if (response.data.success) {
          this.provinces = response.data.data;
        }
        return response.data;
      } catch (err: any) {
        return errorHelper(err);
      }
    },

    async fetchCities(provinceId: number | string) {
      try {
        const params = { provinceId };
        const response = await getData('api_url', '/location/city', params);
        if (response.data.success) {
          this.cities = response.data.data;
        }
        return response.data;
      } catch (err: any) {
        return errorHelper(err);
      }
    },

    async fetchDistricts(cityId: number | string) {
      try {
        const params = { cityId };
        const response = await getData('api_url', '/location/district', params);
        if (response.data.success) {
          this.districts = response.data.data;
        }
        return response.data;
      } catch (err: any) {
        return errorHelper(err);
      }
    },
  },
});
