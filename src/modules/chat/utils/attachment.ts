import type { ChatMessageType } from '../types';

/** selaras batas backend chat.multi-image.max */
export const MAX_IMAGES = 10;
/** selaras spring.servlet.multipart.max-file-size */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const UPLOAD_CONCURRENCY = 3;
export const ACCEPT_FILE = 'image/*,application/pdf,.doc,.docx,.xls,.xlsx';

const DOC_EXT = ['.pdf', '.doc', '.docx', '.xls', '.xlsx'];

export const isImageFile = (file: File) => file.type.startsWith('image/');

export const isAcceptedFile = (file: File) =>
  isImageFile(file) ||
  DOC_EXT.some((ext) => file.name.toLowerCase().endsWith(ext));

export const resolveMessageType = (file: File): ChatMessageType => {
  if (file.type.startsWith('image/')) return 'IMAGE';
  if (file.type.startsWith('video/')) return 'VIDEO';
  if (file.type.startsWith('audio/')) return 'AUDIO';
  return 'DOCUMENT';
};

export const formatFileSize = (bytes: number) =>
  `${(bytes / 1024).toFixed(1)} KB`;
