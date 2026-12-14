import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  FaChartBar,
  FaCheckCircle,
  FaCode,
  FaDownload,
  FaExclamationTriangle,
  FaFileExport,
  FaHeartbeat,
  FaLayerGroup,
  FaPlay,
  FaSave,
  FaSearch,
  FaTerminal,
  FaTimesCircle,
} from 'react-icons/fa'
import { HiOutlineSparkles } from 'react-icons/hi2'
import { useTheme } from '../context/ThemeContext'
import { hospitalApi } from '../services/api'
import type {
  CompareResponse,
  GraphMode,
  QueriesListResponse,
  QueryExecutionResult,
  SaveTurtleResponse,
} from '../types/hospital'
import { DecryptedText, ShinyText, SpotlightCard } from './ReactBits'

interface CommandDeckSectionProps {
  queriesList: QueriesListResponse
  comparison: CompareResponse
}

type DeckView =
  | { kind: 'query'; data: QueryExecutionResult }
  | { kind: 'compare'; data: CompareResponse }
  | { kind: 'batch'; mode: GraphMode; results: QueryExecutionResult[] }
  | { kind: 'save'; data: SaveTurtleResponse; preview: string }

function buildAutoChart(res: QueryExecutionResult) {
  if (!res.rows || res.rows.length === 0 || res.queryType === 'ASK' || res.queryType === 'CONSTRUCT') {
    return null
  }
  const code = res.code
  if (code === 'Q12') {
    return {
      title: 'Visual Graph · Total Treatment Cost per Patient (EGP)',
      data: res.rows.map((r) => ({ name: r[0].split(' ')[0], value: Number(r[1]) })),
      unit: ' EGP',
      color: '#D4AF6E',
      threshold: null as number | null,
    }
  }
  if (code === 'Q11') {
    return {
      title: 'Visual Graph · Active Patients per Physician',
      data: res.rows.map((r) => ({ name: r[0].replace('Dr. ', ''), value: Number(r[1]) })),
      unit: ' pts',
      color: '#1FB8A6',
      threshold: null as number | null,
    }
  }
  if (code === 'Q13') {
    return {
      title: 'Visual Graph · Average Heart Rate by Condition Severity',
      data: res.rows.map((r) => ({ name: r[0], value: Number(r[1]) })),
      unit: ' BPM',
      color: '#F43F5E',
      threshold: 100,
    }
  }
  if (code === 'Q9' || code === 'Q17') {
    return {
      title: 'Visual Graph · Clinical IoT Heart Rate Readings (BPM)',
      data: res.rows.map((r) => ({ name: r[0].split(' ')[0], value: Number(r[2]) })),
      unit: ' BPM',
      color: '#F43F5E',
      threshold: 100,
    }
  }
  return null
}

export function CommandDeckSection({
  queriesList,
  comparison,
}: CommandDeckSectionProps) {
  const { isLight } = useTheme()
  const [mode, setMode] = useState<GraphMode>('reasoned')
  const [cmdInput, setCmdInput] = useState('')
  const [activeCode, setActiveCode] = useState<string>('Q3')
  const [view, setView] = useState<DeckView | null>(null)
  const [loading, setLoading] = useState(false)
  const [cmdError, setCmdError] = useState<string | null>(null)

  // Interactive Web Inputs (Replaces Terminal input() for Q16 & Q17!)
  const [severityVal, setSeverityVal] = useState('Critical')
  const [bpmVal, setBpmVal] = useState('100')

  // Custom SPARQL Web Input
  const [showCustomBox, setShowCustomBox] = useState(false)
  const [customQuery, setCustomQuery] = useState(
    `SELECT DISTINCT ?patient ?doctor ?room WHERE {\n  ?p a hosp:CriticalCarePatient ; hosp:fullName ?patient ;\n     hosp:hasPrimaryDoctor ?d ; hosp:admittedTo ?r .\n  ?d hosp:fullName ?doctor . ?r rdfs:label ?room .\n} ORDER BY ?patient`
  )

  const runChoice = async (rawChoice: string) => {
    const choice = rawChoice.trim().toUpperCase()
    setCmdError(null)
    if (!choice) return

    setLoading(true)
    try {
      if (choice === 'R') {
        setActiveCode('R')
        const cmp = await hospitalApi.getComparison()
        setView({ kind: 'compare', data: cmp })
      } else if (choice === 'A') {
        setActiveCode('A')
        const batch = await hospitalApi.runAllStaticQueries(mode)
        setView({ kind: 'batch', mode, results: batch.results })
      } else if (choice === 'S') {
        setActiveCode('S')
        const [saved, preview] = await Promise.all([
          hospitalApi.saveTurtleToDisk('asserted'),
          hospitalApi.getTurtleText('asserted'),
        ])
        setView({ kind: 'save', data: saved, preview })
      } else if (choice === '16' || choice === 'Q16') {
        setActiveCode('Q16')
        const res = await hospitalApi.runSeverityQuery(severityVal, mode)
        setView({ kind: 'query', data: res })
      } else if (choice === '17' || choice === 'Q17') {
        setActiveCode('Q17')
        const res = await hospitalApi.runBpmQuery(bpmVal, mode)
        setView({ kind: 'query', data: res })
      } else {
        const numeric = Number(choice.replace(/^Q/, ''))
        if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 15) {
          setActiveCode(`Q${numeric}`)
          const res = await hospitalApi.runStaticQuery(numeric, mode)
          setView({ kind: 'query', data: res })
        } else {
          setCmdError('[Invalid Choice] Enter 1–17, R, A, or S — just like Final.py!')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const runCustom = async () => {
    setCmdError(null)
    setActiveCode('CUSTOM')
    setLoading(true)
    try {
      const res = await hospitalApi.runCustomSparql(customQuery, mode)
      setView({ kind: 'query', data: res })
    } finally {
      setLoading(false)
    }
  }

  const autoChart = view?.kind === 'query' ? buildAutoChart(view.data) : null

  return (
    <div className="space-y-7">
      {/* Header + Live Web Command Input Replacing Terminal */}
      <SpotlightCard className="rounded-3xl p-6 lg:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF6E]/35 bg-[#D4AF6E]/10 px-3 py-1 font-mono text-[10px] tracking-[0.18em] uppercase">
              <FaTerminal className="h-3 w-3 text-[#EBD09D]" />
              <ShinyText text="100% Web-Based Control · Zero Terminal Required" />
            </div>
            <h2 className="font-display text-4xl font-medium text-[#F4F1EA]">
              Interactive Hospital Command Deck
            </h2>
            <p className="max-w-2xl text-sm text-[#9DAAB6]">
              Every single menu option (<code className="font-mono text-xs text-[#EBD09D]">1–17</code>,{' '}
              <code className="font-mono text-xs text-[#EBD09D]">R</code>,{' '}
              <code className="font-mono text-xs text-[#EBD09D]">A</code>,{' '}
              <code className="font-mono text-xs text-[#EBD09D]">S</code>) and interactive input from{' '}
              <code className="font-mono text-xs text-[#EBD09D]">Final.py</code> runs right here with
              instant visual graphs, tables, validation, and disk export.
            </p>
          </div>

          {/* Asserted vs Reasoned Mode Switch */}
          <div className="flex items-center rounded-2xl border border-[#D4AF6E]/25 bg-[#050A0F] p-1">
            <button
              onClick={() => setMode('asserted')}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                mode === 'asserted'
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/45'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Asserted (291)
            </button>
            <button
              onClick={() => setMode('reasoned')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                mode === 'reasoned'
                  ? 'bg-[#D4AF6E]/22 text-[#FAF0D7] ring-1 ring-[#D4AF6E]/55'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <HiOutlineSparkles className="h-3.5 w-3.5 text-[#EBD09D]" />
              <span>OWL Reasoned (1,470)</span>
            </button>
          </div>
        </div>

        {/* Direct Web Command Input Bar (Exact CLI Replacement) */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            runChoice(cmdInput)
          }}
          className="mt-5 flex flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap"
        >
          <div className="relative min-w-0 flex-1 sm:min-w-[260px]">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-xs text-[#D4AF6E] sm:left-4">
              hosp&gt;
            </span>
            <input
              type="text"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="Type option (1–17, R, A, S) or tap below..."
              className="w-full rounded-2xl border border-[#D4AF6E]/28 bg-[#050A0F] py-3 pr-4 pl-14 font-mono text-xs text-[#F4F1EA] outline-none placeholder:text-slate-500 focus:border-[#EBD09D] sm:pl-16"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[#D4AF6E]/55 bg-gradient-to-r from-[#D4AF6E]/28 to-[#EBD09D]/14 px-4 py-3 text-xs font-semibold text-[#FAF0D7] transition hover:border-[#EBD09D] hover:from-[#D4AF6E]/40 sm:flex-none sm:px-5"
            >
              <FaPlay className="h-3 w-3" />
              <span>{loading ? 'Running...' : 'Execute'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCustomBox((v) => !v)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-2xl border px-3.5 py-3 text-xs font-medium transition sm:flex-none sm:px-4 ${
                showCustomBox
                  ? 'border-teal-400/55 bg-teal-500/18 text-teal-200'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-[#D4AF6E]/45 hover:text-white'
              }`}
            >
              <FaCode className="h-3.5 w-3.5" />
              <span>Custom SPARQL</span>
            </button>
          </div>
        </form>

        {cmdError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-2.5 font-mono text-xs text-rose-200">
            <FaExclamationTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span>{cmdError}</span>
          </div>
        )}

        {/* Optional Custom SPARQL Query Editor */}
        {showCustomBox && (
          <div className="mt-4 space-y-3 rounded-2xl border border-teal-400/25 bg-[#04080D] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-widest text-teal-300 uppercase">
                Live Custom SPARQL 1.1 Web Playground (Prefixes Auto-Injected)
              </span>
              <button
                onClick={runCustom}
                disabled={loading}
                className="flex items-center gap-1.5 rounded-xl border border-teal-400/45 bg-teal-500/20 px-3.5 py-1.5 text-xs font-semibold text-teal-100 hover:bg-teal-500/30"
              >
                <FaPlay className="h-3 w-3" />
                Run Custom Query
              </button>
            </div>
            <textarea
              rows={5}
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-xs text-[#E2E8F0] outline-none focus:border-teal-400/50"
            />
          </div>
        )}
      </SpotlightCard>

      {/* SPECIAL SYSTEM ACTIONS (R, A, S) + INTERACTIVE WEB INPUTS (16, 17) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* System Actions R / A / S */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-6">
          <SpotlightCard
            onClick={() => runChoice('R')}
            className={`cursor-pointer rounded-2xl p-4 ${
              activeCode === 'R' ? 'border-[#EBD09D]/65' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-lg border border-[#D4AF6E]/50 bg-[#D4AF6E]/20 px-2.5 py-0.5 font-mono text-xs font-bold text-[#FAF0D7]">
                Option R
              </span>
              <FaChartBar className="h-4 w-4 text-[#EBD09D]" />
            </div>
            <h3 className="mt-3 font-display text-xl font-semibold text-[#F4F1EA]">
              Compare Reasoning
            </h3>
            <p className="mt-1 text-[11px] text-[#8E9BA8]">
              Before (291) vs. After (1,470) across Q1–Q6 with visual graph.
            </p>
          </SpotlightCard>

          <SpotlightCard
            onClick={() => runChoice('A')}
            className={`cursor-pointer rounded-2xl p-4 ${
              activeCode === 'A' ? 'border-[#EBD09D]/65' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-lg border border-teal-400/45 bg-teal-500/18 px-2.5 py-0.5 font-mono text-xs font-bold text-teal-200">
                Option A
              </span>
              <FaLayerGroup className="h-4 w-4 text-teal-300" />
            </div>
            <h3 className="mt-3 font-display text-xl font-semibold text-[#F4F1EA]">
              Run All Q1–Q15
            </h3>
            <p className="mt-1 text-[11px] text-[#8E9BA8]">
              Batch-execute every static query right in the browser.
            </p>
          </SpotlightCard>

          <SpotlightCard
            onClick={() => runChoice('S')}
            className={`cursor-pointer rounded-2xl p-4 ${
              activeCode === 'S' ? 'border-[#EBD09D]/65' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-lg border border-emerald-400/45 bg-emerald-500/18 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-200">
                Option S
              </span>
              <FaSave className="h-4 w-4 text-emerald-300" />
            </div>
            <h3 className="mt-3 font-display text-xl font-semibold text-[#F4F1EA]">
              Save Turtle (.ttl)
            </h3>
            <p className="mt-1 text-[11px] text-[#8E9BA8]">
              Saves <code className="font-mono text-[10px]">smart_hospital.ttl</code> to disk + preview.
            </p>
          </SpotlightCard>
        </div>

        {/* Interactive Inputs 16 & 17 right on the Web Page */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
          {/* Option 16 Web Input */}
          <SpotlightCard className="rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="rounded-lg border border-rose-400/40 bg-rose-500/16 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-200">
                Option 16 · Web Input
              </span>
              <FaSearch className="h-3.5 w-3.5 text-[#D4AF6E]" />
            </div>
            <div className="mt-2.5 text-xs font-medium text-[#F4F1EA]">
              Search by Condition Severity
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['Critical', 'High', 'Moderate', 'Low'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={async () => {
                    setSeverityVal(lvl)
                    setActiveCode('Q16')
                    setLoading(true)
                    const res = await hospitalApi.runSeverityQuery(lvl, mode)
                    setView({ kind: 'query', data: res })
                    setLoading(false)
                  }}
                  className={`rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                    severityVal === lvl
                      ? 'border-[#D4AF6E]/60 bg-[#D4AF6E]/22 text-[#FAF0D7]'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex gap-1.5">
              <input
                type="text"
                value={severityVal}
                onChange={(e) => setSeverityVal(e.target.value)}
                placeholder="Type severity or invalid test..."
                className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#050A0F] px-2.5 py-1.5 font-mono text-[11px] text-[#F4F1EA] outline-none focus:border-[#D4AF6E]/60"
              />
              <button
                onClick={() => runChoice('16')}
                className="rounded-lg border border-[#D4AF6E]/50 bg-[#D4AF6E]/20 px-3 py-1.5 text-[11px] font-semibold text-[#FAF0D7] hover:bg-[#D4AF6E]/30"
              >
                Run
              </button>
            </div>
          </SpotlightCard>

          {/* Option 17 Web Input */}
          <SpotlightCard className="rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="rounded-lg border border-cyan-400/40 bg-cyan-500/16 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-200">
                Option 17 · Web Input
              </span>
              <FaHeartbeat className="h-3.5 w-3.5 text-rose-400" />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs font-medium text-[#F4F1EA]">
              <span>Min Heart Rate (30–250)</span>
              <span className="font-mono text-[#EBD09D]">{bpmVal} BPM</span>
            </div>
            <input
              type="range"
              min={30}
              max={250}
              value={Math.max(30, Math.min(250, Number(bpmVal) || 100))}
              onChange={(e) => setBpmVal(e.target.value)}
              className="luxury-slider mt-2.5 w-full"
            />
            <div className="mt-2.5 flex gap-1.5">
              <input
                type="text"
                value={bpmVal}
                onChange={(e) => setBpmVal(e.target.value)}
                className="w-20 rounded-lg border border-white/12 bg-[#050A0F] px-2.5 py-1.5 text-center font-mono text-[11px] text-[#F4F1EA] outline-none focus:border-[#D4AF6E]/60"
              />
              <button
                onClick={() => runChoice('17')}
                className="flex-1 rounded-lg border border-[#D4AF6E]/50 bg-[#D4AF6E]/20 px-3 py-1.5 text-[11px] font-semibold text-[#FAF0D7] hover:bg-[#D4AF6E]/30"
              >
                Query BPM + Graph
              </button>
            </div>
          </SpotlightCard>
        </div>
      </div>

      {/* CLICKABLE 1–15 MENU GRID (REPLACING CLI LIST) */}
      <div className="luxury-panel rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.2em] text-[#D4AF6E] uppercase">
            CLI Menu Options 1–15 (One-Click Web Execution)
          </span>
          <span className="font-mono text-[10px] text-[#8E9BA8]">
            Click any query button to see output & automatic graph below
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
          {queriesList.static.map((q) => {
            const active = activeCode === q.code && view?.kind === 'query'
            return (
              <button
                key={q.id}
                onClick={() => runChoice(String(q.id))}
                className={`group flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-[#EBD09D]/70 bg-[#D4AF6E]/18 shadow-[0_0_20px_-8px_rgba(212,175,110,0.6)]'
                    : 'border-white/8 bg-[#070E16]/85 hover:border-[#D4AF6E]/40 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-[#EBD09D]">
                    {q.id}. {q.code}
                  </span>
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                    {q.queryType}
                  </span>
                </div>
                <span className="mt-1 line-clamp-1 text-[11px] text-[#F4F1EA]">
                  {q.title.split('(')[0].trim()}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* LIVE WEB OUTPUT STAGE (REPLACES TERMINAL PRINT OUTPUT) */}
      <div className="luxury-panel rounded-3xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34D399]" />
            <DecryptedText
              text={
                view
                  ? `LIVE WEB OUTPUT · OPTION ${activeCode}`
                  : 'READY · SELECT ANY OPTION (1–17, R, A, S) ABOVE'
              }
              className="font-mono text-xs tracking-[0.16em] text-[#EBD09D] uppercase"
            />
          </div>
          {loading && <span className="font-mono text-xs text-slate-400">Running...</span>}
        </div>

        {!view ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D4AF6E]/25 bg-black/25 py-12 text-center">
            <FaTerminal className="h-9 w-9 text-[#D4AF6E]/70" />
            <p className="mt-3 font-display text-2xl text-[#F4F1EA]">
              No Terminal Window Needed
            </p>
            <p className="mt-1 max-w-md text-xs text-[#9DAAB6]">
              Click any option tile (`1–15`), use the `Option 16` / `Option 17` web inputs, or run
              `R` / `A` / `S` above — results render right here with interactive graphs.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => runChoice('12')}
                className="rounded-xl border border-[#D4AF6E]/45 bg-[#D4AF6E]/15 px-3.5 py-2 text-xs font-medium text-[#FAF0D7] hover:bg-[#D4AF6E]/25"
              >
                Try Q12: Treatment Costs + Graph
              </button>
              <button
                onClick={() => runChoice('R')}
                className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/22"
              >
                Try Option R: Reasoning Proof
              </button>
            </div>
          </div>
        ) : view.kind === 'save' ? (
          /* OPTION S RESULT */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-5">
              <div className="flex items-start gap-3">
                <FaCheckCircle className="mt-0.5 h-6 w-6 shrink-0 text-emerald-300" />
                <div>
                  <h4 className="font-display text-2xl font-medium text-[#F4F1EA]">
                    {view.data.message}
                  </h4>
                  <p className="mt-1 font-mono text-xs text-emerald-200/80">
                    Disk path: {view.data.path} ({view.data.bytes.toLocaleString()} bytes)
                  </p>
                </div>
              </div>
              <a
                href={hospitalApi.getTurtleDownloadUrl('asserted')}
                download="smart_hospital.ttl"
                className="flex items-center gap-2 rounded-xl border border-[#D4AF6E]/55 bg-[#D4AF6E]/20 px-4 py-2.5 text-xs font-semibold text-[#FAF0D7] hover:bg-[#D4AF6E]/30"
              >
                <FaDownload className="h-3.5 w-3.5" />
                Download Copy
              </a>
            </div>
            <pre className="max-h-72 overflow-auto rounded-2xl border border-white/10 bg-[#04080C] p-4 font-mono text-[11px] text-[#CBD5E1]">
              {view.preview}
            </pre>
          </div>
        ) : view.kind === 'compare' ? (
          /* OPTION R RESULT */
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#050A10] p-4">
              <div className="mb-3 font-mono text-[10px] tracking-widest text-[#EBD09D] uppercase">
                Before ({view.data.assertedTriples}) vs. After ({view.data.reasonedTriples.toLocaleString()}) Triples · +{view.data.gainPercent.toLocaleString()}% Gain
              </div>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={view.data.rows}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isLight ? 'rgba(16,34,44,0.09)' : 'rgba(255,255,255,0.06)'}
                    />
                    <XAxis dataKey="code" stroke={isLight ? '#4A5E6C' : '#8E9BA8'} />
                    <YAxis stroke={isLight ? '#4A5E6C' : '#8E9BA8'} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isLight ? '#FFFFFF' : '#081018',
                        border: '1px solid rgba(176,132,56,0.42)',
                        borderRadius: 10,
                        color: isLight ? '#10222C' : '#F4F1EA',
                      }}
                    />
                    <Bar dataKey="before" name="Before" fill={isLight ? '#94A3B8' : '#334155'} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="after" name="After OWL" fill={isLight ? '#B5893D' : '#D4AF6E'} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#D4AF6E]/20 bg-[#050A10]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#D4AF6E]/10 font-mono text-[10px] text-[#EBD09D] uppercase">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Query</th>
                    <th className="px-3 py-3 text-right">Before</th>
                    <th className="px-3 py-3 text-right">After</th>
                    <th className="px-4 py-3 text-right">Gain</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {view.data.rows.map((r) => (
                    <tr key={r.code}>
                      <td className="px-4 py-2.5 font-mono text-[#D4AF6E]">{r.code}</td>
                      <td className="px-4 py-2.5 text-[#F4F1EA]">{r.query}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-400">{r.before}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-white">{r.after}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-300">
                        {r.gainLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : view.kind === 'batch' ? (
          /* OPTION A RESULT */
          <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
            {view.results.map((r) => (
              <div key={r.code} className="rounded-2xl border border-white/10 bg-[#050A10] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#EBD09D]">
                    {r.code} — {r.title}
                  </span>
                  <span className="font-mono text-xs text-emerald-300">
                    {r.queryType === 'ASK'
                      ? r.askAnswer
                        ? 'TRUE'
                        : 'FALSE'
                      : `${r.rowCount} ${r.queryType === 'CONSTRUCT' ? 'triples' : 'rows'}`}
                  </span>
                </div>
                {r.queryType === 'CONSTRUCT' ? (
                  <pre className="overflow-x-auto font-mono text-[11px] text-[#EBD09D]">{r.turtle}</pre>
                ) : r.rows.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="font-mono text-[10px] text-slate-400 uppercase">
                        <tr>
                          {r.headers.map((h) => (
                            <th key={h} className="px-2 py-1">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {r.rows.map((row, i) => (
                          <tr key={i}>
                            {row.map((c, j) => (
                              <td key={j} className="px-2 py-1 text-[#F4F1EA]">
                                {c}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <span className="font-mono text-xs text-slate-500">0 rows</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* SINGLE QUERY / INTERACTIVE / CUSTOM OUTPUT + AUTO VISUAL GRAPH */
          <div className="space-y-5">
            {view.data.error ? (
              <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/12 p-5">
                <FaExclamationTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                <div>
                  <div className="font-mono text-xs font-semibold text-rose-200 uppercase">
                    Validation / Syntax Guard
                  </div>
                  <p className="mt-1 font-mono text-xs text-rose-100">{view.data.error}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-lg border border-[#D4AF6E]/50 bg-[#D4AF6E]/18 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#F7E5BE]">
                        {view.data.code}
                      </span>
                      <h4 className="font-display text-2xl font-medium text-[#F4F1EA]">
                        {view.data.title}
                      </h4>
                    </div>
                    {view.data.parameter !== undefined && (
                      <p className="mt-1 font-mono text-xs text-[#D4AF6E]">
                        Web Input Parameter: {String(view.data.parameter)}
                      </p>
                    )}
                  </div>
                  <span className="rounded-full border border-[#D4AF6E]/35 bg-[#D4AF6E]/12 px-3 py-1 font-mono text-xs text-[#F4DFB4]">
                    {view.data.rowCount} {view.data.queryType === 'CONSTRUCT' ? 'triples' : 'results'}
                  </span>
                </div>

                {/* Automatic Live Graph for Numeric Queries (Q9, Q11, Q12, Q13, Q17) */}
                {autoChart && (
                  <div className="rounded-2xl border border-[#D4AF6E]/20 bg-[#050A10] p-4">
                    <div className="mb-3 font-mono text-[10px] tracking-widest text-[#EBD09D] uppercase">
                      {autoChart.title}
                    </div>
                    <div className="h-[220px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={autoChart.data}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={isLight ? 'rgba(16,34,44,0.09)' : 'rgba(255,255,255,0.06)'}
                          />
                          <XAxis
                            dataKey="name"
                            stroke={isLight ? '#4A5E6C' : '#8E9BA8'}
                            tick={{ fill: isLight ? '#10222C' : '#E2E8F0', fontSize: 11 }}
                          />
                          <YAxis
                            stroke={isLight ? '#4A5E6C' : '#8E9BA8'}
                            tick={{ fill: isLight ? '#4A5E6C' : '#8E9BA8', fontSize: 11 }}
                          />
                          <Tooltip
                            formatter={(v) => [`${Number(v).toLocaleString()}${autoChart.unit}`, 'Value']}
                            contentStyle={{
                              backgroundColor: isLight ? '#FFFFFF' : '#081018',
                              border: '1px solid rgba(176,132,56,0.42)',
                              borderRadius: 10,
                              color: isLight ? '#10222C' : '#F4F1EA',
                            }}
                          />
                          {autoChart.threshold && (
                            <ReferenceLine
                              y={autoChart.threshold}
                              stroke="#F43F5E"
                              strokeDasharray="4 4"
                              label={{
                                value: '100 BPM Alert',
                                fill: '#FDA4AF',
                                fontSize: 10,
                                position: 'insideTopRight',
                              }}
                            />
                          )}
                          <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                            {autoChart.data.map((entry, idx) => (
                              <Cell
                                key={idx}
                                fill={
                                  autoChart.threshold && entry.value > autoChart.threshold
                                    ? '#F43F5E'
                                    : autoChart.color
                                }
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {view.data.queryType === 'ASK' ? (
                  <div className="flex items-center justify-center gap-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-8">
                    {view.data.askAnswer ? (
                      <FaCheckCircle className="h-10 w-10 text-emerald-300" />
                    ) : (
                      <FaTimesCircle className="h-10 w-10 text-rose-400" />
                    )}
                    <span className="font-display text-4xl font-semibold text-[#F4F1EA]">
                      ASK Result: {view.data.askAnswer ? 'TRUE' : 'FALSE'}
                    </span>
                  </div>
                ) : view.data.queryType === 'CONSTRUCT' ? (
                  <pre className="overflow-x-auto rounded-2xl border border-[#D4AF6E]/25 bg-[#04080C] p-4 font-mono text-xs text-[#EBD09D]">
                    {view.data.turtle || '(No triples constructed)'}
                  </pre>
                ) : view.data.rows.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-black/30 p-8 text-center text-xs text-[#9DAAB6]">
                    {view.data.emptyMessage || 'No matching records found in current mode.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-[#D4AF6E]/18 bg-[#050A10]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#D4AF6E]/20 bg-[#D4AF6E]/[0.07] font-mono text-[10px] text-[#EBD09D] uppercase">
                        <tr>
                          <th className="w-10 px-4 py-3 text-center">#</th>
                          {view.data.headers.map((h) => (
                            <th key={h} className="px-4 py-3">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {view.data.rows.map((r, rIdx) => (
                          <tr key={rIdx} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-2.5 text-center font-mono text-slate-500">
                              {rIdx + 1}
                            </td>
                            {r.map((cell, cIdx) => (
                              <td key={cIdx} className="px-4 py-2.5 text-[#F4F1EA]">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Quick Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#070E15]/80 px-5 py-3 text-xs text-[#8E9BA8]">
        <span className="flex items-center gap-2">
          <FaFileExport className="h-3.5 w-3.5 text-[#D4AF6E]" />
          Comparison snapshot cached: {comparison.assertedTriples} asserted →{' '}
          {comparison.reasonedTriples.toLocaleString()} reasoned triples.
        </span>
        <span className="font-mono text-[10px] text-emerald-300">
          Final.py untouched · 100% browser controlled
        </span>
      </div>
    </div>
  )
}
