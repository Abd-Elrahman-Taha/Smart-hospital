import type { CSSProperties } from 'react'

interface EcgWaveformProps {
  bpm: number | null
  critical?: boolean
  height?: number
  className?: string
}

export function EcgWaveform({
  bpm,
  critical = false,
  height = 42,
  className = '',
}: EcgWaveformProps) {
  if (bpm === null) {
    return (
      <div
        className={`flex items-center justify-between rounded-lg border border-white/5 bg-black/30 px-3 py-2 ${className}`}
        style={{ height }}
      >
        <div className="h-[1px] flex-1 border-t border-dashed border-slate-600/60" />
        <span className="ml-3 font-mono text-[10px] tracking-widest text-slate-500 uppercase">
          No IoT Monitor
        </span>
      </div>
    )
  }

  // Higher BPM => faster cardiac sweep cycle
  const cycleSeconds = Math.max(0.85, Math.min(2.8, 180 / Math.max(bpm, 40)))
  const isAlert = critical || bpm > 100
  const strokeColor = isAlert ? '#F43F5E' : '#1FB8A6'
  const glowColor = isAlert ? 'rgba(244, 63, 94, 0.55)' : 'rgba(31, 184, 166, 0.45)'

  const d =
    'M 0 24 L 22 24 L 29 24 L 34 19 L 39 24 L 48 24 L 53 28 L 59 5 L 66 39 L 72 20 L 78 24 L 94 24 L 103 16 L 112 24 L 145 24 L 152 24 L 157 19 L 162 24 L 171 24 L 176 28 L 182 5 L 189 39 L 195 20 L 201 24 L 217 24 L 226 16 L 235 24 L 280 24'

  return (
    <div
      className={`relative overflow-hidden rounded-lg border bg-[#04080C]/80 px-2.5 ${
        isAlert ? 'border-rose-500/25' : 'border-emerald-400/15'
      } ${className}`}
      style={{ height }}
    >
      {/* Subtle clinical graph grid behind ECG */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />
      <svg
        viewBox="0 0 280 44"
        preserveAspectRatio="none"
        className="relative z-10 h-full w-full"
      >
        {/* Faint baseline ghost trace */}
        <path
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.16"
          strokeWidth="1.25"
        />
        {/* Animated luminous trace */}
        <path
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ecg-trace"
          style={
            {
              '--ecg-duration': `${cycleSeconds.toFixed(2)}s`,
              filter: `drop-shadow(0 0 5px ${glowColor})`,
            } as CSSProperties
          }
        />
      </svg>
    </div>
  )
}
