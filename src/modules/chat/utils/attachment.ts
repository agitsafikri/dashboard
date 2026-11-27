import type { ChatMessageType } from '../types';

/** selaras batas backend chat.multi-image.max */
export const MAX_IMAGES = 10;
/**
 * Batas ini hanya cermin dari batas server; ia menolak lebih awal supaya
 * user tidak menunggu unggahan yang pasti gagal. Nilainya mengikuti
 * `spring.servlet.multipart.max-file-size` (dan `max-request-size`) di
 * backend — menaikkannya di sini saja tidak menambah apa pun, hanya
 * memindahkan kegagalan dari browser ke 413 setelah user menunggu.
 */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const UPLOAD_CONCURRENCY = 3;

/**
 * Backend `/send-message` menerima IMAGE 1–10 URL, serta VIDEO, AUDIO, dan
 * DOCUMENT tepat 1 URL. Jadi video dan audio memang didukung — dulu keduanya
 * tidak pernah bisa dipilih hanya karena daftar `accept` di sini tidak
 * memuatnya, sementara `resolveMessageType` sudah lama siap memetakannya.
 */
export const ACCEPT_FILE =
  'image/*,video/*,audio/*,application/pdf,.doc,.docx,.xls,.xlsx';

const DOC_EXT = ['.pdf', '.doc', '.docx', '.xls', '.xlsx'];

/**
 * Berkas yang diseret dari sebagian aplikasi (atau dari jaringan) sampai di
 * browser tanpa `file.type`, atau dengan `application/octet-stream`. Ekstensi
 * dipakai sebagai cadangan supaya jenisnya tetap terbaca.
 */
const IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.heic'];
const VIDEO_EXT = ['.mp4', '.mov', '.3gp', '.mkv', '.webm', '.avi'];
const AUDIO_EXT = ['.mp3', '.m4a', '.aac', '.ogg', '.opus', '.wav', '.amr'];

const hasExtension = (file: File, list: string[]) =>
  list.some((ext) => file.name.toLowerCase().endsWith(ext));

export const isImageFile = (file: File) =>
  file.type.startsWith('image/') || hasExtension(file, IMAGE_EXT);

const isVideoFile = (file: File) =>
  file.type.startsWith('video/') || hasExtension(file, VIDEO_EXT);

const isAudioFile = (file: File) =>
  file.type.startsWith('audio/') || hasExtension(file, AUDIO_EXT);

const isDocumentFile = (file: File) =>
  file.type === 'application/pdf' || hasExtension(file, DOC_EXT);

export const isAcceptedFile = (file: File) =>
  isImageFile(file) ||
  isVideoFile(file) ||
  isAudioFile(file) ||
  isDocumentFile(file);

export const resolveMessageType = (file: File): ChatMessageType => {
  if (isImageFile(file)) return 'IMAGE';
  if (isVideoFile(file)) return 'VIDEO';
  if (isAudioFile(file)) return 'AUDIO';
  return 'DOCUMENT';
};

export const formatFileSize = (bytes: number) =>
  `${(bytes / 1024).toFixed(1)} KB`;

export const formatMaxFileSize = () =>
  `${Math.round(MAX_FILE_BYTES / (1024 * 1024))} MB`;
