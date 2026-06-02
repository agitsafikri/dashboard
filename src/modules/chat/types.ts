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
}

export interface RoleOption {
  name: string;
  value: string;
}

export interface IConversationOrder {
  id: string;
  variant?: 'closed' | 'paid' | 'unpaid' | 'open' | 'pending';
  time: string;
  productName: string;
  variation: string;
  isSelected?: boolean;
}
