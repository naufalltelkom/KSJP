import { useEffect, useState } from 'react';

const CLOCK_TICKS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

const SPLASH_LETTERS = [
  { ch: 'K', x: 56, offset: 'translate(-28px, 16px) rotate(-14deg)', delay: '160ms' },
  { ch: 'S', x: 78, offset: 'translate(-10px, 24px) rotate(10deg)', delay: '210ms' },
  { ch: 'J', x: 99, offset: 'translate(10px, 24px) rotate(-10deg)', delay: '260ms' },
  { ch: 'P', x: 120, offset: 'translate(28px, 16px) rotate(14deg)', delay: '310ms' },
];

/**
 * Splash & Logo Assembly Animation matching the official Coastal Midnight KSJP icon
 * (#061222 / #123249 + Warm Amber #F59E0B + pastel ice-blue #C8DCF0 rim).
 */
export default function KsjpSplashOverlay({
  visible,
  status = 'loading', // 'loading' | 'done' | 'error'
  loadingLabel = 'Menghubungkan ke Portal...',
  doneLabel = 'Sesi Terverifikasi',
  onComplete,
}) {
  const [assembled, setAssembled] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) {
      setAssembled(false);
      setProgress(0);
      return undefined;
    }

    const assembleTimer = setTimeout(() => setAssembled(true), 80);
    return () => clearTimeout(assembleTimer);
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;

    let rafId;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;

      if (status === 'error') {
        return;
      }

      if (status === 'done') {
        setProgress((prev) => {
          const next = prev + Math.max(2, (100 - prev) * 0.22);
          if (next >= 99.5) {
            return 100;
          }
          rafId = requestAnimationFrame(tick);
          return Math.round(next);
        });
        return;
      }

      const targetWhileLoading = Math.min(88, Math.round(88 * (1 - Math.exp(-elapsed / 650))));
      setProgress((prev) => Math.max(prev, targetWhileLoading));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [visible, status]);

  useEffect(() => {
    if (!visible || status !== 'done' || progress < 100) return undefined;
    const doneTimer = setTimeout(() => {
      if (onComplete) onComplete();
    }, 360);
    return () => clearTimeout(doneTimer);
  }, [visible, status, progress, onComplete]);

  if (!visible) return null;

  const isCompleted = status === 'done' && progress >= 100;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#061222] text-white flex flex-col items-center justify-center px-6 overflow-hidden select-none"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(45,91,117,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,91,117,0.12) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
      }}
    >
      {/* Blueprint geometric guide rings */}
      <div
        className={`pointer-events-none absolute w-72 h-72 rounded-full border border-dashed border-[#2D5B75]/45 transition-all duration-1000 ${
          assembled ? 'scale-100 opacity-35' : 'scale-125 opacity-70'
        }`}
      />
      <div
        className={`pointer-events-none absolute w-96 h-96 rounded-full border border-[#2D5B75]/25 transition-all duration-1000 ${
          assembled ? 'scale-95 opacity-20' : 'scale-110 opacity-45'
        }`}
      />

      {/* Exact Official Coastal Midnight KSJP App Icon Assembly */}
      <div className="relative flex flex-col items-center">
        <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            className="w-full h-full overflow-visible drop-shadow-[0_22px_48px_rgba(0,0,0,0.55)]"
          >
            <defs>
              <clipPath id="ksjpOfficialInnerClip">
                <rect x="16" y="16" width="148" height="148" rx="33" />
              </clipPath>
            </defs>

            {/* 1. Outer Ice-Blue Frame + Diagonal Coastal Navy Rounded-Square Base */}
            <g
              style={{
                transformOrigin: '90px 90px',
                transform: assembled ? 'translate(0px, 0px) scale(1)' : 'translate(0px, 16px) scale(0.78)',
                opacity: assembled ? 1 : 0.25,
                transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 550ms ease',
              }}
            >
              {/* Soft Pastel Ice-Blue Rim (#C8DCF0) matching official app icon */}
              <rect x="11" y="11" width="158" height="158" rx="38" fill="#C8DCF0" />

              <g clipPath="url(#ksjpOfficialInnerClip)">
                {/* Upper-left Coastal Navy base */}
                <rect x="16" y="16" width="148" height="148" fill="#153751" />
                {/* Diagonal lower-right deeper midnight half */}
                <polygon points="154,16 164,16 164,164 16,164 16,144" fill="#0B1F34" />
                {/* Soft 45-degree cast shadow behind emblem toward bottom-right */}
                <polygon
                  points="132,48 164,80 164,164 78,164 46,118 68,62"
                  fill="#061222"
                  opacity="0.45"
                />
              </g>
            </g>

            {/* 2. White Calendar Body + Single Left Pill Pin + Warm Amber Checkmark Grid */}
            <g
              style={{
                transformOrigin: '94px 76px',
                transform: assembled
                  ? 'translate(0px, 0px) rotate(0deg)'
                  : 'translate(-44px, -42px) rotate(-12deg)',
                opacity: assembled ? 1 : 0.12,
                transition: 'transform 760ms cubic-bezier(0.22, 1, 0.36, 1) 70ms, opacity 550ms ease',
              }}
            >
              {/* Calendar Main Body */}
              <rect
                x="61"
                y="47"
                width="65"
                height="57"
                rx="11"
                fill="#FFFFFF"
                stroke="#061222"
                strokeWidth="3.8"
              />
              {/* Single Top-Left Calendar Binding Pin (exact match to official icon) */}
              <rect
                x="72"
                y="38"
                width="8"
                height="16"
                rx="4"
                fill="#FFFFFF"
                stroke="#061222"
                strokeWidth="3.2"
              />

              {/* 4x3 Rounded Grid Squares (#123249) + Warm Amber Checkmark Slot */}
              {/* Row 1 */}
              <rect x="73" y="61" width="8.5" height="8.5" rx="2" fill="#153751" />
              <rect x="85" y="61" width="8.5" height="8.5" rx="2" fill="#153751" />
              <rect x="97" y="61" width="8.5" height="8.5" rx="2" fill="#153751" />
              <rect x="109" y="61" width="8.5" height="8.5" rx="2" fill="#153751" />

              {/* Row 2 */}
              <rect x="73" y="72.5" width="8.5" height="8.5" rx="2" fill="#153751" />
              <rect x="85" y="72.5" width="8.5" height="8.5" rx="2" fill="#153751" />
              {/* Highlighted Warm Amber Slot with Crisp White Checkmark */}
              <rect x="97" y="72.5" width="9" height="9" rx="2.2" fill="#F59E0B" />
              <path
                d="M99.3 77.2l1.6 1.7 3.2-3.4"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="109" y="72.5" width="8.5" height="8.5" rx="2" fill="#153751" />

              {/* Row 3 (left columns visible above book) */}
              <rect x="73" y="84" width="8.5" height="8.5" rx="2" fill="#153751" />
              <rect x="85" y="84" width="8.5" height="8.5" rx="2" fill="#153751" />
            </g>

            {/* 3. Open Sweeping Book at Base of Calendar */}
            <g
              style={{
                transformOrigin: '94px 105px',
                transform: assembled ? 'translate(0px, 0px) scale(1)' : 'translate(22px, 46px) scale(0.76)',
                opacity: assembled ? 1 : 0.12,
                transition: 'transform 780ms cubic-bezier(0.22, 1, 0.36, 1) 170ms, opacity 550ms ease',
              }}
            >
              {/* Back sweeping page curve */}
              <path
                d="M91 105 C103 94, 118 90, 134 92 L127 104 C115 102, 102 104, 91 108 Z"
                fill="#FFFFFF"
                stroke="#061222"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Front main open left+right pages */}
              <path
                d="M57 107 C68 103, 80 104, 89 111 C99 102, 115 99, 132 102 L127 110 C112 107, 99 109, 89 115 C79 110, 68 109, 57 111 Z"
                fill="#FFFFFF"
                stroke="#061222"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Clean outer book spine cradle line */}
              <path
                d="M54 111 C68 111, 79 112, 89 117 C99 112, 114 111, 132 111"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
            </g>

            {/* 4. Analog Clock Dial (Bottom Left overlapping Calendar) with 12 Ticks */}
            <g
              style={{
                transformOrigin: '56px 88px',
                transform: assembled
                  ? 'translate(0px, 0px) rotate(0deg) scale(1)'
                  : 'translate(-58px, 16px) rotate(-28deg) scale(0.84)',
                opacity: assembled ? 1 : 0.12,
                transition: 'transform 820ms cubic-bezier(0.22, 1, 0.36, 1) 120ms, opacity 550ms ease',
              }}
            >
              <circle cx="56" cy="88" r="20.5" fill="#FFFFFF" stroke="#061222" strokeWidth="4" />
              {CLOCK_TICKS.map((deg) => (
                <line
                  key={deg}
                  x1="56"
                  y1="71.5"
                  x2="56"
                  y2="74"
                  stroke="#061222"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  transform={`rotate(${deg} 56 88)`}
                />
              ))}
              <circle cx="56" cy="88" r="2.3" fill="#061222" />
              <path
                d="M56 76 V88 L64.5 82.8"
                stroke="#061222"
                strokeWidth="2.7"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* 5. Tilted Ringing Warm Amber Bell (Top Right) with White Specular & Double Sound Waves */}
            <g
              style={{
                transformOrigin: '122px 46px',
                transform: assembled
                  ? 'translate(0px, 0px) rotate(0deg) scale(1)'
                  : 'translate(54px, -44px) rotate(24deg) scale(0.8)',
                opacity: assembled ? 1 : 0.12,
                transition: 'transform 820ms cubic-bezier(0.22, 1, 0.36, 1) 150ms, opacity 550ms ease',
              }}
            >
              <g transform="rotate(24 122 46)">
                {/* Clapper ball */}
                <circle cx="122" cy="58.5" r="3.6" fill="#F59E0B" stroke="#061222" strokeWidth="2.4" />
                {/* Bell knob */}
                <circle cx="122" cy="31" r="2.6" fill="#F59E0B" stroke="#061222" strokeWidth="2.4" />
                {/* Bell Dome */}
                <path
                  d="M122 32.5c-6.8 0-11.8 4.9-12.4 11.4l-1.5 8.8c-.4 1.7.8 3.2 2.5 3.2h22.8c1.7 0 2.9-1.5 2.5-3.2l-1.5-8.8c-.6-6.5-5.6-11.4-12.4-11.4Z"
                  fill="#F59E0B"
                  stroke="#061222"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                {/* Glossy White Specular Reflection on Left Dome */}
                <path
                  d="M114.2 38.5c-1.8 1.9-2.8 4.4-3.1 7.2"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
                {/* Double Curved Amber Sound Waves on Both Sides */}
                <path
                  d="M104 37.5c-2.6 2.3-4 5.6-4 9.1M100 34.5c-3.6 3.2-5.5 7.5-5.5 12.2M140 37.5c2.6 2.3 4 5.6 4 9.1M144 34.5c3.6 3.2 5.5 7.5 5.5 12.2"
                  stroke="#F59E0B"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* 6. Bold Geometric "KSJP" Wordmark Assembling INSIDE Bottom of Official Badge */}
            <g>
              {SPLASH_LETTERS.map((item) => (
                <text
                  key={item.ch}
                  x={item.x}
                  y="148"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
                  fontWeight="800"
                  fontSize="26"
                  style={{
                    transformOrigin: `${item.x}px 140px`,
                    transform: assembled ? 'translate(0px, 0px) rotate(0deg)' : item.offset,
                    opacity: assembled ? 1 : 0,
                    transition: `transform 760ms cubic-bezier(0.22, 1, 0.36, 1) ${item.delay}, opacity 500ms ease ${item.delay}`,
                  }}
                >
                  {item.ch}
                </text>
              ))}
            </g>
          </svg>
        </div>

        {/* Full Subtitle */}
        <p
          className="mt-4 text-xs sm:text-sm font-semibold tracking-wide text-[#EBF3F9]/90 text-center"
          style={{
            transform: assembled ? 'translateY(0)' : 'translateY(14px)',
            opacity: assembled ? 1 : 0,
            transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1) 400ms, opacity 500ms ease 400ms',
          }}
        >
          Kalender Siswa &amp; Jadwal Pelajaran
        </p>

        {/* 0% -> 100% Login Speed Percentage Bar with Warm Amber Highlight */}
        <div
          className="mt-8 w-64 sm:w-72 space-y-2.5"
          style={{
            transform: assembled ? 'translateY(0)' : 'translateY(16px)',
            opacity: assembled ? 1 : 0,
            transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1) 460ms, opacity 550ms ease 460ms',
          }}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#F59E0B] flex items-center gap-1.5">
              <span
                className={`material-symbols-outlined text-[15px] ${
                  isCompleted ? '' : 'animate-spin'
                }`}
              >
                {isCompleted ? 'check_circle' : 'progress_activity'}
              </span>
              {isCompleted ? doneLabel : loadingLabel}
            </span>
            <span className="font-mono font-extrabold text-[#F59E0B] tabular-nums">
              {progress}%
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-[#123249] border border-[#2D5B75] overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#FDE68A] transition-[width] duration-150 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
