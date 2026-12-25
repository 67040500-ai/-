import type { LevelInfo, PersistedStudyData, PresetOption, StudyLogEntry } from '../types/study';

export const STORAGE_KEY = 'nekostudy_cozy_data_v1';
export const XP_PER_LEVEL = 100;

export const PRESET_OPTIONS: PresetOption[] = [
  { key: '25_5', label: '25 / 5', focusMinutes: 25, breakMinutes: 5, subtitle: 'มาตรฐาน' },
  { key: '50_10', label: '50 / 10', focusMinutes: 50, breakMinutes: 10, subtitle: 'โฟกัสยาว' },
  { key: '15_3', label: '15 / 3', focusMinutes: 15, breakMinutes: 3, subtitle: 'ทบทวนไว' },
  { key: 'custom', label: 'กำหนดเอง', focusMinutes: 30, breakMinutes: 5, subtitle: 'ปรับเวลา' },
];

export const DEFAULT_SUBJECT_SUGGESTIONS = [
  'คณิตศาสตร์',
  'ภาษาอังกฤษ',
  'วิทยาศาสตร์',
  'สรุปเลกเชอร์',
  'อ่านหนังสือทั่วไป',
];

export const DEFAULT_STUDY_DATA: PersistedStudyData = {
  totalXp: 0,
  logs: [],
  settings: {
    preset: '25_5',
    customFocusMinutes: 30,
    customBreakMinutes: 5,
    sound: 'bell',
    lastSubject: '',
  },
};

export function clampMinutes(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function loadStudyData(): PersistedStudyData {
  if (typeof window === 'undefined') return DEFAULT_STUDY_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STUDY_DATA;
    const parsed = JSON.parse(raw) as Partial<PersistedStudyData>;
    const logs = Array.isArray(parsed.logs)
      ? parsed.logs.filter(
          (entry): entry is StudyLogEntry =>
            Boolean(entry) &&
            typeof entry.id === 'string' &&
            typeof entry.subject === 'string' &&
            typeof entry.durationMinutes === 'number' &&
            typeof entry.xpEarned === 'number' &&
            typeof entry.completedAt === 'string',
        )
      : [];

    const soundVal = parsed.settings?.sound;
    const validSound =
      soundVal === 'bell' || soundVal === 'piano' || soundVal === 'breeze' || soundVal === 'mute'
        ? soundVal
        : 'bell';

    const presetVal = parsed.settings?.preset;
    const validPreset =
      presetVal === '25_5' || presetVal === '50_10' || presetVal === '15_3' || presetVal === 'custom'
        ? presetVal
        : '25_5';

    return {
      totalXp: typeof parsed.totalXp === 'number' && parsed.totalXp >= 0 ? Math.floor(parsed.totalXp) : 0,
      logs,
      settings: {
        preset: validPreset,
        customFocusMinutes: clampMinutes(parsed.settings?.customFocusMinutes ?? 30, 1, 120),
        customBreakMinutes: clampMinutes(parsed.settings?.customBreakMinutes ?? 5, 1, 60),
        sound: validSound,
        lastSubject: typeof parsed.settings?.lastSubject === 'string' ? parsed.settings.lastSubject.slice(0, 60) : '',
      },
    };
  } catch {
    return DEFAULT_STUDY_DATA;
  }
}

export function saveStudyData(data: PersistedStudyData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private mode restrictions gracefully
  }
}

export function getLevelTitle(level: number): string {
  if (level <= 1) return 'ลูกแมวเริ่มฝึก';
  if (level === 2) return 'ลูกแมวขยัน';
  if (level === 3) return 'แมวแว่นนักอ่าน';
  if (level === 4) return 'แมวชาเขียวมีสมาธิ';
  if (level === 5) return 'แมวเซียนจดสรุป';
  if (level === 6) return 'แมวผู้รอบรู้';
  return 'ปรมาจารย์เนโกะ';
}

export function calculateLevelInfo(totalXp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const currentXp = safeXp % XP_PER_LEVEL;
  const progressPercent = Math.min(100, Math.round((currentXp / XP_PER_LEVEL) * 100));

  return {
    level,
    title: getLevelTitle(level),
    currentXp,
    xpForNextLevel: XP_PER_LEVEL,
    progressPercent,
  };
}

export function calculateXpForSession(durationMinutes: number): number {
  return Math.max(5, Math.round(durationMinutes * 2));
}

export function getLocalDateKey(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSameLocalDay(isoString: string, reference: Date = new Date()): boolean {
  return getLocalDateKey(isoString) === getLocalDateKey(reference);
}

export function calculateStreakDays(logs: StudyLogEntry[]): number {
  if (logs.length === 0) return 0;
  const uniqueDays = new Set(logs.map((entry) => getLocalDateKey(entry.completedAt)));
  const cursor = new Date();
  const todayKey = getLocalDateKey(cursor);

  if (!uniqueDays.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!uniqueDays.has(getLocalDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (uniqueDays.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function formatTimeClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatThaiTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatThaiShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (isSameLocalDay(isoString)) {
    return 'วันนี้';
  }
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (getLocalDateKey(isoString) === getLocalDateKey(yesterday)) {
    return 'เมื่อวาน';
  }
  return date.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
  });
}
