/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  Coffee,
  History,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  MascotMood,
  MobileTab,
  PersistedStudyData,
  PresetKey,
  SoundKey,
  TimerMode,
} from './types/study';
import {
  DEFAULT_SUBJECT_SUGGESTIONS,
  PRESET_OPTIONS,
  calculateLevelInfo,
  calculateXpForSession,
  clampMinutes,
  formatTimeClock,
  loadStudyData,
  saveStudyData,
} from './lib/storage';
import { playGentleSound, playSoftClick } from './lib/audio';
import { CatMascot } from './components/CatMascot';
import { StudyLogPanel } from './components/StudyLogPanel';
import { SettingsPanel } from './components/SettingsPanel';

interface CelebrationBanner {
  type: 'focus_done' | 'break_done';
  subject: string;
  durationMinutes: number;
  xpEarned: number;
  leveledUpTo: number | null;
}

export default function App() {
  const [studyData, setStudyData] = useState<PersistedStudyData>(() => loadStudyData());
  const [mode, setMode] = useState<TimerMode>('focus');
  const [subject, setSubject] = useState<string>(() => studyData.settings.lastSubject);
  const [mobileTab, setMobileTab] = useState<MobileTab>('timer');
  const [desktopSettingsOpen, setDesktopSettingsOpen] = useState(false);

  const activePreset = useMemo(() => {
    const found = PRESET_OPTIONS.find((p) => p.key === studyData.settings.preset) ?? PRESET_OPTIONS[0];
    if (found.key === 'custom') {
      return {
        ...found,
        focusMinutes: studyData.settings.customFocusMinutes,
        breakMinutes: studyData.settings.customBreakMinutes,
      };
    }
    return found;
  }, [
    studyData.settings.preset,
    studyData.settings.customFocusMinutes,
    studyData.settings.customBreakMinutes,
  ]);

  const totalSecondsForMode = useCallback(
    (targetMode: TimerMode, focusMin = activePreset.focusMinutes, breakMin = activePreset.breakMinutes) =>
      (targetMode === 'focus' ? focusMin : breakMin) * 60,
    [activePreset.focusMinutes, activePreset.breakMinutes],
  );

  const [secondsLeft, setSecondsLeft] = useState<number>(() => totalSecondsForMode('focus'));
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [celebration, setCelebration] = useState<CelebrationBanner | null>(null);
  const [sessionTotalSeconds, setSessionTotalSeconds] = useState<number>(() =>
    totalSecondsForMode('focus'),
  );

  const endTimeRef = useRef<number | null>(null);
  const hasCompletedRef = useRef<boolean>(false);

  // Persist to localStorage automatically
  useEffect(() => {
    saveStudyData(studyData);
  }, [studyData]);

  // Keep lastSubject synced in settings
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStudyData((prev) => {
        if (prev.settings.lastSubject === subject) return prev;
        return {
          ...prev,
          settings: { ...prev.settings, lastSubject: subject },
        };
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [subject]);

  // Update browser tab title while active
  useEffect(() => {
    if (isRunning) {
      const label = mode === 'focus' ? 'อ่านหนังสือ' : 'พักเบรก';
      document.title = `${formatTimeClock(secondsLeft)} · ${label} — NekoStudy`;
    } else {
      document.title = 'NekoStudy — เพื่อนจับเวลาอ่านหนังสือ';
    }
  }, [isRunning, secondsLeft, mode]);

  const handleTimerComplete = useCallback(() => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    setIsRunning(false);
    endTimeRef.current = null;

    playGentleSound(studyData.settings.sound);

    if (mode === 'focus') {
      const completedMinutes = Math.max(1, Math.round(sessionTotalSeconds / 60));
      const xpEarned = calculateXpForSession(completedMinutes);
      const cleanSubject = subject.trim() || 'อ่านหนังสือทั่วไป';
      const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setStudyData((prev) => {
        const oldLevel = calculateLevelInfo(prev.totalXp).level;
        const nextTotalXp = prev.totalXp + xpEarned;
        const newLevel = calculateLevelInfo(nextTotalXp).level;

        setCelebration({
          type: 'focus_done',
          subject: cleanSubject,
          durationMinutes: completedMinutes,
          xpEarned,
          leveledUpTo: newLevel > oldLevel ? newLevel : null,
        });

        return {
          ...prev,
          totalXp: nextTotalXp,
          logs: [
            {
              id: entryId,
              subject: cleanSubject,
              durationMinutes: completedMinutes,
              xpEarned,
              completedAt: new Date().toISOString(),
              presetLabel: `${activePreset.focusMinutes}/${activePreset.breakMinutes}`,
            },
            ...prev.logs,
          ],
        };
      });
      setSecondsLeft(0);
    } else {
      setCelebration({
        type: 'break_done',
        subject: '',
        durationMinutes: Math.max(1, Math.round(sessionTotalSeconds / 60)),
        xpEarned: 0,
        leveledUpTo: null,
      });
      setSecondsLeft(0);
    }
  }, [mode, sessionTotalSeconds, subject, activePreset, studyData.settings.sound]);

  // Accurate wall-clock countdown loop
  useEffect(() => {
    if (!isRunning) return;

    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + secondsLeft * 1000;
    }

    const tick = () => {
      if (!endTimeRef.current) return;
      const remainingMs = endTimeRef.current - Date.now();
      if (remainingMs <= 0) {
        setSecondsLeft(0);
        handleTimerComplete();
      } else {
        setSecondsLeft(Math.ceil(remainingMs / 1000));
      }
    };

    const intervalId = window.setInterval(tick, 250);
    return () => window.clearInterval(intervalId);
  }, [isRunning, handleTimerComplete]);

  const switchMode = (nextMode: TimerMode, focusMin?: number, breakMin?: number) => {
    playSoftClick();
    setIsRunning(false);
    endTimeRef.current = null;
    hasCompletedRef.current = false;
    setCelebration(null);
    setMode(nextMode);
    const nextSeconds = totalSecondsForMode(
      nextMode,
      focusMin ?? activePreset.focusMinutes,
      breakMin ?? activePreset.breakMinutes,
    );
    setSessionTotalSeconds(nextSeconds);
    setSecondsLeft(nextSeconds);
  };

  const handleSelectPreset = (key: PresetKey) => {
    if (key === 'custom') {
      setStudyData((prev) => ({
        ...prev,
        settings: { ...prev.settings, preset: 'custom' },
      }));
      const nextSeconds = totalSecondsForMode(
        mode,
        studyData.settings.customFocusMinutes,
        studyData.settings.customBreakMinutes,
      );
      setIsRunning(false);
      endTimeRef.current = null;
      hasCompletedRef.current = false;
      setCelebration(null);
      setSessionTotalSeconds(nextSeconds);
      setSecondsLeft(nextSeconds);
      if (window.innerWidth < 768) {
        setMobileTab('settings');
      } else {
        setDesktopSettingsOpen(true);
      }
      return;
    }

    const chosen = PRESET_OPTIONS.find((p) => p.key === key);
    if (!chosen) return;
    playSoftClick();
    setStudyData((prev) => ({
      ...prev,
      settings: { ...prev.settings, preset: key },
    }));
    setIsRunning(false);
    endTimeRef.current = null;
    hasCompletedRef.current = false;
    setCelebration(null);
    const nextSeconds = totalSecondsForMode(mode, chosen.focusMinutes, chosen.breakMinutes);
    setSessionTotalSeconds(nextSeconds);
    setSecondsLeft(nextSeconds);
  };

  const handleToggleStartPause = () => {
    playSoftClick();
    if (isRunning) {
      setIsRunning(false);
      endTimeRef.current = null;
      return;
    }

    // If timer finished at 00:00, restart full mode automatically
    if (secondsLeft <= 0) {
      const resetSeconds = totalSecondsForMode(mode);
      setSessionTotalSeconds(resetSeconds);
      setSecondsLeft(resetSeconds);
      setCelebration(null);
      hasCompletedRef.current = false;
      endTimeRef.current = Date.now() + resetSeconds * 1000;
      setIsRunning(true);
      return;
    }

    setCelebration(null);
    hasCompletedRef.current = false;
    endTimeRef.current = Date.now() + secondsLeft * 1000;
    setIsRunning(true);
  };

  const handleReset = () => {
    playSoftClick();
    setIsRunning(false);
    endTimeRef.current = null;
    hasCompletedRef.current = false;
    setCelebration(null);
    const resetSeconds = totalSecondsForMode(mode);
    setSessionTotalSeconds(resetSeconds);
    setSecondsLeft(resetSeconds);
  };

  const handleSoundChange = (sound: SoundKey) => {
    setStudyData((prev) => ({
      ...prev,
      settings: { ...prev.settings, sound },
    }));
  };

  const handleCustomTimeChange = (focusMinutes: number, breakMinutes: number) => {
    const safeFocus = clampMinutes(focusMinutes, 1, 120);
    const safeBreak = clampMinutes(breakMinutes, 1, 60);
    setStudyData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        preset: 'custom',
        customFocusMinutes: safeFocus,
        customBreakMinutes: safeBreak,
      },
    }));
    if (!isRunning) {
      const nextSeconds = (mode === 'focus' ? safeFocus : safeBreak) * 60;
      setSessionTotalSeconds(nextSeconds);
      setSecondsLeft(nextSeconds);
      setCelebration(null);
      hasCompletedRef.current = false;
    }
  };

  const handleDeleteLog = (id: string) => {
    setStudyData((prev) => ({
      ...prev,
      logs: prev.logs.filter((entry) => entry.id !== id),
    }));
  };

  const handleClearAllLogs = () => {
    setStudyData((prev) => ({
      ...prev,
      logs: [],
      totalXp: 0,
    }));
  };

  const levelInfo = useMemo(() => calculateLevelInfo(studyData.totalXp), [studyData.totalXp]);
  const progressPercent = useMemo(() => {
    if (sessionTotalSeconds <= 0) return 0;
    return Math.min(
      100,
      Math.max(0, ((sessionTotalSeconds - secondsLeft) / sessionTotalSeconds) * 100),
    );
  }, [sessionTotalSeconds, secondsLeft]);

  const mascotMood: MascotMood = celebration
    ? 'celebrating'
    : mode === 'break'
      ? 'resting'
      : 'studying';

  const mascotCaption = useMemo(() => {
    if (celebration?.type === 'focus_done') {
      return celebration.leveledUpTo
        ? `เย้! อัปเป็น Lv.${celebration.leveledUpTo} แล้ว เก่งมากๆ เลย!`
        : `เก่งมาก! อ่าน "${celebration.subject}" ครบแล้ว รับ +${celebration.xpEarned} XP`;
    }
    if (celebration?.type === 'break_done') {
      return 'พักผ่อนเต็มอิ่มแล้ว พร้อมกลับไปลุยต่อกันเลยนะ';
    }
    if (mode === 'break') {
      return isRunning
        ? 'จิบน้ำอุ่น ยืดเส้นยืดสายให้สบายตัวนะ'
        : 'ถึงเวลาพักสายตาแล้ว น้องแมวชงชารออยู่';
    }
    return isRunning
      ? subject.trim()
        ? `กำลังตั้งใจอ่าน "${subject.trim()}" ไปด้วยกัน...`
        : 'กำลังตั้งใจจดจ่ออยู่เลย ค่อยๆ ไปทีละหน้า'
      : 'พร้อมเริ่มอ่านหนังสือไปด้วยกันเมื่อไร กดเริ่มได้เลย';
  }, [celebration, mode, isRunning, subject]);

  const accentBg = mode === 'focus' ? 'bg-[var(--color-focus)] hover:bg-[var(--color-focus-hover)]' : 'bg-[var(--color-break)] hover:bg-[var(--color-break-hover)]';
  const accentBar = mode === 'focus' ? 'bg-[var(--color-focus)]' : 'bg-[var(--color-break)]';
  const accentTrack = mode === 'focus' ? 'bg-[var(--color-focus-soft)]' : 'bg-[var(--color-break-soft)]';

  return (
    <div className="min-h-svh flex flex-col">
      {/* Clean 1-row Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--color-paper)]/90 backdrop-blur-md border-b border-[var(--color-line)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setMobileTab('timer')}
            className="font-display text-xl font-semibold tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            NekoStudy
          </button>

          <nav aria-label="เมนูหลัก" className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--color-ink-muted)]">
            <span className="text-[var(--color-ink)] tabular-nums whitespace-nowrap shrink-0">
              Lv. {levelInfo.level} · {levelInfo.title}
            </span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {studyData.totalXp} XP
            </span>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (studyData.settings.sound === 'mute') {
                  handleSoundChange('bell');
                  playGentleSound('bell');
                } else {
                  handleSoundChange('mute');
                }
              }}
              aria-label={studyData.settings.sound === 'mute' ? 'เปิดเสียงแจ้งเตือน' : 'ปิดเสียงแจ้งเตือน'}
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] transition-colors cursor-pointer"
            >
              {studyData.settings.sound === 'mute' ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setDesktopSettingsOpen(true)}
              className="hidden md:inline-flex items-center gap-2 min-h-[38px] px-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-line)] text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              ตั้งค่าเสียงและเวลา
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-24 md:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.88fr)] gap-6 lg:gap-8 items-start">
          {/* Primary Focus Timer Card */}
          <section
            aria-label="นาฬิกาจับเวลาอ่านหนังสือ"
            className={`${mobileTab === 'timer' ? 'block' : 'hidden'} md:block bg-[var(--color-surface)] rounded-3xl border border-[var(--color-line)] p-5 sm:p-8`}
          >
            {/* Mode Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div
                role="tablist"
                aria-label="โหมดจับเวลา"
                className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--color-surface-soft)] w-full sm:w-auto"
              >
                <button
                  role="tab"
                  type="button"
                  aria-selected={mode === 'focus'}
                  onClick={() => switchMode('focus')}
                  className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'focus'
                      ? 'bg-[var(--color-surface)] text-[var(--color-focus)] shadow-xs'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  อ่านหนังสือ
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={mode === 'break'}
                  onClick={() => switchMode('break')}
                  className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'break'
                      ? 'bg-[var(--color-surface)] text-[var(--color-break)] shadow-xs'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <Coffee className="w-4 h-4" />
                  พักเบรก
                </button>
              </div>

              {/* Preset Selector */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
                {PRESET_OPTIONS.map((preset) => {
                  const selected = studyData.settings.preset === preset.key;
                  const label =
                    preset.key === 'custom'
                      ? `${studyData.settings.customFocusMinutes}/${studyData.settings.customBreakMinutes}`
                      : preset.label;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleSelectPreset(preset.key)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        selected
                          ? mode === 'focus'
                            ? 'bg-[var(--color-focus-soft)] text-[var(--color-focus)]'
                            : 'bg-[var(--color-break-soft)] text-[var(--color-break)]'
                          : 'bg-[var(--color-surface-soft)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {preset.key === 'custom' ? `ปรับเอง ${label}` : label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subject / Goal Input */}
            <div className="mb-4">
              <label htmlFor="subject-input" className="sr-only">
                ชื่อวิชาหรือเป้าหมายที่ต้องการอ่าน
              </label>
              <div className="relative flex items-center">
                <input
                  id="subject-input"
                  type="text"
                  maxLength={60}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="วันนี้จะอ่านวิชาอะไร หรือเป้าหมายรอบนี้..."
                  className="w-full min-h-[48px] pl-4 pr-11 rounded-2xl bg-[var(--color-surface-soft)] text-sm sm:text-base text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-line)]"
                />
                {subject && (
                  <button
                    type="button"
                    onClick={() => setSubject('')}
                    aria-label="ล้างชื่อวิชา"
                    className="absolute right-1.5 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {!subject && (
                <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {DEFAULT_SUBJECT_SUGGESTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSubject(item)}
                      className="min-h-[32px] px-2.5 rounded-lg text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      + {item}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cozy Cat Mascot Stage */}
            <div className="my-4 sm:my-5 flex flex-col items-center">
              <CatMascot mood={mascotMood} isRunning={isRunning} caption={mascotCaption} />
            </div>

            {/* Celebration Notice (Inline, non-blocking) */}
            {celebration && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 rounded-2xl bg-[var(--color-honey-soft)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-gentle-in"
              >
                <div className="flex items-center gap-2.5">
                  {celebration.type === 'focus_done' ? (
                    <Star className="w-5 h-5 shrink-0 fill-[var(--color-honey-bar)] text-[var(--color-honey-bar)]" />
                  ) : (
                    <Coffee className="w-5 h-5 shrink-0 text-[var(--color-break)]" />
                  )}
                  <div className="text-sm text-[var(--color-ink)]">
                    {celebration.type === 'focus_done' ? (
                      <p>
                        <strong className="font-semibold">จบรอบแล้ว +{celebration.xpEarned} XP</strong>
                        {celebration.leveledUpTo ? ` · อัปเลเวลเป็น Lv. ${celebration.leveledUpTo}` : ''}
                      </p>
                    ) : (
                      <p>
                        <strong className="font-semibold">หมดเวลาพักแล้ว</strong> พร้อมเริ่มรอบต่อไปได้เสมอ
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode(celebration.type === 'focus_done' ? 'break' : 'focus')}
                  className="min-h-[40px] px-4 rounded-xl bg-[var(--color-ink)] text-white text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {celebration.type === 'focus_done'
                    ? `ไปพักเบรก (${activePreset.breakMinutes} นาที)`
                    : `เริ่มอ่านต่อ (${activePreset.focusMinutes} นาที)`}
                </button>
              </div>
            )}

            {/* Giant Countdown Display & Progress Bar */}
            <div className="flex flex-col items-center">
              <div
                aria-live="off"
                className="font-display text-7xl sm:text-8xl font-semibold tracking-tight text-[var(--color-ink)] tabular-nums leading-none"
              >
                {formatTimeClock(secondsLeft)}
              </div>

              <div className="mt-5 w-full max-w-md">
                <div
                  role="progressbar"
                  aria-valuenow={Math.round(progressPercent)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="ความคืบหน้าของรอบปัจจุบัน"
                  className={`h-3 w-full rounded-full ${accentTrack} overflow-hidden`}
                >
                  <div
                    className={`h-full rounded-full ${accentBar} transition-all duration-300`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-[var(--color-ink-muted)] tabular-nums">
                  <span>{mode === 'focus' ? 'เป้าหมายโฟกัส' : 'เวลาพักสบายๆ'}</span>
                  <span>
                    {Math.round(progressPercent)}% · {Math.round(sessionTotalSeconds / 60)} นาที
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Controls (Start / Pause / Reset) */}
            <div className="mt-7 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleToggleStartPause}
                className={`min-h-[54px] px-8 sm:px-10 rounded-2xl text-white text-base font-semibold inline-flex items-center justify-center gap-2.5 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap ${accentBg}`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-5 h-5 fill-current" />
                    พักชั่วคราว
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-current" />
                    {secondsLeft <= 0
                      ? mode === 'focus'
                        ? 'เริ่มรอบใหม่'
                        : 'พักอีกรอบ'
                      : mode === 'focus'
                        ? 'เริ่มอ่าน'
                        : 'เริ่มพัก'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="รีเซ็ตเวลา"
                className="min-h-[54px] min-w-[54px] px-4 rounded-2xl bg-[var(--color-surface-soft)] text-[var(--color-ink)] hover:bg-[var(--color-line)] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-5 h-5" />
                <span className="hidden sm:inline">เริ่มใหม่</span>
              </button>
            </div>
          </section>

          {/* Right Column: XP + Study Log (always visible on desktop, tab on mobile) */}
          <div className={`${mobileTab === 'history' ? 'block' : 'hidden'} md:block`}>
            <StudyLogPanel
              levelInfo={levelInfo}
              totalXp={studyData.totalXp}
              logs={studyData.logs}
              onDeleteLog={handleDeleteLog}
              onClearAllLogs={handleClearAllLogs}
            />
          </div>

          {/* Mobile Settings Tab */}
          <section
            aria-label="ตั้งค่าเสียงและเวลา"
            className={`${mobileTab === 'settings' ? 'block' : 'hidden'} md:hidden bg-[var(--color-surface)] rounded-3xl border border-[var(--color-line)] p-5`}
          >
            <h2 className="text-base font-semibold text-[var(--color-ink)] mb-4">
              ตั้งค่าเสียงและเวลา
            </h2>
            <SettingsPanel
              sound={studyData.settings.sound}
              customFocusMinutes={studyData.settings.customFocusMinutes}
              customBreakMinutes={studyData.settings.customBreakMinutes}
              onSoundChange={handleSoundChange}
              onCustomTimeChange={handleCustomTimeChange}
              onApplyCustomAndSwitch={() => {
                playSoftClick();
                setMobileTab('timer');
              }}
            />
          </section>
        </div>
      </main>

      {/* Desktop Settings Modal */}
      {desktopSettingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ตั้งค่าเสียงและเวลา"
          className="hidden md:flex fixed inset-0 z-50 items-center justify-center bg-[var(--color-ink)]/30 backdrop-blur-xs p-4"
          onClick={() => setDesktopSettingsOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-[var(--color-surface)] border border-[var(--color-line)] p-6 shadow-xl animate-gentle-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">
                ตั้งค่าเสียงและเวลา
              </h2>
              <button
                type="button"
                aria-label="ปิดหน้าต่างตั้งค่า"
                onClick={() => setDesktopSettingsOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <SettingsPanel
              sound={studyData.settings.sound}
              customFocusMinutes={studyData.settings.customFocusMinutes}
              customBreakMinutes={studyData.settings.customBreakMinutes}
              onSoundChange={handleSoundChange}
              onCustomTimeChange={handleCustomTimeChange}
              onApplyCustomAndSwitch={() => {
                playSoftClick();
                setDesktopSettingsOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Mobile Bottom Thumb Navigation Bar (compact h-16, well under 15% viewport height) */}
      <nav
        aria-label="แถบนำทางด้านล่าง"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--color-surface)]/95 backdrop-blur-md border-t border-[var(--color-line)] pb-safe"
      >
        <div className="grid grid-cols-3 h-15">
          <button
            type="button"
            onClick={() => setMobileTab('timer')}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              mobileTab === 'timer'
                ? mode === 'focus'
                  ? 'text-[var(--color-focus)]'
                  : 'text-[var(--color-break)]'
                : 'text-[var(--color-ink-muted)]'
            }`}
          >
            <Clock className="w-5 h-5" strokeWidth={mobileTab === 'timer' ? 2.4 : 1.8} />
            <span className="text-[11px] font-medium">จับเวลา</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('history')}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              mobileTab === 'history' ? 'text-[var(--color-honey)]' : 'text-[var(--color-ink-muted)]'
            }`}
          >
            <History className="w-5 h-5" strokeWidth={mobileTab === 'history' ? 2.4 : 1.8} />
            <span className="text-[11px] font-medium">
              ประวัติ{studyData.logs.length > 0 ? ` (${studyData.logs.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('settings')}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              mobileTab === 'settings' ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)]'
            }`}
          >
            <SlidersHorizontal
              className="w-5 h-5"
              strokeWidth={mobileTab === 'settings' ? 2.4 : 1.8}
            />
            <span className="text-[11px] font-medium">ตั้งค่า</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
