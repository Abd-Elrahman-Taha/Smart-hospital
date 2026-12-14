import {
  FaChartBar,
  FaCode,
  FaDownload,
  FaGlobe,
  FaHeartbeat,
  FaMoon,
  FaProjectDiagram,
  FaShieldAlt,
  FaSun,
  FaTerminal,
} from 'react-icons/fa'
import { useTheme } from '../context/ThemeContext'
import { hospitalApi } from '../services/api'
import type { NavTab, OverviewMetrics } from '../types/hospital'

interface NavbarProps {
  activeTab: NavTab
  onSelectTab: (tab: NavTab) => void
  metrics: OverviewMetrics | null
}

const NAV_ITEMS: Array<{
  id: NavTab
  num: string
  label: string
  icon: typeof FaGlobe
}> = [
  { id: 'observatory', num: '01', label: 'Observatory', icon: FaGlobe },
  { id: 'command', num: '02', label: 'Command Deck', icon: FaTerminal },
  { id: 'suites', num: '03', label: 'Hospital', icon: FaHeartbeat },
  { id: 'analytics', num: '04', label: 'Graphs', icon: FaChartBar },
  { id: 'sparql', num: '05', label: 'SPARQL', icon: FaCode },
  { id: 'reasoning', num: '06', label: 'Ontology', icon: FaProjectDiagram },
]

export function Navbar({ activeTab, onSelectTab, metrics }: NavbarProps) {
  const { isLight, toggleTheme } = useTheme()

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#D4AF6E]/15 bg-[#05090D]/88 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 xl:flex-nowrap xl:px-7">
        {/* Luxury Hospital Crest */}
        <button
          onClick={() => onSelectTab('observatory')}
          className="group flex shrink-0 items-center gap-2.5 text-left"
        >
          <div className="hospital-crest-emblem relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF6E]/40 bg-gradient-to-br from-[#14222D] via-[#0B141C] to-[#070C11] shadow-[0_0_24px_-6px_rgba(212,175,110,0.45)] transition group-hover:border-[#D4AF6E]/75">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3V21M3 12H21"
                stroke="url(#goldGrad)"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <circle
                cx="12"
                cy="12"
                r="8.5"
                stroke="url(#goldGrad)"
                strokeWidth="1.1"
                strokeOpacity="0.65"
              />
              <circle cx="12" cy="12" r="2.2" fill="#1FB8A6" />
              <defs>
                <linearGradient id="goldGrad" x1="3" y1="3" x2="21" y2="21">
                  <stop stopColor="#F5E4C3" />
                  <stop offset="1" stopColor="#C89D54" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-semibold tracking-[0.12em] text-[#F4F1EA]">
                SMART HOSPITAL
              </span>
              <span className="rounded-full border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-[#EBD09D] uppercase">
                IS315
              </span>
            </div>
            <p className="text-[9.5px] tracking-[0.14em] text-[#8E9BA8] uppercase">
              Medical Center · Knowledge Graph
            </p>
          </div>
        </button>

        {/* Luxury Segmented Navigation with react-icons */}
        <nav className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#D4AF6E]/15 bg-[#091017]/90 p-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`relative flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-medium tracking-wide whitespace-nowrap transition-all duration-300 ${
                  active
                    ? 'bg-gradient-to-b from-[#D4AF6E]/22 to-[#D4AF6E]/8 text-[#F7ECD6] shadow-[inset_0_1px_0_rgba(235,208,157,0.35)] ring-1 ring-[#D4AF6E]/45'
                    : 'text-[#8E9BA8] hover:bg-white/[0.03] hover:text-[#F4F1EA]'
                }`}
              >
                <span className="font-mono text-[9.5px] text-[#D4AF6E]/75">{item.num}</span>
                <Icon className={`h-3 w-3 ${active ? 'text-[#EBD09D]' : 'text-[#6F7E8D]'}`} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Right Controls: Theme Mode Switcher + Engine Status + Export */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Porcelain Light <-> Obsidian Dark Luxury Switch */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/40 bg-[#D4AF6E]/12 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap text-[#F3DFB6] transition hover:border-[#D4AF6E]/70 hover:bg-[#D4AF6E]/22"
            title={isLight ? 'Switch to Obsidian Dark Mode' : 'Switch to Porcelain Light Mode'}
          >
            {isLight ? (
              <>
                <FaMoon className="h-3 w-3 text-[#8C6220]" />
                <span>Dark</span>
              </>
            ) : (
              <>
                <FaSun className="h-3 w-3 text-[#EBD09D]" />
                <span>Light</span>
              </>
            )}
          </button>

          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/[0.07] px-2.5 py-1.5 2xl:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <FaShieldAlt className="h-3 w-3 text-emerald-300" />
            <span className="font-mono text-[10px] whitespace-nowrap text-emerald-200/90">
              Final.py · {metrics ? metrics.reasonedTriples.toLocaleString() : '1,470'}
            </span>
          </div>

          <a
            href={hospitalApi.getTurtleDownloadUrl('asserted')}
            download="smart_hospital.ttl"
            className="hidden items-center gap-1.5 rounded-xl border border-[#D4AF6E]/35 bg-[#D4AF6E]/10 px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap text-[#F3DFB6] transition hover:border-[#D4AF6E]/65 hover:bg-[#D4AF6E]/20 xl:flex"
          >
            <FaDownload className="h-3 w-3" />
            <span>.TTL</span>
          </a>
        </div>
      </div>
    </header>
  )
}
