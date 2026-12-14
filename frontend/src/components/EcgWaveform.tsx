import type { CSSProperties } from 'react'
import { useTheme } from '../context/ThemeContext'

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
  const { isLight } = useTheme()

  if (bpm === null) {
    return (
      <div
        className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
          isLight
            ? 'border-slate-300/60 bg-[#FAF7F0]'
            : 'border-white/5 bg-black/30'
        } ${className}`}
        style={{ height }}
      >
        <div className="h-[1px] flex-1 border-t border-dashed border-slate-400/70" />
        <span className="ml-3 font-mono text-[10px] tracking-widest text-slate-500 uppercase">
          No IoT Monitor
        </span>
      </div>
    )
  }

  const cycleSeconds = Math.max(0.85, Math.min(2.8, 180 / Math.max(bpm, 40)))
  const isAlert = critical || bpm > 100
  const strokeColor = isAlert
    ? isLight
      ? '#C81E3E'
      : '#F43F5E'
    : isLight
      ? '#0D8A7B'
      : '#1FB8A6'
  const glowColor = isAlert
    ? isLight
      ? 'rgba(200, 30, 62, 0.32)'
      : 'rgba(244, 63, 94, 0.55)'
    : isLight
      ? 'rgba(13, 138, 123, 0.28)'
      : 'rgba(31, 184, 166, 0.45)'

  const d =
    'M 0 24 L 22 24 L 29 24 L 34 19 L 39 24 L 48 24 L 53 28 L 59 5 L 66 39 L 72 20 L 78 24 L 94 24 L 103 16 L 112 24 L 145 24 L 152 24 L 157 19 L 162 24 L 171 24 L 176 28 L 182 5 L 189 39 L 195 20 L 201 24 L 217 24 L 226 16 L 235 24 L 280 24'

  return (
    <div
      className={`relative overflow-hidden rounded-lg border px-2.5 ${
        isLight
          ? isAlert
            ? 'border-rose-300/75 bg-[#FFF9FA]'
            : 'border-emerald-300/65 bg-[#F8FCFB]'
          : isAlert
            ? 'border-rose-500/25 bg-[#04080C]/80'
            : 'border-emerald-400/15 bg-[#04080C]/80'
      } ${className}`}
      style={{ height }}
    >
      {/* Clinical Millimeter Chart Paper Grid */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: isLight ? 0.45 : 0.2,
          backgroundImage: isLight
            ? 'linear-gradient(to right, rgba(190, 18, 60, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(190, 18, 60, 0.08) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />
      <svg
        viewBox="0 0 280 44"
        preserveAspectRatio="none"
        className="relative z-10 h-full w-full"
      >
        <path
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.18"
          strokeWidth="1.25"
        />
        <path
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.95"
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
