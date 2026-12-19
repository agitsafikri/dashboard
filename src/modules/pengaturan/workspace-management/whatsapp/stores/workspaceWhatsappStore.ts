import { defineStore } from 'pinia';
import { getData, putData } from '~/apiConfig/method';
import { useAlertStore } from '~/stores/alertStore';
import { formatPhoneNumber } from '~/functions/formater';
import {
  everproErrorCode,
  everproErrorMessage,
} from '~/modules/pengaturan/whatsapp-everpro/errors';
import { activeChannelMessage } from '~/modules/pengaturan/workspace-management/whatsapp/utils/deviceOptions';
import type {
  AvailableDevice,
  SelectOption,
  TemplateVariable,
  WorkspaceTemplate,
  WorkspaceWhatsappSetting,
} from '~/modules/pengaturan/workspace-management/whatsapp/types';

interface ActionResult<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
  /** data.switchBlockers dari SWITCH_BLOCKED */
  switchBlockers?: string[];
}

const base = (id: string | number) => `workspace/${id}/whatsapp-setting`;

export const useWorkspaceWhatsappStore = defineStore('workspaceWhatsappStore', {
  state: () => ({
    setting: null as WorkspaceWhatsappSetting | null,
    templates: [] as WorkspaceTemplate[],
    variables: [] as TemplateVariable[],
    devices: [] as AvailableDevice[],
    gowaNumbers: [] as SelectOption[],
  }),

  actions: {
    async _run<T = any>(
      fn: () => Promise<any>,
      opts: { successAlert?: string; silent?: boolean } = {}
    ): Promise<ActionResult<T>> {
      const alertStore = useAlertStore();
      try {
        const response = await fn();
        if (opts.successAlert)
          alertStore.setAlert(opts.successAlert, 'success');
        return { success: true, data: response.data?.data };
      } catch (err: any) {
        const message = everproErrorMessage(err);
        if (!opts.silent) alertStore.setAlert(message, 'danger');
        return {
          success: false,
          message,
          code: everproErrorCode(err),
          switchBlockers: err?.response?.data?.data?.switchBlockers,
        };
      }
    },

    async fetchSetting(workspaceId: string | number) {
      const res = await this._run<WorkspaceWhatsappSetting>(() =>
        getData('api_url', base(workspaceId))
      );
      if (res.success && res.data) {
        this.setting = {
          ...res.data,
          templateBindings: res.data.templateBindings ?? [],
          switchBlockers: res.data.switchBlockers ?? [],
        };
      }
      return res;
    },

    async fetchGowaNumbers() {
      const res = await this._run<any[]>(() =>
        getData('api_url', 'whatsapp/available')
      );
      if (res.success) {
        this.gowaNumbers = (res.data ?? []).map((n: any) => ({
          value: n.id,
          name: formatPhoneNumber(String(n.phoneNumber)),
        }));
      }
      return res;
    },

    /** workspaceId opsional (BE R6a): tanpa itu = device bebas untuk workspace baru. */
    async fetchDevices(workspaceId?: string | number) {
      const res = await this._run<AvailableDevice[]>(() =>
        getData(
          'api_url',
          'whatsapp-everpro/available-devices',
          workspaceId === undefined ? undefined : { workspaceId }
        )
      );
      if (res.success) this.devices = res.data ?? [];
      return res;
    },

    /**
     * PUT channel. Backend memperlakukan `everproDeviceId: null` sebagai
     * "lepas device" dan `wabaId: null` sebagai "tidak diubah", jadi nilai
     * yang tidak diubah selalu dikirim ulang dari setting saat ini.
     */
    async assignChannel(
      workspaceId: string | number,
      patch: { wabaId?: string | null; everproDeviceId?: string | null }
    ) {
      const cur = this.setting;
      const payload = {
        wabaId: 'wabaId' in patch ? patch.wabaId : (cur?.wabaId ?? null),
        everproDeviceId:
          'everproDeviceId' in patch
            ? patch.everproDeviceId
            : (cur?.everpro?.deviceId ?? null),
      };
      const res = await this._run(
        () => putData('api_url', `${base(workspaceId)}/channel`, payload),
        { successAlert: 'Nomor WhatsApp berhasil disimpan', silent: true }
      );
      if (!res.success) {
        // ACTIVE_CHANNEL_CANNOT_BE_REMOVED: pesan tergantung ganti vs lepas
        const message =
          res.code === 'ACTIVE_CHANNEL_CANNOT_BE_REMOVED' &&
          'everproDeviceId' in patch
            ? activeChannelMessage(patch.everproDeviceId ?? null)
            : res.message;
        useAlertStore().setAlert(message || 'Gagal', 'danger');
        res.message = message;
      }
      if (res.success) {
        await this.fetchSetting(workspaceId);
        // menu Template Official aktif/nonaktif tanpa reload (K-OT1)
        useAuthStore().setWorkspaceEverproAttached(
          workspaceId,
          !!this.setting?.everpro?.deviceId
        );
      }
      return res;
    },

    async confirmAutoreply(workspaceId: string | number, confirmed: boolean) {
      const res = await this._run(() =>
        putData('api_url', `${base(workspaceId)}/everpro-autoreply-confirm`, {
          confirmed,
        })
      );
      if (res.success) await this.fetchSetting(workspaceId);
      return res;
    },

    /** SWITCH_BLOCKED tidak memunculkan toast: daftar blocker tampil di modal. */
    async switchProvider(workspaceId: string | number, provider: string) {
      const res = await this._run(
        () => putData('api_url', `${base(workspaceId)}/provider`, { provider }),
        { silent: true }
      );
      if (res.success) {
        await this.fetchSetting(workspaceId);
      } else if (res.code === 'SWITCH_BLOCKED') {
        if (this.setting) {
          this.setting.switchBlockers = res.switchBlockers ?? [];
          this.setting.canSwitchToEverpro = false;
        }
      } else {
        useAlertStore().setAlert(res.message || 'Gagal', 'danger');
      }
      return res;
    },

    /**
     * Daftar template untuk dropdown binding & modal kirim. Memakai
     * official-templates (punya setupStatus/canConfigure/requiresOrder, spec
     * §5.1) dan memetakan ke bentuk WorkspaceTemplate.
     */
    async fetchTemplates(workspaceId: string | number) {
      const res = await this._run<any>(
        () =>
          getData('api_url', `${base(workspaceId)}/official-templates`, {
            limit: 200,
          }),
        { silent: true }
      );
      if (res.success) {
        const d = res.data;
        const list: any[] = Array.isArray(d) ? d : (d?.content ?? []);
        this.templates = list.map((t) => ({
          ...t,
          buttonParams: t.buttonParams ?? (t.buttons ?? []).map((b: any) => ({
            index: b.index,
            paramCount: b.count ?? b.paramCount ?? 0,
          })),
        }));
      } else {
        this.templates = [];
      }
      return res;
    },

    async fetchVariables(workspaceId: string | number) {
      const res = await this._run<TemplateVariable[]>(() =>
        getData('api_url', `${base(workspaceId)}/template-variables`)
      );
      if (res.success) this.variables = res.data ?? [];
      return res;
    },

    /** Backend meng-upsert per purpose; cukup kirim binding yang diubah. */
    async saveBindings(workspaceId: string | number, bindings: any[]) {
      const res = await this._run<{ bindings: any[]; warnings: string[] }>(
        () =>
          putData('api_url', `${base(workspaceId)}/template-bindings`, bindings),
        { silent: true }
      );
      if (res.success) await this.fetchSetting(workspaceId);
      return res;
    },
  },
});
