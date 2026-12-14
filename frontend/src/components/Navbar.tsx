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
  shortLabel: string
  icon: typeof FaGlobe
}> = [
  { id: 'observatory', num: '01', label: 'Observatory', shortLabel: '3D / 2D', icon: FaGlobe },
  { id: 'command', num: '02', label: 'Command Deck', shortLabel: 'Deck', icon: FaTerminal },
  { id: 'suites', num: '03', label: 'Hospital', shortLabel: 'Hospital', icon: FaHeartbeat },
  { id: 'analytics', num: '04', label: 'Graphs', shortLabel: 'Graphs', icon: FaChartBar },
  { id: 'sparql', num: '05', label: 'SPARQL', shortLabel: 'SPARQL', icon: FaCode },
  { id: 'reasoning', num: '06', label: 'Ontology', shortLabel: 'Ontology', icon: FaProjectDiagram },
]

export function Navbar({ activeTab, onSelectTab, metrics }: NavbarProps) {
  const { isLight, toggleTheme } = useTheme()

  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-[#D4AF6E]/15 bg-[#05090D]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-2 px-3.5 py-2.5 sm:px-5 lg:px-7 lg:py-3">
          {/* Luxury Hospital Crest */}
          <button
            onClick={() => onSelectTab('observatory')}
            className="group flex min-w-0 shrink-0 items-center gap-2.5 text-left"
          >
            <div className="hospital-crest-emblem relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#D4AF6E]/40 bg-gradient-to-br from-[#14222D] via-[#0B141C] to-[#070C11] shadow-[0_0_24px_-6px_rgba(212,175,110,0.45)] transition group-hover:border-[#D4AF6E]/75 sm:h-9 sm:w-9">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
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
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-display text-base font-semibold tracking-[0.1em] text-[#F4F1EA] sm:text-lg sm:tracking-[0.12em]">
                  SMART HOSPITAL
                </span>
                <span className="hidden rounded-full border border-[#D4AF6E]/30 bg-[#D4AF6E]/10 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-[#EBD09D] uppercase sm:inline-block">
                  IS315
                </span>
              </div>
              <p className="truncate text-[9px] tracking-[0.12em] text-[#8E9BA8] uppercase sm:text-[9.5px] sm:tracking-[0.14em]">
                Medical Center · Knowledge Graph
              </p>
            </div>
          </button>

          {/* Desktop & Tablet Segmented Navigation (hidden on phones — replaced by Bottom Dock) */}
          <nav className="hidden items-center gap-1 rounded-2xl border border-[#D4AF6E]/15 bg-[#091017]/90 p-1 lg:flex">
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={toggleTheme}
              className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4AF6E]/40 bg-[#D4AF6E]/12 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap text-[#F3DFB6] transition hover:border-[#D4AF6E]/70 hover:bg-[#D4AF6E]/22"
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
              className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4AF6E]/35 bg-[#D4AF6E]/10 px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap text-[#F3DFB6] transition hover:border-[#D4AF6E]/65 hover:bg-[#D4AF6E]/20"
              title="Download smart_hospital.ttl"
            >
              <FaDownload className="h-3 w-3" />
              <span className="hidden sm:inline">.TTL</span>
            </a>
          </div>
        </div>
      </header>

      {/* NATIVE-FEEL LUXURY MOBILE & TABLET BOTTOM NAVIGATION DOCK (< lg) */}
      <nav
        aria-label="Mobile navigation"
        className="mobile-bottom-dock no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#D4AF6E]/22 bg-[#060C12]/95 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-6 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-medium transition ${
                  active
                    ? 'bg-[#D4AF6E]/20 text-[#FAF0D7] ring-1 ring-[#D4AF6E]/45'
                    : 'text-[#8E9BA8] hover:text-[#F4F1EA]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#EBD09D]' : 'text-[#6F7E8D]'}`} />
                <span className="truncate leading-none">{item.shortLabel}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}
