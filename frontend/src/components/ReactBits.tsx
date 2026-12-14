import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react'

/**
 * React Bits-inspired SpotlightCard:
 * Renders a subtle mouse-tracking champagne-gold radial sheen across luxury obsidian cards.
 */
interface SpotlightCardProps {
  children: ReactNode
  className?: string
  spotlightColor?: string
  onClick?: () => void
}

export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(212, 175, 110, 0.16)',
  onClick,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [opacity, setOpacity] = useState(0)

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={`luxury-panel luxury-panel-hover relative overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(380px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 68%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}

/**
 * React Bits-inspired CountUp:
 * Smooth easeOutExpo animated counter for clinical KPIs and reasoning metrics.
 */
export function CountUp({
  to,
  duration = 900,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  to: number
  duration?: number
  prefix?: string
  suffix?: string
  decimals?: number
}) {
  const [val, setVal] = useState(0)

  useEffect(() => {
    let rafId = 0
    const start = performance.now()
    const from = 0

    const tick = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(1, elapsed / duration)
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
      setVal(from + (to - from) * eased)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [to, duration])

  const formatted =
    decimals > 0
      ? val.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(val).toLocaleString()

  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

/**
 * React Bits-inspired ShinyText:
 * Sweeping brushed-champagne metallic sheen.
 */
export function ShinyText({
  text,
  className = '',
}: {
  text: string
  className?: string
}) {
  return <span className={`shiny-text ${className}`}>{text}</span>
}

/**
 * React Bits-inspired DecryptedText:
 * Precision clinical telemetry decode animation for axioms & engine labels.
 */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·≡∃⊥'

export function DecryptedText({
  text,
  className = '',
}: {
  text: string
  className?: string
}) {
  const [display, setDisplay] = useState(text)

  useEffect(() => {
    let frame = 0
    const totalFrames = Math.min(22, Math.max(12, text.length))
    const interval = window.setInterval(() => {
      frame += 1
      const revealed = Math.floor((frame / totalFrames) * text.length)
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ' || idx < revealed) return ch
          return GLYPHS[(idx * 7 + frame * 3) % GLYPHS.length]
        })
        .join('')
      setDisplay(next)
      if (frame >= totalFrames) {
        setDisplay(text)
        window.clearInterval(interval)
      }
    }, 28)
    return () => window.clearInterval(interval)
  }, [text])

  return <span className={className}>{display}</span>
}
