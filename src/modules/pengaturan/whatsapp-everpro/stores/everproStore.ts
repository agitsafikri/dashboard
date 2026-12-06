import { defineStore, acceptHMRUpdate } from 'pinia';
import { getData, postData, putData } from '~/apiConfig/method';
import { useAlertStore } from '~/stores/alertStore';
import {
  everproErrorCode,
  everproErrorMessage,
} from '~/modules/pengaturan/whatsapp-everpro/errors';
import type {
  EverproAccountDetail,
  EverproAccountListItem,
  EverproAccountPayload,
  EverproTemplate,
} from '~/modules/pengaturan/whatsapp-everpro/types';

const prefix = 'whatsapp-everpro';

interface ActionResult<T = any> {
  success: boolean;
  message?: string;
  code?: string;
  data?: T;
}

export const useEverproStore = defineStore('everproStore', {
  state: () => ({
    /**
     * Feature flag backend (`whatsapp.everpro.enabled`).
     * null = belum diketahui, false = API 404 → menu disembunyikan.
     */
    enabled: null as boolean | null,
    items: [] as EverproAccountListItem[],
    detail: null as EverproAccountDetail | null,
    templates: [] as EverproTemplate[],
    templatePagination: { page: 1, totalPages: 1, total: 0 },
    workspaces: [] as { name: string; value: number }[],
  }),

  actions: {
    async _run<T = any>(
      fn: () => Promise<any>,
      opts: { successAlert?: boolean } = {}
    ): Promise<ActionResult<T>> {
      const alertStore = useAlertStore();
      try {
        const response = await fn();
        this.enabled = true;
        if (opts.successAlert) {
          alertStore.setAlert(response.data.message || 'Berhasil', 'success');
        }
        return {
          success: true,
          data: response.data.data,
          message: response.data.message,
        };
      } catch (err: any) {
        if (err?.response?.status === 404) {
          // flag backend mati: modul disembunyikan, tanpa alert
          this.enabled = false;
          return {
            success: false,
            message: 'Modul Everpro tidak aktif',
            code: 'NOT_ENABLED',
          };
        }
        const message = everproErrorMessage(err);
        alertStore.setAlert(message, 'danger');
        return { success: false, message, code: everproErrorCode(err) };
      }
    },

    /** Cek flag tanpa alert; dipakai menu Pengaturan. true = tampilkan menu. */
    async probe(): Promise<boolean> {
      try {
        await getData('api_url', prefix, { page: 1, limit: 1 });
        this.enabled = true;
      } catch (err: any) {
        if (err?.response?.status === 404) this.enabled = false;
        // error lain (403/jaringan): tidak menyimpulkan apa pun
      }
      return this.enabled !== false;
    },

    async onIndex(params: any) {
      const res = await this._run<any>(() =>
        getData('api_url', prefix, params)
      );
      if (res.success) this.items = res.data.content ?? [];
      return res;
    },

    async onDetail(id: string) {
      const res = await this._run<EverproAccountDetail>(() =>
        getData('api_url', `${prefix}/${id}`)
      );
      if (res.success) this.detail = res.data!;
      return res;
    },

    onStore(data: EverproAccountPayload) {
      return this._run(() => postData('api_url', prefix, data), {
        successAlert: true,
      });
    },

    onUpdate(id: string, data: EverproAccountPayload) {
      return this._run(() => putData('api_url', `${prefix}/${id}`, data), {
        successAlert: true,
      });
    },

    onDelete(id: string) {
      return this._run(() => postData('api_url', `${prefix}/delete`, { id }), {
        successAlert: true,
      });
    },

    async onSyncDevices(id: string) {
      const res = await this._run(
        () => postData('api_url', `${prefix}/${id}/devices/sync`, {}),
        { successAlert: true }
      );
      if (res.success) await this.onDetail(id);
      return res;
    },

    async onCheck(id: string) {
      const res = await this._run(
        () => postData('api_url', `${prefix}/${id}/check`, {}),
        { successAlert: true }
      );
      if (res.success) await this.onDetail(id);
      return res;
    },

    async onTemplates(id: string, params: any) {
      const res = await this._run<any>(() =>
        getData('api_url', `${prefix}/${id}/templates`, params)
      );
      if (res.success) {
        this.templates = res.data.content ?? [];
        this.templatePagination = {
          page: (res.data.pageable?.pageNumber ?? 0) + 1,
          totalPages: res.data.totalPages ?? 1,
          total: res.data.totalElements ?? this.templates.length,
        };
      }
      return res;
    },

    onSyncTemplates(id: string, templateName?: string) {
      const body = templateName ? { templateName } : {};
      return this._run(
        () => postData('api_url', `${prefix}/${id}/templates/sync`, body),
        { successAlert: true }
      );
    },

    async onWorkspaceOptions() {
      const res = await this._run<any[]>(() =>
        getData('api_url', 'workspace/list')
      );
      if (res.success) {
        this.workspaces = (res.data ?? []).map((w: any) => ({
          name: w.namaWorkspace ?? w.name,
          value: w.id,
        }));
      }
      return res;
    },
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useEverproStore, import.meta.hot));
}
