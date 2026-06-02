import { defineStore } from 'pinia';
import { postData, errorHelper } from '~/apiConfig/method';

export const useOrderStore = defineStore('orderStore', {
  state: () => ({
    loading: false,
  }),

  actions: {
    async fetchOrderDetail(orderId: string) {
      this.loading = true;
      try {
        const response = await getData('api_url', `/order/${orderId}`);
        return response.data;
      } catch (err: any) {
        return errorHelper(err);
      } finally {
        this.loading = false;
      }
    },
    async fetchOrderLogs(orderId: string) {
      this.loading = true;
      try {
        const response = await getData('api_url', `/order/${orderId}/logs`);
        return response.data;
      } catch (err: any) {
        return errorHelper(err);
      } finally {
        this.loading = false;
      }
    },
    async createOrder(payload: any) {
      this.loading = true;
      try {
        const response = await postData(
          'api_url',
          '/conversation/add-order',
          payload
        );

        return response.data;
      } catch (err: any) {
        return errorHelper(err);
      } finally {
        this.loading = false;
      }
    },
    async updateOrder(payload: any) {
      this.loading = true;
      try {
        const response = await postData('api_url', '/order/update', payload);
        return response.data;
      } catch (err: any) {
        return errorHelper(err);
      } finally {
        this.loading = false;
      }
    },
  },
});
