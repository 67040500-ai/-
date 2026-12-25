import { useState } from 'react';
import { BookOpen, Coffee, Star } from 'lucide-react';
import type { MascotMood } from '../types/study';

interface CatMascotProps {
  mood: MascotMood;
  isRunning: boolean;
  caption: string;
}

const MASCOT_ASSETS: Record<MascotMood, { src: string; alt: string }> = {
  studying: {
    src: '/src/assets/images/cat_studying_1798194372799.jpg',
    alt: 'น้องแมวใส่แว่นกำลังตั้งใจอ่านหนังสืออยู่ที่โต๊ะไม้',
  },
  resting: {
    src: '/src/assets/images/cat_resting_1798194371649.jpg',
    alt: 'น้องแมวกำลังนั่งพักจิบชาอุ่นๆ บนเบาะนุ่ม',
  },
  celebrating: {
    src: '/src/assets/images/cat_celebrating_1798194372775.jpg',
    alt: 'น้องแมวชูมือดีใจพร้อมดาวและกระดาษโปรย',
  },
};

export function CatMascot({ mood, isRunning, caption }: CatMascotProps) {
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const asset = MASCOT_ASSETS[mood];
  const hasError = Boolean(failedUrls[asset.src]);

  const motionClass =
    mood === 'celebrating'
      ? 'animate-cozy-celebrate'
      : isRunning
        ? mood === 'studying'
          ? 'animate-cozy-study'
          : 'animate-cozy-float'
        : '';

  const FallbackIcon = mood === 'celebrating' ? Star : mood === 'resting' ? Coffee : BookOpen;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center w-48 h-48 sm:w-56 sm:h-56 md:w-60 md:h-60 select-none">
        {mood === 'celebrating' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
            <Star className="absolute top-3 left-6 w-5 h-5 text-[var(--color-honey-bar)] fill-[var(--color-honey-bar)] animate-confetti-pop" />
            <Star
              className="absolute top-5 right-6 w-4 h-4 text-[var(--color-focus)] fill-[var(--color-focus)] animate-confetti-pop"
              style={{ animationDelay: '0.2s' }}
            />
            <Star
              className="absolute top-12 left-2 w-3.5 h-3.5 text-[var(--color-break)] fill-[var(--color-break)] animate-confetti-pop"
              style={{ animationDelay: '0.35s' }}
            />
            <Star
              className="absolute top-14 right-3 w-4 h-4 text-[var(--color-honey-bar)] fill-[var(--color-honey-bar)] animate-confetti-pop"
              style={{ animationDelay: '0.5s' }}
            />
          </div>
        )}

        <div
          className={`w-full h-full flex items-center justify-center transition-transform duration-300 ${motionClass}`}
        >
          {hasError ? (
            <div className="w-40 h-40 rounded-full bg-[var(--color-surface-soft)] flex flex-col items-center justify-center gap-2 text-[var(--color-ink-muted)]">
              <FallbackIcon className="w-10 h-10" strokeWidth={1.75} />
              <span className="text-xs font-medium">NekoStudy</span>
            </div>
          ) : (
            <img
              key={asset.src}
              src={asset.src}
              alt={asset.alt}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedUrls((prev) => ({
                  ...prev,
                  [asset.src]: true,
                }))
              }
              className="w-full h-full object-contain mix-blend-multiply animate-gentle-in"
            />
          )}
        </div>
      </div>

      <p className="mt-1 text-sm text-[var(--color-ink-muted)] text-center leading-relaxed max-w-xs">
        {caption}
      </p>
    </div>
  );
}
