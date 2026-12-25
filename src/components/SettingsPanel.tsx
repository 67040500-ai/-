import { Minus, Plus, Volume2, VolumeX } from 'lucide-react';
import type { SoundKey } from '../types/study';
import { SOUND_OPTIONS, playGentleSound } from '../lib/audio';
import { clampMinutes } from '../lib/storage';

interface SettingsPanelProps {
  sound: SoundKey;
  customFocusMinutes: number;
  customBreakMinutes: number;
  onSoundChange: (sound: SoundKey) => void;
  onCustomTimeChange: (focusMinutes: number, breakMinutes: number) => void;
  onApplyCustomAndSwitch?: () => void;
}

export function SettingsPanel({
  sound,
  customFocusMinutes,
  customBreakMinutes,
  onSoundChange,
  onCustomTimeChange,
  onApplyCustomAndSwitch,
}: SettingsPanelProps) {
  return (
    <div className="flex flex-col gap-6">
      {/* Sound picker */}
      <div>
        <h3 className="text-sm font-semibold text-[var(--color-ink)] mb-1">
          เสียงแจ้งเตือนเมื่อหมดเวลา
        </h3>
        <p className="text-xs text-[var(--color-ink-muted)] mb-3">
          กดเลือกเสียงนุ่มๆ เพื่อฟังตัวอย่างได้ทันที
        </p>

        <div className="divide-y divide-[var(--color-line)] rounded-2xl border border-[var(--color-line)] overflow-hidden bg-[var(--color-surface)]">
          {SOUND_OPTIONS.map((option) => {
            const active = sound === option.key;
            const Icon = option.key === 'mute' ? VolumeX : Volume2;
            return (
              <div
                key={option.key}
                className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                  active ? 'bg-[var(--color-surface-soft)]' : 'bg-[var(--color-surface)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSoundChange(option.key);
                    if (option.key !== 'mute') {
                      playGentleSound(option.key);
                    }
                  }}
                  className="flex-1 min-w-0 min-h-[44px] flex items-center gap-3 text-left cursor-pointer"
                >
                  <span
                    className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-[var(--color-break)] text-white'
                        : 'bg-[var(--color-surface-soft)] text-[var(--color-ink-muted)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-[var(--color-ink)]">
                      {option.label}
                    </span>
                    <span className="block text-xs text-[var(--color-ink-muted)] truncate">
                      {option.description}
                    </span>
                  </span>
                </button>

                {option.key !== 'mute' && (
                  <button
                    type="button"
                    onClick={() => playGentleSound(option.key)}
                    className="min-h-[38px] px-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-line)] text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    ทดลองฟัง
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Timer Duration */}
      <div className="pt-2 border-t border-[var(--color-line)]">
        <h3 className="text-sm font-semibold text-[var(--color-ink)] mb-1">
          ปรับเวลากำหนดเอง (นาที)
        </h3>
        <p className="text-xs text-[var(--color-ink-muted)] mb-4">
          ตั้งได้ตั้งแต่ 1 นาทีขึ้นไปสำหรับทบทวนไวหรืออ่านรอบยาว
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[var(--color-surface-soft)] p-4">
            <label
              htmlFor="custom-focus-input"
              className="block text-xs font-medium text-[var(--color-ink-muted)] mb-2.5"
            >
              เวลาอ่านหนังสือ
            </label>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="ลดเวลาอ่านหนังสือ 5 นาที"
                onClick={() =>
                  onCustomTimeChange(clampMinutes(customFocusMinutes - 5, 1, 120), customBreakMinutes)
                }
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--color-surface)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-focus-soft)] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                id="custom-focus-input"
                type="number"
                min={1}
                max={120}
                value={customFocusMinutes}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onCustomTimeChange(clampMinutes(val, 1, 120), customBreakMinutes);
                }}
                className="w-16 text-center font-display text-2xl font-semibold text-[var(--color-ink)] bg-transparent focus:outline-none tabular-nums"
              />
              <button
                type="button"
                aria-label="เพิ่มเวลาอ่านหนังสือ 5 นาที"
                onClick={() =>
                  onCustomTimeChange(clampMinutes(customFocusMinutes + 5, 1, 120), customBreakMinutes)
                }
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--color-surface)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-focus-soft)] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--color-surface-soft)] p-4">
            <label
              htmlFor="custom-break-input"
              className="block text-xs font-medium text-[var(--color-ink-muted)] mb-2.5"
            >
              เวลาพักเบรก
            </label>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="ลดเวลาพักเบรก 1 นาที"
                onClick={() =>
                  onCustomTimeChange(customFocusMinutes, clampMinutes(customBreakMinutes - 1, 1, 60))
                }
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--color-surface)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-break-soft)] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                id="custom-break-input"
                type="number"
                min={1}
                max={60}
                value={customBreakMinutes}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onCustomTimeChange(customFocusMinutes, clampMinutes(val, 1, 60));
                }}
                className="w-16 text-center font-display text-2xl font-semibold text-[var(--color-ink)] bg-transparent focus:outline-none tabular-nums"
              />
              <button
                type="button"
                aria-label="เพิ่มเวลาพักเบรก 1 นาที"
                onClick={() =>
                  onCustomTimeChange(customFocusMinutes, clampMinutes(customBreakMinutes + 1, 1, 60))
                }
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--color-surface)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-break-soft)] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {onApplyCustomAndSwitch && (
          <button
            type="button"
            onClick={onApplyCustomAndSwitch}
            className="mt-4 w-full min-h-[48px] rounded-2xl bg-[var(--color-ink)] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            ใช้เวลา {customFocusMinutes} / {customBreakMinutes} นาที
          </button>
        )}
      </div>
    </div>
  );
}
