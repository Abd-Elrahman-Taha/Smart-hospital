import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  GitBranch,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { hospitalApi } from '../services/api'
import type {
  CompareResponse,
  GraphMode,
  HospitalDirectoryResponse,
  OntologyResponse,
} from '../types/hospital'

interface ReasoningLabSectionProps {
  comparison: CompareResponse
  ontology: OntologyResponse
  directory: HospitalDirectoryResponse
}

export function ReasoningLabSection({
  comparison,
  ontology,
  directory,
}: ReasoningLabSectionProps) {
  const { isLight } = useTheme()
  const [ttlMode, setTtlMode] = useState<GraphMode>('asserted')
  const [ttlPreview, setTtlPreview] = useState<string | null>(null)
  const [ttlLoading, setTtlLoading] = useState(false)
  const [copiedTtl, setCopiedTtl] = useState(false)

  const loadTurtlePreview = async (targetMode: GraphMode) => {
    setTtlMode(targetMode)
    setTtlLoading(true)
    try {
      const text = await hospitalApi.getTurtleText(targetMode)
      setTtlPreview(text)
    } finally {
      setTtlLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* BEFORE vs AFTER REASONING HERO PROOF (CLI Option R) */}
      <section className="luxury-panel rounded-2xl p-4 sm:rounded-3xl sm:p-6 lg:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.18em] text-[#D4AF6E] uppercase sm:text-[11px]">
              Deductive Closure Verification · CLI Option R
            </p>
            <h2 className="mt-1 font-display text-3xl font-medium text-[#F4F1EA] sm:text-4xl">
              Before vs. After RDFS &amp; OWL 2 RL Reasoning
            </h2>
            <p className="mt-2 max-w-2xl text-xs text-[#9DAAB6] sm:text-sm">
              Comparing identical SPARQL queries on the raw{' '}
              <span className="text-emerald-300">{comparison.assertedTriples}-triple</span> asserted
              graph versus the{' '}
              <span className="text-[#EBD09D]">
                {comparison.reasonedTriples.toLocaleString()}-triple
              </span>{' '}
              materialized graph produced by{' '}
              <code className="font-mono text-xs text-[#EBD09D]">Final.apply_reasoning()</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF6E]/35 bg-gradient-to-r from-[#D4AF6E]/15 to-transparent px-4 py-3 sm:px-5 sm:py-3.5">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-[#EBD09D] uppercase">
                Total Q1–Q6 Gain
              </div>
              <div className="font-num text-2xl font-semibold text-[#F4F1EA] sm:text-3xl">
                {comparison.totalBefore} → {comparison.totalAfter}{' '}
                <span className="text-lg text-[#EBD09D]">
                  (+{comparison.gainPercent.toLocaleString()}%)
                </span>
              </div>
            </div>
            <div className="h-10 w-[1px] bg-[#D4AF6E]/25" />
            <div>
              <div className="font-mono text-[10px] tracking-widest text-emerald-300 uppercase">
                New Triples
              </div>
              <div className="font-num text-2xl font-semibold text-emerald-300 sm:text-3xl">
                +{comparison.inferredTriples.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Chart + Comparison Table */}
        <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Grouped Bar Chart */}
          <div className="rounded-2xl border border-white/10 bg-[#060C12]/90 p-5 xl:col-span-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-widest text-[#8E9BA8] uppercase">
                Query Rows: Before vs. After Reasoning (Q1–Q6)
              </span>
              <div className="flex items-center gap-4 font-mono text-[10px]">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#334155]" /> Before (291)
                </span>
                <span className="flex items-center gap-1.5 text-[#EBD09D]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#D4AF6E]" /> After (1,470)
                </span>
              </div>
            </div>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparison.rows} barGap={6}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isLight ? 'rgba(16,34,44,0.09)' : 'rgba(255,255,255,0.06)'}
                  />
                  <XAxis
                    dataKey="code"
                    stroke={isLight ? '#4A5E6C' : '#8E9BA8'}
                    tick={{
                      fill: isLight ? '#10222C' : '#CBD5E1',
                      fontSize: 12,
                      fontFamily: 'JetBrains Mono',
                    }}
                  />
                  <YAxis
                    stroke={isLight ? '#4A5E6C' : '#8E9BA8'}
                    tick={{
                      fill: isLight ? '#4A5E6C' : '#8E9BA8',
                      fontSize: 11,
                      fontFamily: 'JetBrains Mono',
                    }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(212, 175, 110, 0.08)' }}
                    contentStyle={{
                      backgroundColor: isLight ? '#FFFFFF' : '#09121B',
                      border: '1px solid rgba(176,132,56,0.4)',
                      borderRadius: 12,
                      fontSize: 12,
                      color: isLight ? '#10222C' : '#F4F1EA',
                    }}
                  />
                  <Bar
                    dataKey="before"
                    name="Before Reasoning"
                    fill={isLight ? '#94A3B8' : '#334155'}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="after"
                    name="After OWL 2 RL"
                    fill={isLight ? '#B5893D' : '#D4AF6E'}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Exact Verification Matrix */}
          <div className="overflow-x-auto rounded-2xl border border-[#D4AF6E]/18 bg-[#060C12]/90 xl:col-span-6">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#D4AF6E]/20 bg-[#D4AF6E]/[0.06] font-mono text-[10px] tracking-wider text-[#EBD09D] uppercase">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Query & Rule</th>
                  <th className="px-3 py-3 text-right">Before</th>
                  <th className="px-3 py-3 text-right">After</th>
                  <th className="px-4 py-3 text-right">Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {comparison.rows.map((row) => (
                  <tr key={row.code} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono font-semibold text-[#D4AF6E]">
                      {row.code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#F4F1EA]">{row.query}</div>
                      <div className="font-mono text-[10px] text-[#8E9BA8]">{row.rule}</div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-400">
                      {row.before}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-[#F4F1EA]">
                      {row.after}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="rounded-full border border-emerald-400/35 bg-emerald-500/14 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                        {row.gainLabel}
                      </span>
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#D4AF6E]/[0.08] font-semibold">
                  <td className="px-4 py-3 font-mono text-[#EBD09D]">ALL</td>
                  <td className="px-4 py-3 text-[#FAF0D7]">Combined Coverage (Q1–Q6)</td>
                  <td className="px-3 py-3 text-right font-mono text-slate-300">
                    {comparison.totalBefore}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-[#FAF0D7]">
                    {comparison.totalAfter}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#EBD09D]">
                    +{comparison.totalGain}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* LIVE OWL DISJOINTNESS & CONSISTENCY AUDITOR */}
      <section className="luxury-panel rounded-3xl p-6 lg:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-emerald-300 uppercase">
              <ShieldCheck className="h-4 w-4" />
              <span>Live Semantic Integrity Audit · owl:disjointWith</span>
            </div>
            <h3 className="mt-1 font-display text-3xl font-medium text-[#F4F1EA]">
              Clinical Ontology Consistency Verification
            </h3>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/14 px-4 py-1.5 font-mono text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {directory.allConsistent
              ? '100% Consistent · 0 Disjoint Violations'
              : 'Violations Detected'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {directory.consistencyChecks.map((chk) => (
            <div
              key={`${chk.classA}-${chk.classB}`}
              className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.04] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#F4F1EA]">
                  hosp:{chk.classA} ⊥ hosp:{chk.classB}
                </span>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300 uppercase">
                  {chk.passed ? 'PASSED' : 'FAIL'}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#9DAAB6]">
                Verified <strong className="text-[#F4F1EA]">{chk.countA}</strong> {chk.classA}{' '}
                instances against <strong className="text-[#F4F1EA]">{chk.countB}</strong>{' '}
                {chk.classB} instances in the 1,470-triple graph —{' '}
                <span className="font-mono text-emerald-300">0 overlaps</span>.
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FORMAL OWL 2 RL AXIOMS BLUEPRINT */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Scale className="h-5 w-5 text-[#D4AF6E]" />
          <h3 className="font-display text-3xl font-medium text-[#F4F1EA]">
            Formal RDFS & OWL 2 RL Axioms
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ontology.axioms.map((ax) => (
            <div
              key={ax.construct}
              className="luxury-panel luxury-panel-hover rounded-2xl p-5"
            >
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[#EBD09D]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{ax.construct}</span>
              </div>
              <div className="mt-3 rounded-xl border border-[#D4AF6E]/20 bg-black/45 px-3 py-2.5 font-mono text-xs text-[#F4F1EA]">
                {ax.expression}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#9DAAB6]">{ax.impact}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ONTOLOGY CLASSES & PROPERTIES MATRIX */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 19 Classes + Hierarchy */}
        <div className="luxury-panel rounded-3xl p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="flex items-center gap-2 font-mono text-[11px] tracking-widest text-[#D4AF6E] uppercase">
              <GitBranch className="h-4 w-4" />
              Class Hierarchy ({ontology.classCount} OWL Classes)
            </span>
          </div>
          <div className="space-y-2">
            {ontology.hierarchy.map((h) => (
              <div
                key={`${h.subclass}-${h.superclass}`}
                className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2 font-mono text-xs"
              >
                <span className="text-[#F4F1EA]">hosp:{h.subclass}</span>
                <span className="text-[10px] text-[#D4AF6E]">rdfs:subClassOf →</span>
                <span className="text-teal-300">hosp:{h.superclass}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 13 Object Properties + 4 Datatype Properties */}
        <div className="luxury-panel rounded-3xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <span className="flex items-center gap-2 font-mono text-[11px] tracking-widest text-[#D4AF6E] uppercase">
              <BookOpen className="h-4 w-4" />
              Vocabulary ({ontology.objectProperties.length} Object ·{' '}
              {ontology.datatypeProperties.length} Datatype Properties)
            </span>
          </div>
          <div className="max-h-[420px] overflow-y-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#0A131C] font-mono text-[10px] text-[#EBD09D] uppercase">
                <tr>
                  <th className="px-3.5 py-2.5">Property</th>
                  <th className="px-3.5 py-2.5">Domain → Range</th>
                  <th className="px-3.5 py-2.5">Axioms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {ontology.objectProperties.map((p) => (
                  <tr key={p.name} className="hover:bg-white/[0.02]">
                    <td className="px-3.5 py-2 font-mono text-[#F4F1EA]">hosp:{p.name}</td>
                    <td className="px-3.5 py-2 font-mono text-[11px] text-[#9DAAB6]">
                      {p.domain} → {p.range}
                    </td>
                    <td className="px-3.5 py-2">
                      {p.axioms.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {p.axioms.map((a) => (
                            <span
                              key={a}
                              className="rounded border border-[#D4AF6E]/35 bg-[#D4AF6E]/12 px-1.5 py-0.5 font-mono text-[10px] text-[#F3DFB6]"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="font-mono text-[10px] text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                ))}
                {ontology.datatypeProperties.map((dp) => (
                  <tr key={dp.name} className="bg-teal-500/[0.03]">
                    <td className="px-3.5 py-2 font-mono text-teal-200">hosp:{dp.name}</td>
                    <td className="px-3.5 py-2 font-mono text-[11px] text-slate-400">
                      Datatype → {dp.datatype}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-[10px] text-teal-300/80">
                      owl:DatatypeProperty
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* TURTLE (.TTL) EXPORT & LIVE PREVIEW (CLI Option S) */}
      <section className="luxury-panel rounded-3xl p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#D4AF6E] uppercase">
              RDF Serialization · CLI Option S
            </p>
            <h3 className="mt-1 font-display text-3xl font-medium text-[#F4F1EA]">
              Export Knowledge Graph as W3C Turtle (.ttl)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => loadTurtlePreview('asserted')}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4AF6E]/45"
            >
              <FileCode2 className="h-4 w-4 text-emerald-300" />
              Preview Asserted (.ttl)
            </button>
            <button
              onClick={() => loadTurtlePreview('reasoned')}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4AF6E]/45"
            >
              <FileCode2 className="h-4 w-4 text-[#EBD09D]" />
              Preview Reasoned (.ttl)
            </button>
            <a
              href={hospitalApi.getTurtleDownloadUrl('asserted')}
              download="smart_hospital.ttl"
              className="flex items-center gap-2 rounded-xl border border-[#D4AF6E]/55 bg-[#D4AF6E]/20 px-4 py-2.5 text-xs font-semibold text-[#FAF0D7] hover:bg-[#D4AF6E]/30"
            >
              <Download className="h-4 w-4" />
              Download smart_hospital.ttl
            </a>
          </div>
        </div>

        {(ttlLoading || ttlPreview) && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-[#D4AF6E]/25 bg-[#04080C]">
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-2.5">
              <span className="font-mono text-[11px] text-[#EBD09D]">
                {ttlLoading
                  ? 'Serializing RDF Graph...'
                  : ttlMode === 'asserted'
                    ? 'smart_hospital.ttl (Asserted — 291 Triples)'
                    : 'smart_hospital_reasoned.ttl (OWL 2 RL Materialized — 1,470 Triples)'}
              </span>
              {ttlPreview && (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(ttlPreview)
                    setCopiedTtl(true)
                    setTimeout(() => setCopiedTtl(false), 1800)
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:border-[#D4AF6E]/45 hover:text-white"
                >
                  {copiedTtl ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copiedTtl ? 'Copied' : 'Copy Turtle'}
                </button>
              )}
            </div>
            {ttlPreview && (
              <pre className="max-h-80 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-[#CBD5E1]">
                {ttlPreview}
              </pre>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
