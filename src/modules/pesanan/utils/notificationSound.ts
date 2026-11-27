/**
 * Bunyi penanda order masuk.
 *
 * Disintesis lewat Web Audio API, bukan memutar berkas audio. Alasannya:
 * tidak ada aset suara di repo ini, dan menambah berkas biner membawa
 * pertanyaan lisensi serta jalur pemuatan aset yang belum pernah dipakai.
 *
 * Kalau nanti ingin memakai berkas audio sungguhan, yang perlu diganti hanya
 * isi `playNotificationSound()`; pemanggilnya tidak perlu tahu bedanya.
 */

type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth';

interface Tone {
  /** detik sejak bunyi dimulai */
  at: number;
  freq: number;
  dur: number;
  wave: Wave;
  /** frekuensi harmonik pengiring, membuat nada terdengar lebih berisi */
  harmonic?: number;
}

export interface SoundPreset {
  label: string;
  /** puncak amplitudo tiap nada, 0–1 */
  peak: number;
  tones: Tone[];
}

/**
 * Yang membuat satu bunyi terdengar lebih keras bukan hanya amplitudo:
 *
 * - Gelombang kaya harmonik (square, sawtooth) terdengar jauh lebih nyaring
 *   daripada sine pada amplitudo yang sama.
 * - Telinga paling peka di sekitar 2–4 kHz, jadi nada tinggi lebih menonjol.
 * - Nada berulang lebih sulit diabaikan daripada satu nada panjang.
 *
 * Ketiganya dipakai di preset-preset berikut, bukan sekadar menaikkan gain
 * sampai pecah.
 */
export const SOUND_PRESETS: Record<string, SoundPreset> = {
  /** Bunyi lama — disimpan sebagai pembanding, bukan untuk dipakai lagi. */
  lembut: {
    label: 'Lembut (lama)',
    peak: 0.18,
    tones: [
      { at: 0, freq: 880, dur: 0.12, wave: 'sine' },
      { at: 0.13, freq: 1320, dur: 0.18, wave: 'sine' },
    ],
  },

  chime: {
    label: 'Chime',
    peak: 0.5,
    tones: [
      { at: 0, freq: 880, dur: 0.16, wave: 'triangle', harmonic: 1760 },
      { at: 0.14, freq: 1320, dur: 0.3, wave: 'triangle', harmonic: 2640 },
    ],
  },

  bel: {
    label: 'Bel Ganda',
    peak: 0.42,
    tones: [
      { at: 0, freq: 1318, dur: 0.18, wave: 'square', harmonic: 2637 },
      { at: 0.22, freq: 1318, dur: 0.34, wave: 'square', harmonic: 2637 },
    ],
  },

  naik: {
    label: 'Tiga Nada Naik',
    peak: 0.4,
    tones: [
      { at: 0, freq: 784, dur: 0.14, wave: 'sawtooth' },
      { at: 0.12, freq: 988, dur: 0.14, wave: 'sawtooth' },
      { at: 0.24, freq: 1319, dur: 0.32, wave: 'sawtooth', harmonic: 2638 },
    ],
  },

  trill: {
    label: 'Trill',
    peak: 0.38,
    tones: [
      { at: 0, freq: 1047, dur: 0.07, wave: 'square' },
      { at: 0.09, freq: 1568, dur: 0.07, wave: 'square' },
      { at: 0.18, freq: 1047, dur: 0.07, wave: 'square' },
      { at: 0.27, freq: 1568, dur: 0.07, wave: 'square' },
      { at: 0.36, freq: 1047, dur: 0.07, wave: 'square' },
      { at: 0.45, freq: 1568, dur: 0.2, wave: 'square' },
    ],
  },
};

/** Preset yang dipakai. Ganti satu baris ini untuk mengganti bunyinya. */
export const ACTIVE_PRESET: keyof typeof SOUND_PRESETS = 'trill';

/**
 * AudioContext dibuat sekali dan dipakai ulang. Membuatnya per bunyi akan
 * menumpuk context — peramban membatasi jumlahnya (Chrome ~6) dan setelah itu
 * pembuatan berikutnya gagal.
 */
let context: AudioContext | null = null;
let limiter: DynamicsCompressorNode | null = null;

const getContext = (): AudioContext | null => {
  if (context) return context;

  const Ctor =
    window.AudioContext ?? (window as any).webkitAudioContext ?? null;
  if (!Ctor) return null;

  context = new Ctor();

  /*
   * Limiter di jalur keluar. Gelombang square dan sawtooth yang ditumpuk
   * dengan harmoniknya mudah melewati batas 0 dB dan terdengar pecah; limiter
   * menahan puncaknya sehingga amplitudo rata-ratanya bisa dinaikkan — itu
   * yang sebenarnya membuat bunyinya terdengar lebih keras.
   */
  limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 10;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.1;
  limiter.connect(context.destination);

  return context;
};

/**
 * Satu nada dengan amplop naik-turun. Tanpa amplop, gelombang yang mulai dan
 * berhenti mendadak terdengar sebagai 'klik'.
 */
const playTone = (
  ctx: AudioContext,
  destination: AudioNode,
  tone: Tone,
  peak: number,
  startAt: number
) => {
  const begin = startAt + tone.at;
  const gain = ctx.createGain();

  gain.gain.setValueAtTime(0.0001, begin);
  gain.gain.exponentialRampToValueAtTime(peak, begin + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, begin + tone.dur);
  gain.connect(destination);

  const frequencies = tone.harmonic ? [tone.freq, tone.harmonic] : [tone.freq];

  frequencies.forEach((frequency, index) => {
    const oscillator = ctx.createOscillator();
    oscillator.type = tone.wave;
    oscillator.frequency.value = frequency;

    if (index === 0) {
      oscillator.connect(gain);
    } else {
      // Harmonik dipasang lebih pelan: ia menambah warna, bukan volume.
      const harmonicGain = ctx.createGain();
      harmonicGain.gain.value = 0.4;
      oscillator.connect(harmonicGain).connect(gain);
    }

    oscillator.start(begin);
    oscillator.stop(begin + tone.dur + 0.02);
  });
};

/**
 * Membunyikan penanda. Tidak pernah melempar — bunyi gagal bukan alasan untuk
 * menggagalkan penanganan event order.
 *
 * @param presetKey preset selain yang aktif, untuk keperluan mencoba-coba.
 * @returns false bila peramban menolak membunyikannya.
 */
export const playNotificationSound = async (
  presetKey: string = ACTIVE_PRESET
): Promise<boolean> => {
  const ctx = getContext();
  if (!ctx || !limiter) return false;

  const preset = SOUND_PRESETS[presetKey] ?? SOUND_PRESETS[ACTIVE_PRESET];

  try {
    /*
     * Aturan autoplay: context lahir dalam keadaan 'suspended' sampai halaman
     * pernah menerima interaksi user. `resume()` di sini menangani kasus
     * context yang tertidur setelah tab lama menganggur; untuk interaksi
     * pertama, `primeNotificationSound()` yang menyiapkannya.
     */
    if (ctx.state === 'suspended') await ctx.resume();
    if (ctx.state !== 'running') return false;

    const startAt = ctx.currentTime + 0.02;
    preset.tones.forEach((tone) =>
      playTone(ctx, limiter!, tone, preset.peak, startAt)
    );
    return true;
  } catch (e) {
    return false;
  }
};

/**
 * Menyiapkan audio pada interaksi pertama user.
 *
 * Peramban menolak memutar suara sebelum halaman pernah diklik atau diketik.
 * Order pertama bisa datang sebelum itu terjadi, jadi context-nya dibangunkan
 * begitu ada interaksi apa pun — bukan saat order pertama masuk, yang sudah
 * terlambat.
 */
export const primeNotificationSound = () => {
  const unlock = () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);

    getContext()
      ?.resume()
      .catch(() => {
        // peramban masih menolak — bunyinya dicoba lagi saat order masuk
      });
  };

  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
};
