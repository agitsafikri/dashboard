/** Bentuk item MultipleFileUpload. file=null → gambar tersimpan (sudah berupa URL). */
export interface TemplateMediaItem {
  url: string;
  file: File | null;
  type: string;
  name?: string;
  size?: number;
}

/** selaras backend chat.template.max-images */
export const TEMPLATE_MAX_IMAGES = 10;
/** MultipleFileUpload menampilkan label size/1_000_000 MB, jadi pakai basis desimal */
export const TEMPLATE_MAX_FILE_BYTES = 5_000_000;
export const TEMPLATE_ACCEPT = '.jpg, .jpeg, .png, .webp';
export const TEMPLATE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
