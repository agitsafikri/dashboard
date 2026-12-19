// Kontrak: everpro-official-template.md §5 (branch analis/everpro-spec)
import type { ParamMapping } from '~/modules/pengaturan/workspace-management/whatsapp/types';

export type SetupStatus = 'READY' | 'NOT_CONFIGURED' | 'OUTDATED';
export type VariableSource = 'ORDER' | 'CONTACT';

export interface OfficialTemplateButton {
  index: string | number;
  count: number;
}

export interface OfficialTemplate {
  id: string;
  name: string;
  language: string;
  category: string;
  status: string;
  statusReason?: string | null;
  bodyText?: string | null;
  headerParamCount: number;
  bodyParamCount: number;
  buttons?: OfficialTemplateButton[];
  lastSyncedAt?: string | null;
  canConfigure?: boolean;
  setupStatus?: SetupStatus | string | null;
  mapping?: Partial<ParamMapping> | null;
  requiresOrder?: boolean;
}

export interface OfficialTemplatePage {
  content: OfficialTemplate[];
  totalElements: number;
}

export interface OfficialTemplateQuery {
  status?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

/** Respons POST …/templates/sync (TemplateSyncResult). */
export interface TemplateSyncResult {
  total?: number;
  created?: number;
  updated?: number;
  removed?: number;
}
