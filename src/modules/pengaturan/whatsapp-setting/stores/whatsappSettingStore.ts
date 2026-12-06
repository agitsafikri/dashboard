import {
  useFollowupMock,
  mockGlobalDelay,
  mockSetGlobalDelay,
  mockSetting,
  mockSetWorkspaceDelay,
} from '../followupMock';
import { errorMessageOf } from '../followup';

const alertStore = useAlertStore();

const fail = (err: any) => {
  const message = errorMessageOf(err);
  alertStore.setAlert(message, 'danger');
  return { success: false, message };
};

export const useWhatsappSettingStore = defineStore('whatsappSettingStore', {
  state: () => ({
    globalDelay: 5,
    setting: null as any,
  }),
  actions: {
    async onGetGlobalDelay() {
      try {
        const data = useFollowupMock()
          ? mockGlobalDelay()
          : (await getData('api_url', 'master/followup-delay')).data?.data;
        this.globalDelay = data?.delaySeconds ?? 5;
        return { success: true };
      } catch (err: any) {
        return fail(err);
      }
    },
    async onSetGlobalDelay(delaySeconds: number) {
      try {
        const data = useFollowupMock()
          ? mockSetGlobalDelay(delaySeconds)
          : (
              await putData('api_url', 'master/followup-delay', {
                delaySeconds,
              })
            ).data?.data;
        this.globalDelay = data?.delaySeconds ?? delaySeconds;
        alertStore.setAlert('Delay follow-up default berhasil disimpan');
        return { success: true };
      } catch (err: any) {
        return fail(err);
      }
    },
    async onGetSetting(idWorkspace: string) {
      try {
        this.setting = useFollowupMock()
          ? mockSetting()
          : (
              await getData(
                'api_url',
                `workspace/${idWorkspace}/whatsapp-setting`
              )
            ).data?.data;
        return { success: true };
      } catch (err: any) {
        return fail(err);
      }
    },
    async onSaveFollowup(idWorkspace: string, delaySeconds: number | null) {
      try {
        const followup = useFollowupMock()
          ? mockSetWorkspaceDelay(delaySeconds)
          : (
              await putData(
                'api_url',
                `workspace/${idWorkspace}/whatsapp-setting/followup`,
                { delaySeconds }
              )
            ).data?.data;
        if (followup && this.setting) this.setting.followup = followup;
        alertStore.setAlert('Pengaturan follow-up berhasil disimpan');
        return { success: true };
      } catch (err: any) {
        return fail(err);
      }
    },
  },
});
