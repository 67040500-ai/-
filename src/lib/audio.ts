import type { SoundKey } from '../types/study';

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioContext) {
    audioContext = new AudioCtx();
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume();
  }
  return audioContext;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
): void {
  const startTime = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

export const SOUND_OPTIONS: Array<{ key: SoundKey; label: string; description: string }> = [
  { key: 'bell', label: 'กระดิ่งนุ่ม', description: 'เสียงใสเบาๆ เหมือนกล่องดนตรี' },
  { key: 'piano', label: 'เปียโนอบอุ่น', description: 'คอร์ดนุ่มละมุนชวนพักใจ' },
  { key: 'breeze', label: 'ลมกระดิ่ง', description: 'ทำนองโปร่งสบายริมหน้าต่าง' },
  { key: 'mute', label: 'ปิดเสียง', description: 'แจ้งเตือนเฉพาะภาพหน้าจอ' },
];

export function playGentleSound(sound: SoundKey): void {
  if (sound === 'mute') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (sound === 'bell') {
    // Soft music-box chime (C5 - E5 - G5 - C6)
    playTone(ctx, 523.25, 0.0, 1.1, 0.14, 'sine');
    playTone(ctx, 1046.5, 0.0, 0.55, 0.04, 'sine');
    playTone(ctx, 659.25, 0.18, 1.0, 0.12, 'sine');
    playTone(ctx, 783.99, 0.36, 1.1, 0.11, 'sine');
    playTone(ctx, 1046.5, 0.58, 1.4, 0.1, 'sine');
    return;
  }

  if (sound === 'piano') {
    // Warm cozy Fmaj7 chord pulse
    playTone(ctx, 349.23, 0.0, 1.6, 0.11, 'triangle');
    playTone(ctx, 440.0, 0.06, 1.5, 0.09, 'sine');
    playTone(ctx, 523.25, 0.12, 1.45, 0.09, 'sine');
    playTone(ctx, 659.25, 0.2, 1.5, 0.07, 'sine');
    playTone(ctx, 523.25, 0.85, 1.4, 0.07, 'sine');
    playTone(ctx, 698.46, 1.0, 1.5, 0.08, 'sine');
    return;
  }

  if (sound === 'breeze') {
    // Gentle pentatonic wind chime
    const notes = [587.33, 659.25, 783.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      playTone(ctx, freq, idx * 0.14, 1.15, 0.085, 'sine');
    });
  }
}

export function playSoftClick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 420, 0, 0.08, 0.045, 'sine');
}
