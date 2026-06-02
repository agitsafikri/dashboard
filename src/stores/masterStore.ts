const alertStore = useAlertStore();
const prefix = 'master';
export const useMasterStore = defineStore('masterStore', {
  state: () => ({
    key: '',
  }),
  actions: {
    async onGetAI() {
      try {
        const response: any = await getData('api_url', `${prefix}/ai-key`);
        alertStore.setAlert(response.data.message, 'success');
        this.key = response.data.data;
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message, 'danger');
        return errorHelper(err);
      }
    },
    async onStoreAI(data: any) {
      try {
        const response: any = await postData(
          'api_url',
          `${prefix}/ai-key`,
          data
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message, 'danger');
        return errorHelper(err);
      }
    },
    async onGetFacebookPixelId(facebookPixelId: string) {
      try {
        const response: any = await getData(
          'api_url',
          `${prefix}/facebook-pixel`,
          { facebookPixelId }
        );
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message, 'danger');
        return errorHelper(err);
      }
    },
    async onGetGoogleTagManagerId(googleGtmId: string) {
      try {
        const response: any = await getData('api_url', `${prefix}/google-gtm`, {
          googleGtmId,
        });
        alertStore.setAlert(response.data.message, 'success');
        return response.data;
      } catch (err: any) {
        alertStore.setAlert(err.response?.data?.message, 'danger');
        return errorHelper(err);
      }
    },
  },
});
