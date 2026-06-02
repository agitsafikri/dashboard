import { defineStore } from 'pinia';
import { getData, errorHelper } from '~/apiConfig/method';

export const useLocationStore = defineStore('locationStore', {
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
