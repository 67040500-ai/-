import { useState } from 'react';
import { BookOpen, Star, Trash2 } from 'lucide-react';
import type { LevelInfo, StudyLogEntry } from '../types/study';
import {
  calculateStreakDays,
  formatThaiShortDate,
  formatThaiTime,
  isSameLocalDay,
} from '../lib/storage';

interface StudyLogPanelProps {
  levelInfo: LevelInfo;
  totalXp: number;
  logs: StudyLogEntry[];
  onDeleteLog: (id: string) => void;
  onClearAllLogs: () => void;
}

export function StudyLogPanel({
  levelInfo,
  totalXp,
  logs,
  onDeleteLog,
  onClearAllLogs,
}: StudyLogPanelProps) {
  const [filter, setFilter] = useState<'today' | 'all'>('today');
  const [confirmClear, setConfirmClear] = useState(false);

  const todayLogs = logs.filter((entry) => isSameLocalDay(entry.completedAt));
  const todayMinutes = todayLogs.reduce((sum, entry) => sum + entry.durationMinutes, 0);
  const streakDays = calculateStreakDays(logs);

  const visibleLogs = filter === 'today' ? todayLogs : logs;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Level & XP Card */}
      <section
        aria-label="ระดับและคะแนนสะสม"
        className="bg-[var(--color-surface)] rounded-3xl border border-[var(--color-line)] p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--color-ink-muted)]">เลเวลปัจจุบัน</p>
            <div className="mt-1 flex items-baseline gap-2.5 flex-wrap">
              <span className="font-display text-3xl font-semibold text-[var(--color-ink)] tabular-nums leading-none">
                Lv. {levelInfo.level}
              </span>
              <span className="text-sm font-medium text-[var(--color-ink)] truncate">
                {levelInfo.title}
              </span>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-1.5 text-[var(--color-honey)] pt-1">
            <Star className="w-5 h-5 fill-[var(--color-honey-bar)] text-[var(--color-honey-bar)]" />
            <span className="font-display text-lg font-semibold tabular-nums leading-none">
              {totalXp}
            </span>
            <span className="text-xs font-medium text-[var(--color-ink-muted)]">XP</span>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)] mb-2 tabular-nums">
            <span>ความคืบหน้าสู่ Lv. {levelInfo.level + 1}</span>
            <span className="font-medium text-[var(--color-ink)]">
              {levelInfo.currentXp} / {levelInfo.xpForNextLevel} XP
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={levelInfo.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="แถบประสบการณ์ XP"
            className="h-3 w-full rounded-full bg-[var(--color-honey-soft)] overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[var(--color-honey-bar)] transition-all duration-500"
              style={{ width: `${Math.max(0, levelInfo.progressPercent)}%` }}
            />
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[var(--color-line)] flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--color-ink-muted)] tabular-nums">
          <span>
            วันนี้ <strong className="font-semibold text-[var(--color-ink)]">{todayLogs.length}</strong> รอบ
          </span>
          <span aria-hidden="true">·</span>
          <span>
            รวม <strong className="font-semibold text-[var(--color-ink)]">{todayMinutes}</strong> นาที
          </span>
          <span aria-hidden="true">·</span>
          <span>
            ต่อเนื่อง <strong className="font-semibold text-[var(--color-ink)]">{streakDays}</strong> วัน
          </span>
        </div>
      </section>

      {/* Study Log Card */}
      <section
        aria-label="ประวัติการอ่านหนังสือ"
        className="bg-[var(--color-surface)] rounded-3xl border border-[var(--color-line)] p-5 sm:p-6 flex flex-col"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-semibold text-[var(--color-ink)] whitespace-nowrap">
            บันทึกการอ่าน
          </h2>

          <div
            role="tablist"
            aria-label="กรองประวัติการอ่าน"
            className="inline-flex items-center p-1 rounded-xl bg-[var(--color-surface-soft)]"
          >
            <button
              role="tab"
              type="button"
              aria-selected={filter === 'today'}
              onClick={() => setFilter('today')}
              className={`min-h-[32px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'today'
                  ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              วันนี้ ({todayLogs.length})
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`min-h-[32px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              ทั้งหมด ({logs.length})
            </button>
          </div>
        </div>

        {visibleLogs.length === 0 ? (
          <div className="py-10 px-4 text-center flex flex-col items-center justify-center gap-2">
            <BookOpen className="w-8 h-8 text-[var(--color-ink-muted)] opacity-55" strokeWidth={1.6} />
            <p className="text-sm font-medium text-[var(--color-ink)]">
              {filter === 'today' ? 'ยังไม่มีรายการอ่านวันนี้' : 'ยังไม่มีประวัติการอ่าน'}
            </p>
            <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed max-w-[240px]">
              เมื่ออ่านครบ 1 รอบ ระบบจะบันทึกวิชาและเพิ่ม XP ให้อัตโนมัติ
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-line)] max-h-[360px] overflow-y-auto -mx-2 px-2">
            {visibleLogs.map((entry) => (
              <li
                key={entry.id}
                className="group py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--color-ink)] truncate">
                    {entry.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] flex items-center gap-1.5 tabular-nums flex-wrap">
                    <span>{formatThaiShortDate(entry.completedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatThaiTime(entry.completedAt)} น.</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.durationMinutes} นาที</span>
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-1.5">
                  <span className="font-display text-sm font-semibold text-[var(--color-honey)] tabular-nums whitespace-nowrap">
                    +{entry.xpEarned} XP
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteLog(entry.id)}
                    aria-label={`ลบรายการ ${entry.subject}`}
                    className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-focus)] hover:bg-[var(--color-focus-soft)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {logs.length > 0 && (
          <div className="mt-3 pt-3 border-t border-[var(--color-line)] flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--color-ink-muted)]">
              บันทึกอัตโนมัติในเบราว์เซอร์
            </span>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[36px] px-2.5 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-focus)] hover:bg-[var(--color-focus-soft)] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                ล้างประวัติ
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllLogs();
                    setConfirmClear(false);
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-[var(--color-focus)] text-white font-medium hover:bg-[var(--color-focus-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ยืนยันลบ
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[36px] px-2.5 rounded-lg bg-[var(--color-surface-soft)] text-[var(--color-ink)] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ยกเลิก
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
