import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Layers,
  Play,
  Search,
  Sparkles,
  TerminalSquare,
  XCircle,
} from 'lucide-react'
import { hospitalApi } from '../services/api'
import type {
  GraphMode,
  QueriesListResponse,
  QueryDescriptor,
  QueryExecutionResult,
} from '../types/hospital'

interface SparqlStudioSectionProps {
  queriesList: QueriesListResponse
}

function renderCellBadge(header: string, value: string) {
  if (value === '—') {
    return <span className="font-mono text-slate-500">—</span>
  }
  const h = header.toLowerCase()
  if (h.includes('severity')) {
    const map: Record<string, string> = {
      Critical: 'border-rose-500/45 bg-rose-500/18 text-rose-200',
      High: 'border-amber-400/45 bg-amber-500/16 text-amber-200',
      Moderate: 'border-[#D4AF6E]/45 bg-[#D4AF6E]/15 text-[#F3DFB6]',
      Low: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200',
    }
    return (
      <span
        className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
          map[value] || 'border-white/15 bg-white/5 text-slate-200'
        }`}
      >
        {value}
      </span>
    )
  }
  if (h.includes('bpm')) {
    const num = Number(value)
    const high = !Number.isNaN(num) && num > 100
    return (
      <span
        className={`inline-block rounded-lg border px-2 py-0.5 font-mono text-xs font-semibold ${
          high
            ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
            : 'border-emerald-400/30 bg-emerald-500/12 text-emerald-300'
        }`}
      >
        {value} BPM
      </span>
    )
  }
  if (h.includes('cost') || h.includes('egp')) {
    return (
      <span className="font-mono font-semibold text-[#EBD09D]">
        {Number(value).toLocaleString(undefined, { minimumFractionDigits: 2 })} EGP
      </span>
    )
  }
  return <span className="text-[#F4F1EA]">{value}</span>
}

export function SparqlStudioSection({ queriesList }: SparqlStudioSectionProps) {
  const [selectedId, setSelectedId] = useState<number>(3) // Start on Q3 (dramatic OWL CriticalCarePatient)
  const [mode, setMode] = useState<GraphMode>('reasoned')
  const [result, setResult] = useState<QueryExecutionResult | null>(null)
  const [compareOtherCount, setCompareOtherCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [showSparql, setShowSparql] = useState(true)
  const [copied, setCopied] = useState(false)

  // Q16 & Q17 Interactive Parameters
  const [severityInput, setSeverityInput] = useState('Critical')
  const [bpmInput, setBpmInput] = useState('100')

  // Batch Mode (CLI option A)
  const [batchResults, setBatchResults] = useState<QueryExecutionResult[] | null>(null)
  const [batchLoading, setBatchLoading] = useState(false)

  const allQueries: QueryDescriptor[] = [
    ...queriesList.static,
    ...queriesList.interactive,
  ]
  const activeDescriptor = allQueries.find((q) => q.id === selectedId) || allQueries[0]

  const executeSelected = async (qid: number, targetMode: GraphMode) => {
    setBatchResults(null)
    setLoading(true)
    setCompareOtherCount(null)
    try {
      if (qid <= 15) {
        const otherMode: GraphMode = targetMode === 'reasoned' ? 'asserted' : 'reasoned'
        const [primary, secondary] = await Promise.all([
          hospitalApi.runStaticQuery(qid, targetMode),
          hospitalApi.runStaticQuery(qid, otherMode),
        ])
        setResult(primary)
        setCompareOtherCount(secondary.rowCount)
      } else if (qid === 16) {
        const res = await hospitalApi.runSeverityQuery(severityInput, targetMode)
        setResult(res)
      } else if (qid === 17) {
        const res = await hospitalApi.runBpmQuery(bpmInput, targetMode)
        setResult(res)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    executeSelected(selectedId, mode)
  }, [selectedId, mode])

  const handleRunBatch = async () => {
    setBatchLoading(true)
    try {
      const data = await hospitalApi.runAllStaticQueries(mode)
      setBatchResults(data.results)
    } finally {
      setBatchLoading(false)
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  // Group queries cleanly by category
  const categories = Array.from(new Set(allQueries.map((q) => q.category)))

  return (
    <div className="space-y-6">
      {/* Studio Top Bar */}
      <div className="luxury-panel flex flex-col justify-between gap-4 rounded-2xl p-4 sm:rounded-3xl sm:p-6 lg:flex-row lg:items-center">
        <div>
          <p className="font-mono text-[10.5px] tracking-[0.18em] text-[#D4AF6E] uppercase sm:text-[11px]">
            SPARQL 1.1 Query Engine · Powered Live by Final.STATIC_QUERIES
          </p>
          <h2 className="mt-1 font-display text-3xl font-medium text-[#F4F1EA] sm:text-4xl">
            Clinical SPARQL Query Studio (Q1–Q17)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Asserted vs Reasoned Switch */}
          <div className="flex items-center rounded-2xl border border-[#D4AF6E]/25 bg-[#070E15] p-1">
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
              <Sparkles className="h-3.5 w-3.5 text-[#EBD09D]" />
              <span>OWL Reasoned (1,470)</span>
            </button>
          </div>

          <button
            onClick={handleRunBatch}
            disabled={batchLoading}
            className="flex items-center gap-2 rounded-2xl border border-[#D4AF6E]/45 bg-gradient-to-r from-[#D4AF6E]/22 to-[#EBD09D]/10 px-4 py-2.5 text-xs font-semibold text-[#FAF0D7] transition hover:border-[#EBD09D] hover:from-[#D4AF6E]/32"
          >
            <Layers className="h-4 w-4 text-[#EBD09D]" />
            <span>{batchLoading ? 'Running Batch...' : 'Run All Q1–Q15 (CLI A)'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Query Quick-Picker (< lg) so phone users see results immediately without scrolling 17 items */}
      <div className="luxury-panel rounded-2xl p-4 lg:hidden">
        <label className="mb-1.5 block font-mono text-[10px] tracking-widest text-[#D4AF6E] uppercase">
          Select SPARQL Query (Q1–Q17)
        </label>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(Number(e.target.value))}
          className="w-full rounded-xl border border-[#D4AF6E]/35 bg-[#060C12] px-3 py-2.5 text-xs font-medium text-[#F4F1EA] outline-none focus:border-[#D4AF6E]"
        >
          {categories.map((cat) => (
            <optgroup key={cat} label={cat}>
              {allQueries
                .filter((q) => q.category === cat)
                .map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.code} — {q.title.split('(')[0].replace('INTERACTIVE — ', '').trim()}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Main Two-Column Studio Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Query Catalog Sidebar (Desktop) */}
        <aside className="luxury-panel hidden max-h-[760px] space-y-5 overflow-y-auto rounded-3xl p-4 lg:col-span-4 lg:block">
          {categories.map((cat) => (
            <div key={cat}>
              <div className="mb-2 px-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#D4AF6E] uppercase">
                {cat}
              </div>
              <div className="space-y-1.5">
                {allQueries
                  .filter((q) => q.category === cat)
                  .map((q) => {
                    const active = !batchResults && selectedId === q.id
                    return (
                      <button
                        key={q.id}
                        onClick={() => setSelectedId(q.id)}
                        className={`flex w-full items-start gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                          active
                            ? 'border-[#D4AF6E]/55 bg-gradient-to-r from-[#D4AF6E]/18 to-transparent shadow-[inset_0_1px_0_rgba(235,208,157,0.2)]'
                            : 'border-transparent bg-white/[0.015] hover:border-white/10 hover:bg-white/[0.04]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 shrink-0 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            active
                              ? 'border-[#D4AF6E]/50 bg-[#D4AF6E]/20 text-[#F7E5BE]'
                              : q.id >= 16
                                ? 'border-teal-400/30 bg-teal-500/12 text-teal-200'
                                : 'border-white/10 bg-white/[0.04] text-slate-300'
                          }`}
                        >
                          {q.code}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium text-[#F4F1EA]">
                            {q.title.split('(')[0].replace('INTERACTIVE — ', '').trim()}
                          </div>
                          <div className="mt-0.5 truncate font-mono text-[10px] text-[#8E9BA8]">
                            {q.rule}
                          </div>
                        </div>
                      </button>
                    )
                  })}
              </div>
            </div>
          ))}
        </aside>

        {/* Right Execution & Results Pane */}
        <div className="space-y-5 lg:col-span-8">
          {batchResults ? (
            /* BATCH RUN ALL (CLI A) VIEW */
            <div className="space-y-4">
              <div className="luxury-panel flex items-center justify-between rounded-2xl p-4">
                <div>
                  <span className="font-mono text-[10px] tracking-widest text-[#D4AF6E] uppercase">
                    Batch Execution Complete · Mode: {mode.toUpperCase()}
                  </span>
                  <h3 className="font-display text-2xl text-[#F4F1EA]">
                    All 15 Static Queries Executed Successfully
                  </h3>
                </div>
                <button
                  onClick={() => setBatchResults(null)}
                  className="rounded-xl border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:border-[#D4AF6E]/50 hover:text-white"
                >
                  Back to Single Query
                </button>
              </div>

              <div className="max-h-[670px] space-y-4 overflow-y-auto pr-1">
                {batchResults.map((item) => (
                  <div
                    key={item.code}
                    className="luxury-panel rounded-2xl border-white/10 p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-lg border border-[#D4AF6E]/40 bg-[#D4AF6E]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[#F4DFB4]">
                          {item.code}
                        </span>
                        <h4 className="text-sm font-medium text-[#F4F1EA]">{item.title}</h4>
                      </div>
                      <span className="font-mono text-xs text-emerald-300">
                        {item.queryType === 'ASK'
                          ? item.askAnswer
                            ? 'TRUE'
                            : 'FALSE'
                          : `${item.rowCount} ${item.queryType === 'CONSTRUCT' ? 'triples' : 'rows'}`}
                      </span>
                    </div>

                    {item.queryType === 'CONSTRUCT' ? (
                      <pre className="overflow-x-auto rounded-xl border border-white/8 bg-black/45 p-3 font-mono text-[11px] text-[#EBD09D]">
                        {item.turtle || '(No triples constructed)'}
                      </pre>
                    ) : item.queryType === 'ASK' ? (
                      <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2 font-mono text-xs text-emerald-200">
                        ASK Result: {item.askAnswer ? 'TRUE' : 'FALSE'}
                      </div>
                    ) : item.rows.length > 0 ? (
                      <div className="overflow-x-auto rounded-xl border border-white/8">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-white/[0.03] font-mono text-[10px] text-[#D4AF6E] uppercase">
                            <tr>
                              {item.headers.map((h) => (
                                <th key={h} className="px-3 py-2">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {item.rows.map((r, rIdx) => (
                              <tr key={rIdx} className="hover:bg-white/[0.02]">
                                {r.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-3 py-2">
                                    {renderCellBadge(item.headers[cIdx] || '', cell)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="font-mono text-xs text-slate-500">
                        (0 matching rows in {mode} mode)
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* SINGLE QUERY INSPECTOR (Q1–Q17) */
            <>
              <div className="luxury-panel rounded-3xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-[#D4AF6E]/50 bg-[#D4AF6E]/18 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#F7E5BE]">
                        {activeDescriptor.code}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-teal-200">
                        {activeDescriptor.rule}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
                        {activeDescriptor.queryType}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-3xl font-medium text-[#F4F1EA]">
                      {activeDescriptor.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9DAAB6]">
                      {activeDescriptor.summary}
                    </p>
                  </div>

                  {/* Live Row Count + Before/After Delta Badge */}
                  {result && !result.error && (
                    <div className="flex items-center gap-3 rounded-2xl border border-[#D4AF6E]/25 bg-[#070E15] px-4 py-2.5">
                      <div className="text-right">
                        <div className="font-mono text-[10px] text-[#8E9BA8] uppercase">
                          {result.queryType === 'CONSTRUCT' ? 'Triples Built' : 'Matched Rows'}
                        </div>
                        <div className="font-num text-2xl font-semibold text-[#F4F1EA]">
                          {result.rowCount}
                        </div>
                      </div>
                      {compareOtherCount !== null && compareOtherCount !== result.rowCount && (
                        <div className="border-l border-white/10 pl-3 font-mono text-[11px]">
                          <div className="text-slate-400">
                            {mode === 'reasoned' ? 'Before OWL' : 'After OWL'}
                          </div>
                          <div
                            className={
                              mode === 'reasoned' ? 'text-[#EBD09D]' : 'text-emerald-300'
                            }
                          >
                            {compareOtherCount} → {result.rowCount}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* INTERACTIVE CONTROLS FOR Q16 (SEVERITY) */}
                {selectedId === 16 && (
                  <div className="mt-5 space-y-3 rounded-2xl border border-[#D4AF6E]/25 bg-black/35 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-widest text-[#D4AF6E] uppercase">
                        Q16 Parameterized Input & Validation
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {['Critical', 'High', 'Moderate', 'Low', 'test'].map((preset) => (
                          <button
                            key={preset}
                            onClick={async () => {
                              setSeverityInput(preset)
                              setLoading(true)
                              const r = await hospitalApi.runSeverityQuery(preset, mode)
                              setResult(r)
                              setLoading(false)
                            }}
                            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                              preset === 'test'
                                ? 'border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                                : severityInput.toLowerCase() === preset.toLowerCase()
                                  ? 'border-[#D4AF6E]/60 bg-[#D4AF6E]/20 text-[#FAF0D7]'
                                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25'
                            }`}
                          >
                            {preset === 'test' ? 'Test Invalid ("test")' : preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault()
                        setLoading(true)
                        const r = await hospitalApi.runSeverityQuery(severityInput, mode)
                        setResult(r)
                        setLoading(false)
                      }}
                      className="flex gap-2"
                    >
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          type="text"
                          value={severityInput}
                          onChange={(e) => setSeverityInput(e.target.value)}
                          placeholder="Enter Critical, High, Moderate, Low (or invalid text to test validation)..."
                          className="w-full rounded-xl border border-white/12 bg-[#070E15] py-2.5 pr-3 pl-9 font-mono text-xs text-[#F4F1EA] outline-none focus:border-[#D4AF6E]/60"
                        />
                      </div>
                      <button
                        type="submit"
                        className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/50 bg-[#D4AF6E]/20 px-4 py-2 text-xs font-semibold text-[#FAF0D7] hover:bg-[#D4AF6E]/30"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Run Q16
                      </button>
                    </form>
                  </div>
                )}

                {/* INTERACTIVE CONTROLS FOR Q17 (MIN BPM) */}
                {selectedId === 17 && (
                  <div className="mt-5 space-y-3 rounded-2xl border border-[#D4AF6E]/25 bg-black/35 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-widest text-[#D4AF6E] uppercase">
                        Q17 Heart Rate Threshold (Validated 30–250 BPM)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {['70', '100', '110', '150', '999'].map((preset) => (
                          <button
                            key={preset}
                            onClick={async () => {
                              setBpmInput(preset)
                              setLoading(true)
                              const r = await hospitalApi.runBpmQuery(preset, mode)
                              setResult(r)
                              setLoading(false)
                            }}
                            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                              preset === '999'
                                ? 'border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                                : preset === '150'
                                  ? 'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                                  : bpmInput === preset
                                    ? 'border-[#D4AF6E]/60 bg-[#D4AF6E]/20 text-[#FAF0D7]'
                                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25'
                            }`}
                          >
                            {preset === '150'
                              ? '150 (Empty Test)'
                              : preset === '999'
                                ? '999 (Invalid Test)'
                                : `≥ ${preset} BPM`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={30}
                        max={250}
                        value={Math.max(30, Math.min(250, Number(bpmInput) || 100))}
                        onChange={(e) => setBpmInput(e.target.value)}
                        onMouseUp={async () => {
                          setLoading(true)
                          const r = await hospitalApi.runBpmQuery(bpmInput, mode)
                          setResult(r)
                          setLoading(false)
                        }}
                        className="luxury-slider flex-1"
                      />
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault()
                          setLoading(true)
                          const r = await hospitalApi.runBpmQuery(bpmInput, mode)
                          setResult(r)
                          setLoading(false)
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={bpmInput}
                          onChange={(e) => setBpmInput(e.target.value)}
                          className="w-24 rounded-xl border border-white/12 bg-[#070E15] px-3 py-2 text-center font-mono text-xs text-[#F4F1EA] outline-none focus:border-[#D4AF6E]/60"
                        />
                        <button
                          type="submit"
                          className="flex items-center gap-1.5 rounded-xl border border-[#D4AF6E]/50 bg-[#D4AF6E]/20 px-4 py-2 text-xs font-semibold text-[#FAF0D7] hover:bg-[#D4AF6E]/30"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Run Q17
                        </button>
                      </form>
                    </div>
                  </div>
                )}

                {/* SPARQL Source Code Accordion */}
                {result?.sparql && (
                  <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#04080C]">
                    <div className="flex items-center justify-between border-b border-white/8 px-4 py-2">
                      <button
                        onClick={() => setShowSparql((v) => !v)}
                        className="flex items-center gap-2 font-mono text-[11px] text-[#D4AF6E]"
                      >
                        <Code2 className="h-3.5 w-3.5" />
                        <span>{showSparql ? 'Hide' : 'Show'} SPARQL 1.1 Source</span>
                      </button>
                      <button
                        onClick={() => handleCopy(result.sparql)}
                        className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:border-[#D4AF6E]/40 hover:text-white"
                      >
                        {copied ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{copied ? 'Copied' : 'Copy SPARQL'}</span>
                      </button>
                    </div>
                    {showSparql && (
                      <pre className="max-h-48 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-[#CBD5E1]">
                        {result.sparql}
                      </pre>
                    )}
                  </div>
                )}
              </div>

              {/* EXECUTION RESULT OUTPUT PANEL */}
              <div className="luxury-panel rounded-3xl p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-[#D4AF6E] uppercase">
                    <TerminalSquare className="h-4 w-4" />
                    Query Output ({mode === 'reasoned' ? 'OWL 2 RL Reasoned' : 'Asserted Baseline'})
                  </span>
                  {loading && (
                    <span className="font-mono text-xs text-slate-400">Executing...</span>
                  )}
                </div>

                {!result ? null : result.error ? (
                  /* VALIDATION ERROR FEEDBACK */
                  <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/12 p-5">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                    <div>
                      <div className="font-mono text-xs font-semibold text-rose-200 uppercase">
                        Input Validation Guard Triggered
                      </div>
                      <p className="mt-1 font-mono text-xs text-rose-100/90">{result.error}</p>
                    </div>
                  </div>
                ) : result.queryType === 'ASK' ? (
                  /* Q14 ASK BOOLEAN VERDICT */
                  <div
                    className={`flex flex-col items-center justify-center rounded-2xl border p-10 text-center ${
                      result.askAnswer
                        ? 'border-emerald-400/35 bg-gradient-to-b from-emerald-500/15 to-transparent'
                        : 'border-rose-500/35 bg-gradient-to-b from-rose-500/15 to-transparent'
                    }`}
                  >
                    {result.askAnswer ? (
                      <CheckCircle2 className="h-14 w-14 text-emerald-300" />
                    ) : (
                      <XCircle className="h-14 w-14 text-rose-400" />
                    )}
                    <div className="mt-3 font-display text-5xl font-semibold tracking-wider text-[#F4F1EA]">
                      {result.askAnswer ? 'TRUE' : 'FALSE'}
                    </div>
                    <p className="mt-2 max-w-md text-xs text-[#9DAAB6]">
                      {result.askAnswer
                        ? 'Verified: Active CriticalCarePatient instances exist in the OWL 2 RL reasoned graph (Mahmoud, Nadia, Omar).'
                        : 'No explicit CriticalCarePatient triples exist in the unreasoned asserted graph — toggle OWL Reasoned ON to watch ASK flip to TRUE!'}
                    </p>
                  </div>
                ) : result.queryType === 'CONSTRUCT' ? (
                  /* Q15 CONSTRUCT TURTLE + TRIPLE CARDS */
                  <div className="space-y-4">
                    {result.constructedTriples && result.constructedTriples.length > 0 ? (
                      <>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          {result.constructedTriples.map((t, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-[#D4AF6E]/22 bg-[#070E15] p-3 font-mono text-[11px]"
                            >
                              <div className="text-[#F4F1EA]">hosp:{t.subject}</div>
                              <div className="my-1 text-[#D4AF6E]">→ hosp:{t.predicate}</div>
                              <div className="text-emerald-300">{t.object}</div>
                            </div>
                          ))}
                        </div>
                        <div className="overflow-hidden rounded-2xl border border-[#D4AF6E]/25 bg-[#04080C]">
                          <div className="flex items-center justify-between border-b border-white/8 px-4 py-2">
                            <span className="font-mono text-[10px] tracking-widest text-[#EBD09D] uppercase">
                              Constructed Turtle Subgraph ({result.rowCount} Triples)
                            </span>
                            <button
                              onClick={() => handleCopy(result.turtle || '')}
                              className="rounded-lg border border-white/10 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:border-[#D4AF6E]/45 hover:text-white"
                            >
                              Copy Turtle
                            </button>
                          </div>
                          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#EBD09D]">
                            {result.turtle}
                          </pre>
                        </div>
                      </>
                    ) : (
                      <div className="rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] p-8 text-center">
                        <p className="font-display text-2xl text-[#F4F1EA]">
                          0 Alert Triples Constructed in Asserted Mode
                        </p>
                        <p className="mt-1 text-xs text-[#9DAAB6]">
                          Switch to <span className="text-[#EBD09D]">OWL Reasoned (1,470)</span> to
                          materialize the 9-triple Critical Care Alert subgraph.
                        </p>
                      </div>
                    )}
                  </div>
                ) : result.rows.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-black/30 p-10 text-center">
                    <p className="font-display text-2xl text-[#F4F1EA]">
                      {result.emptyMessage || 'No Matching Records Found'}
                    </p>
                    <p className="mt-1.5 text-xs text-[#8E9BA8]">
                      {mode === 'asserted'
                        ? 'This query relies on RDFS/OWL 2 RL inference. Switch to OWL Reasoned (1,470) to see the inferred results!'
                        : 'Try adjusting your query parameter.'}
                    </p>
                  </div>
                ) : (
                  /* LUXURY FORMATTED DATA TABLE */
                  <div className="overflow-x-auto rounded-2xl border border-[#D4AF6E]/18 bg-[#060B11]/85">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#D4AF6E]/20 bg-[#D4AF6E]/[0.06] font-mono text-[10px] tracking-wider text-[#EBD09D] uppercase">
                        <tr>
                          <th className="w-10 px-4 py-3 text-center text-[#8E9BA8]">#</th>
                          {result.headers.map((h) => (
                            <th key={h} className="px-4 py-3">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {result.rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className="transition hover:bg-[#D4AF6E]/[0.04]"
                          >
                            <td className="px-4 py-3 text-center font-mono text-[11px] text-slate-500">
                              {rIdx + 1}
                            </td>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-4 py-3">
                                {renderCellBadge(result.headers[cIdx] || '', cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
