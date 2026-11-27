export interface MessageItem {
  id: number;
  isCustomer: boolean;
  text: string;
  time: string;
  senderName: string;
  type: 'TEXT' | 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT';
  mediaLink: string;
  replyTo?: {
    senderName: string;
    isCustomer: boolean;
    text: string;
  } | null;
}

export interface ChatItem {
  id: number;
  name: string;
  phone: string;
  product: string;
  message: string;
  time: string;
  handledBy: string;
  status: 'open' | 'pending' | 'closed';
  chatStatus: 'open' | 'pending';
  history: MessageItem[];
  unreadCount?: number;
  labels: LabelDto[];
}

export interface LabelDto {
  id: number;
  name: string;
  colorHex: string; // selalu #rrggbb dari backend
}

export interface LabelRequest {
  name: string;
  colorHex: string; // #RRGGBB (dinormalisasi client → #rrggbb)
}

export interface AssignLabelRequest {
  labelIds: number[];
}

export interface RoleOption {
  name: string;
  value: string;
}

export interface IConversationOrder {
  id: string;
  // Diisi dari order.status milik backend, jadi tidak bisa dikunci ke
  // daftar tertutup; Badge menanganinya dengan warna cadangan.
  variant?: string;
  time: string;
  productName: string;
  variation: string;
  isSelected?: boolean;
}

export type ChatMessageType = 'TEXT' | 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT';

export interface SendMessagePayload {
  conversationId: string;
  messageType: ChatMessageType;
  /** backend menerima list URL (1-10 untuk IMAGE, tepat 1 untuk media lain) */
  mediaLink: string[] | null;
  message: string;
  repliedMessageId?: string | null;
}

/** `data` dari POST /send-message */
export interface SendMessageResult {
  total: number;
  sent: number;
  failed: number;
  chatIds: string[];
}

interface AttachmentBase {
  id: string;
  isImage: boolean;
  previewUrl: string | null;
}

/** Dipilih dari perangkat → diunggah saat kirim. */
export interface LocalAttachment extends AttachmentBase {
  source: 'local';
  file: File;
  /** object URL, hanya untuk gambar */
  previewUrl: string | null;
}

/** Dari template quick chat → URL sudah publik, tidak diunggah ulang. */
export interface TemplateAttachment extends AttachmentBase {
  source: 'template';
  url: string;
  isImage: true;
  previewUrl: string;
}

/** Item lampiran di composer */
export type ChatAttachment = LocalAttachment | TemplateAttachment;

export interface SendDoneResult {
  ok: boolean;
  /** id lampiran yang belum terkirim (gagal sebagian) — id, bukan File/URL, karena URL template bisa duplikat */
  remainingIds?: string[];
  /** false → teks tetap dikosongkan walau ok=false (caption sudah terkirim) */
  keepText?: boolean;
}

/** data dari POST /conversation/quick-chat */
export interface QuickChatResult {
  message: string;
  mediaLinks?: string[];
}

export type SendDoneCallback = (result: SendDoneResult) => void;
