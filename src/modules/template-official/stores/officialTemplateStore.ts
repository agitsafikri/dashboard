import { defineStore } from 'pinia';
import { destroyData, getData, postData, putData } from '~/apiConfig/method';
import { useAlertStore } from '~/stores/alertStore';
import {
  everproErrorCode,
  everproErrorMessage,
} from '~/modules/pengaturan/whatsapp-everpro/errors';
import type { ParamMapping } from '~/modules/pengaturan/workspace-management/whatsapp/types';
import type {
  OfficialTemplate,
  OfficialTemplateQuery,
  TemplateSyncResult,
} from '~/modules/template-official/types';

interface Result<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
}

const base = (id: string | number) => `workspace/${id}/whatsapp-setting`;

export const useOfficialTemplateStore = defineStore('officialTemplateStore', {
  state: () => ({
    items: [] as OfficialTemplate[],
    total: 0,
    loading: false,
    /** pesan error muat daftar; code TARGET_CHANNEL_NOT_READY = tanpa device */
    error: '',
    errorCode: '' as string,
    saving: false,
    deleting: false,
    syncing: false,
    lastSync: null as TemplateSyncResult | null,
  }),

  actions: {
    async _run<T = any>(
      fn: () => Promise<any>,
      opts: { silent?: boolean; successAlert?: string } = {}
    ): Promise<Result<T>> {
      try {
        const response = await fn();
        if (opts.successAlert)
          useAlertStore().setAlert(opts.successAlert, 'success');
        return { success: true, data: response.data?.data };
      } catch (err: any) {
        const message = everproErrorMessage(err);
        if (!opts.silent) useAlertStore().setAlert(message, 'danger');
        return { success: false, message, code: everproErrorCode(err) };
      }
    },

    async fetchOfficialTemplates(
      workspaceId: string | number,
      query: OfficialTemplateQuery = {}
    ) {
      this.loading = true;
      this.error = '';
      this.errorCode = '';
      const params: Record<string, any> = {};
      Object.entries(query).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) params[k] = v;
      });
      const res = await this._run<any>(
        () =>
          getData('api_url', `${base(workspaceId)}/official-templates`, params),
        { silent: true }
      );
      if (res.success) {
        const d = res.data;
        this.items = Array.isArray(d) ? d : (d?.content ?? []);
        this.total = d?.totalElements ?? this.items.length;
      } else {
        this.items = [];
        this.total = 0;
        this.error = res.message || 'Gagal memuat template';
        this.errorCode = res.code || '';
      }
      this.loading = false;
      return res;
    },

    /** Error ditampilkan inline di modal (silent) supaya tidak dobel dengan toast. */
    async saveMapping(
      workspaceId: string | number,
      templateId: string,
      mapping: ParamMapping
    ) {
      this.saving = true;
      const res = await this._run(
        () =>
          putData(
            'api_url',
            `${base(workspaceId)}/official-templates/${templateId}/mapping`,
            mapping
          ),
        { silent: true }
      );
      this.saving = false;
      return res;
    },

    async deleteMapping(workspaceId: string | number, templateId: string) {
      this.deleting = true;
      const res = await this._run(
        () =>
          destroyData(
            'api_url',
            `${base(workspaceId)}/official-templates/${templateId}/mapping`
          ),
        { silent: true }
      );
      this.deleting = false;
      return res;
    },

    async syncTemplates(workspaceId: string | number, templateName?: string) {
      this.syncing = true;
      const body = templateName ? { templateName } : {};
      const res = await this._run<TemplateSyncResult>(
        () => postData('api_url', `${base(workspaceId)}/templates/sync`, body),
        { silent: true }
      );
      this.syncing = false;
      if (res.success) this.lastSync = res.data ?? {};
      return res;
    },
  },
});
