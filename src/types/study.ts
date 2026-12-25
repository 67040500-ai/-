export type TimerMode = 'focus' | 'break';

export type PresetKey = '25_5' | '50_10' | '15_3' | 'custom';

export type SoundKey = 'bell' | 'piano' | 'breeze' | 'mute';

export type MobileTab = 'timer' | 'history' | 'settings';

export type MascotMood = 'studying' | 'resting' | 'celebrating';

export interface PresetOption {
  key: PresetKey;
  label: string;
  focusMinutes: number;
  breakMinutes: number;
  subtitle: string;
}

export interface StudyLogEntry {
  id: string;
  subject: string;
  durationMinutes: number;
  xpEarned: number;
  completedAt: string;
  presetLabel: string;
}

export interface StudySettings {
  preset: PresetKey;
  customFocusMinutes: number;
  customBreakMinutes: number;
  sound: SoundKey;
  lastSubject: string;
}

export interface PersistedStudyData {
  totalXp: number;
  logs: StudyLogEntry[];
  settings: StudySettings;
}

export interface LevelInfo {
  level: number;
  title: string;
  currentXp: number;
  xpForNextLevel: number;
  progressPercent: number;
}
