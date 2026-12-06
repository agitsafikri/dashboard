// Kontrak: docs/specs/everpro-provider.md §5.3 (branch analis/everpro-spec)
export interface EverproDevice {
  id: string;
  deviceKey: string;
  phoneNumber: string;
  deviceName: string | null;
  isActive: boolean;
  status: string | null;
}

export interface EverproAccountListItem {
  id: string;
  label: string;
  status: 'CONNECTED' | 'DISCONNECTED' | string;
  statusReason: string | null;
  workspaceId: number | null;
  workspaceName: string | null;
  deviceCount: number;
  clientKeyLast4: string | null;
  createdAt: string;
  /** belum ada di respons list backend F1; diisi bila tersedia */
  webhookLastReceivedAt?: string | null;
}

export interface EverproAccountDetail {
  id: string;
  label: string;
  status: string;
  statusReason: string | null;
  workspaceId: number | null;
  clientKeyLast4: string | null;
  hasCallbackKey: boolean;
  hasEncryptionKey: boolean;
  callbackUrl: string;
  webhookLastReceivedAt: string | null;
  lastHealthCheckAt: string | null;
  devices: EverproDevice[];
}

/** Payload simpan. Field secret kosong pada edit dihilangkan (= tidak diubah). */
export interface EverproAccountPayload {
  label: string;
  clientKey?: string;
  clientSecret?: string;
  callbackKey?: string;
  encryptionKey?: string;
  workspaceId: number | null;
}

export interface EverproTemplate {
  id: string;
  name: string;
  category: string;
  language: string;
  status: string;
  statusReason?: string | null;
  headerParamCount: number;
  bodyParamCount: number;
  buttonParams?: { index: number; type: string; paramCount: number }[];
  bodyText?: string | null;
  lastSyncedAt?: string | null;
}
