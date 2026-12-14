import { useEffect, useState } from 'react'
import { FaArrowRight, FaExchangeAlt, FaRoute } from 'react-icons/fa'
import { HiOutlineSparkles } from 'react-icons/hi2'
import { hospitalApi } from '../services/api'
import type { GraphNode3D, SemanticPathResponse } from '../types/hospital'
import { SpotlightCard } from './ReactBits'

interface SemanticPathFinderProps {
  nodes: GraphNode3D[]
}

const PRESET_PATHS = [
  {
    label: 'Omar → Smart Hospital (Transitive Shortcut)',
    source: 'Pat_Omar',
    target: 'Dept_Hospital',
  },
  {
    label: 'Nadia → Dr. Khaled (Inverse + Symmetric)',
    source: 'Pat_Nadia',
    target: 'Doc_Khaled',
  },
  {
    label: 'Nurse Mona → Heparin (Care Chain)',
    source: 'Nurse_Mona',
    target: 'Med_Heparin',
  },
  {
    label: 'Dr. Tarek → Cardiology Ward 305',
    source: 'Doc_Tarek',
    target: 'Room_Ward_305',
  },
]

export function SemanticPathFinder({ nodes }: SemanticPathFinderProps) {
  const [source, setSource] = useState('Pat_Omar')
  const [target, setTarget] = useState('Dept_Hospital')
  const [result, setResult] = useState<SemanticPathResponse | null>(null)
  const [loading, setLoading] = useState(false)

  const sortedNodes = [...nodes].sort((a, b) =>
    a.category === b.category
      ? a.label.localeCompare(b.label)
      : a.category.localeCompare(b.category)
  )

  const trace = async (src: string, tgt: string) => {
    setLoading(true)
    try {
      const data = await hospitalApi.findSemanticPath(src, tgt)
      setResult(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    trace(source, target)
  }, [source, target])

  return (
    <SpotlightCard className="rounded-2xl p-4 sm:rounded-3xl sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-[#D4AF6E] uppercase">
            <FaRoute className="h-3.5 w-3.5" />
            <span>Live RDF Shortest-Path Explorer · Powered by Final.py</span>
          </div>
          <h2 className="mt-1 font-display text-3xl font-medium text-[#F4F1EA]">
            Semantic Connection Tracer (Asserted vs. OWL 2 RL)
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs text-[#9DAAB6]">
            Select any two of the 43 hospital entities to trace their exact chain of RDF triples
            and see how OWL 2 RL axioms create shorter or cleaner forward inference paths.
          </p>
        </div>

        {/* Preset Demo Chips (smooth horizontal scroll on phones) */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
          {PRESET_PATHS.map((p) => (
            <button
              key={p.label}
              onClick={() => {
                setSource(p.source)
                setTarget(p.target)
              }}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-[11px] font-medium whitespace-nowrap transition ${
                source === p.source && target === p.target
                  ? 'border-[#D4AF6E]/60 bg-[#D4AF6E]/20 text-[#FAF0D7]'
                  : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-[#D4AF6E]/40'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Entity Selectors */}
      <div className="mt-5 grid grid-cols-1 items-center gap-3 md:grid-cols-11">
        <div className="md:col-span-5">
          <label className="mb-1 block font-mono text-[10px] tracking-widest text-[#8E9BA8] uppercase">
            Source Hospital Entity
          </label>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="w-full rounded-xl border border-[#D4AF6E]/28 bg-[#060C12] px-3.5 py-2.5 text-xs text-[#F4F1EA] outline-none focus:border-[#D4AF6E]"
          >
            {sortedNodes.map((n) => (
              <option key={n.id} value={n.id}>
                [{n.category.replace('Medical', '')}] {n.label} (hosp:{n.id})
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center md:col-span-1 md:pt-4">
          <button
            onClick={() => {
              const prev = source
              setSource(target)
              setTarget(prev)
            }}
            className="rounded-xl border border-[#D4AF6E]/35 bg-[#D4AF6E]/12 p-2.5 text-[#EBD09D] transition hover:bg-[#D4AF6E]/25"
            title="Swap Source & Target"
          >
            <FaExchangeAlt className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="md:col-span-5">
          <label className="mb-1 block font-mono text-[10px] tracking-widest text-[#8E9BA8] uppercase">
            Target Hospital Entity
          </label>
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full rounded-xl border border-[#D4AF6E]/28 bg-[#060C12] px-3.5 py-2.5 text-xs text-[#F4F1EA] outline-none focus:border-[#D4AF6E]"
          >
            {sortedNodes.map((n) => (
              <option key={n.id} value={n.id}>
                [{n.category.replace('Medical', '')}] {n.label} (hosp:{n.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison Results: OWL 2 RL Reasoned vs Asserted */}
      {loading ? (
        <div className="mt-5 rounded-2xl border border-white/10 p-6 text-center font-mono text-xs text-[#8E9BA8]">
          Traversing RDF Graph...
        </div>
      ) : (
        result && (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Reasoned OWL 2 RL Chain */}
            <div className="rounded-2xl border border-[#D4AF6E]/35 bg-[#D4AF6E]/[0.05] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-widest text-[#EBD09D] uppercase">
                  <HiOutlineSparkles className="h-3.5 w-3.5" />
                  OWL 2 RL Reasoned Path
                </span>
                <span className="rounded-full border border-[#D4AF6E]/40 bg-[#D4AF6E]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#FAF0D7]">
                  {result.reasoned.found
                    ? `${result.reasoned.hops} hops · ${result.reasoned.inferredHops} OWL inferred`
                    : 'No Path'}
                </span>
              </div>

              {result.reasoned.steps.length === 0 ? (
                <p className="font-mono text-xs text-[#8E9BA8]">
                  {source === target ? 'Same entity selected (0 hops).' : 'No connection found.'}
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-lg border border-white/15 bg-[#070E15] px-2.5 py-1 font-semibold text-[#F4F1EA]">
                    {result.source.label}
                  </span>
                  {result.reasoned.steps.map((st, i) => (
                    <span key={i} className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                          st.inferred
                            ? 'border-[#D4AF6E]/55 bg-[#D4AF6E]/20 text-[#FAF0D7]'
                            : 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
                        }`}
                      >
                        {st.inferred && <HiOutlineSparkles className="h-2.5 w-2.5" />}
                        <span>
                          {st.direction === 'reverse' ? '← ' : ''}
                          hosp:{st.predicate}
                        </span>
                        <FaArrowRight className="h-2.5 w-2.5" />
                      </span>
                      <span className="rounded-lg border border-white/15 bg-[#070E15] px-2.5 py-1 font-semibold text-[#F4F1EA]">
                        {st.toLabel}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Asserted Baseline Chain */}
            <div className="rounded-2xl border border-white/10 bg-[#060C12]/70 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-widest text-emerald-300 uppercase">
                  Asserted Baseline Path (291 Triples)
                </span>
                <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#9DAAB6]">
                  {result.asserted.found ? `${result.asserted.hops} hops` : 'No Path'}
                </span>
              </div>

              {result.asserted.steps.length === 0 ? (
                <p className="font-mono text-xs text-[#8E9BA8]">
                  {source === target ? 'Same entity selected (0 hops).' : 'No connection found.'}
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-lg border border-white/12 bg-white/[0.03] px-2.5 py-1 font-medium text-[#F4F1EA]">
                    {result.source.label}
                  </span>
                  {result.asserted.steps.map((st, i) => (
                    <span key={i} className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-200">
                        <span>
                          {st.direction === 'reverse' ? '← ' : ''}
                          hosp:{st.predicate}
                        </span>
                        <FaArrowRight className="h-2.5 w-2.5" />
                      </span>
                      <span className="rounded-lg border border-white/12 bg-white/[0.03] px-2.5 py-1 font-medium text-[#F4F1EA]">
                        {st.toLabel}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}
    </SpotlightCard>
  )
}
