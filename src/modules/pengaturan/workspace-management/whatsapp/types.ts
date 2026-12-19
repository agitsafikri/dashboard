// Kontrak: everpro-provider.md §6.3–6.6 (branch analis/everpro-spec)
export type WorkspaceProvider = 'GOWA' | 'EVERPRO';

export type BindingPurpose =
  | 'FOLLOWUP-COD'
  | 'FOLLOWUP-TRANSFER';

export interface ParamMapping {
  header: string[];
  body: string[];
  buttons: { index: string; params: string[] }[];
}

export interface TemplateBinding {
  purpose: BindingPurpose;
  everproTemplateId: string | null;
  templateName: string | null;
  templateStatus: string | null;
  valid: boolean;
  /** usang (spec §3.5): pemetaan kini di Template Official; backend tidak lagi membaca */
}

export interface EverproBlock {
  accountId: string;
  deviceId: string;
  phoneNumber: string;
  status: string | null;
  statusReason: string | null;
}

export interface WorkspaceWhatsappSetting {
  provider: WorkspaceProvider | string;
  followup?: any;
  wabaId: string | null;
  everpro: EverproBlock | null;
  templateBindings: TemplateBinding[];
  canSwitchToEverpro: boolean;
  switchBlockers: string[];
  autoReplyDisabledConfirmed: boolean;
  /** non-blocking, mis. FOLLOWUP_TEMPLATE_MAPPING_NOT_READY:<PURPOSE> (spec §5.6) */
  templateWarnings?: string[];
}

export interface WorkspaceTemplate {
  id: string;
  name: string;
  category: string;
  language: string;
  templateKey?: string;
  headerParamCount: number;
  bodyParamCount: number;
  buttonParams?: {
    index: number | string;
    type?: string;
    paramCount: number;
  }[];
  bodyText?: string | null;
  status?: string | null;
  canConfigure?: boolean;
  /** READY | NOT_CONFIGURED | OUTDATED (spec §5.1, digabung dari official-templates) */
  setupStatus?: string | null;
  requiresOrder?: boolean;
}

export interface TemplateVariable {
  key: string;
  label: string;
  placeholder: string;
  /** ORDER | CONTACT (spec official-template §5.2); kosong = ORDER */
  source?: 'ORDER' | 'CONTACT' | string;
}

export interface AvailableDevice {
  id: string;
  accountId: string;
  accountLabel: string | null;
  accountStatus?: string | null;
  deviceKey: string;
  phoneNumber: string;
  deviceName: string | null;
  status: string | null;
}

export interface SelectOption {
  name: string;
  value: string;
}
