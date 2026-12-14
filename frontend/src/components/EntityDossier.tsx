import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  HeartPulse,
  Link2,
  Sparkles,
  X,
} from 'lucide-react'
import type { GraphEdge3D, GraphMode, GraphNode3D } from '../types/hospital'
import { EcgWaveform } from './EcgWaveform'

interface EntityDossierProps {
  node: GraphNode3D | null
  allNodes: GraphNode3D[]
  edges: GraphEdge3D[]
  mode: GraphMode
  onClose: () => void
  onSelectNode: (nodeId: string) => void
}

const CATEGORY_ACCENT: Record<string, string> = {
  Patient: 'border-rose-400/35 bg-rose-500/12 text-rose-200',
  Doctor: 'border-teal-400/35 bg-teal-500/12 text-teal-200',
  Nurse: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200',
  Room: 'border-sky-400/35 bg-sky-500/12 text-sky-200',
  Department: 'border-[#D4AF6E]/40 bg-[#D4AF6E]/14 text-[#F2DCAD]',
  MedicalDevice: 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200',
  MedicalCondition: 'border-amber-400/35 bg-amber-500/12 text-amber-200',
  Treatment: 'border-indigo-400/35 bg-indigo-500/12 text-indigo-200',
  Medication: 'border-violet-400/35 bg-violet-500/12 text-violet-200',
}

export function EntityDossier({
  node,
  allNodes,
  edges,
  mode,
  onClose,
  onSelectNode,
}: EntityDossierProps) {
  const nodeMap = new Map(allNodes.map((n) => [n.id, n]))

  const visibleEdges = node
    ? edges.filter(
        (e) =>
          (e.source === node.id || e.target === node.id) &&
          (mode === 'reasoned' || !e.inferred)
      )
    : []

  const assertedEdges = visibleEdges.filter((e) => !e.inferred)
  const inferredEdges = visibleEdges.filter((e) => e.inferred)

  return (
    <AnimatePresence>
      {node && (
        <>
          {/* Mobile backdrop tap-to-close */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm md:hidden"
          />
          <motion.aside
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="luxury-panel fixed inset-x-3 top-16 bottom-20 z-50 flex flex-col overflow-hidden rounded-2xl border-[#D4AF6E]/35 md:absolute md:inset-auto md:top-4 md:right-4 md:bottom-4 md:z-30 md:w-[345px]"
          >
          {/* Header */}
          <div className="border-b border-[#D4AF6E]/15 bg-gradient-to-b from-[#D4AF6E]/[0.08] to-transparent p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-wider uppercase ${
                      CATEGORY_ACCENT[node.category] || 'border-white/15 bg-white/5 text-slate-200'
                    }`}
                  >
                    {node.category}
                  </span>
                  {node.isCriticalCare && mode === 'reasoned' && (
                    <span className="rounded-full border border-rose-500/45 bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] text-rose-200 uppercase">
                      ICU Critical
                    </span>
                  )}
                  {node.isUntypedSource && (
                    <span className="rounded-full border border-[#D4AF6E]/45 bg-[#D4AF6E]/18 px-2 py-0.5 font-mono text-[10px] text-[#F5DFAF] uppercase">
                      Untyped Source
                    </span>
                  )}
                </div>
                <h3 className="font-display text-2xl font-semibold tracking-wide text-[#F4F1EA]">
                  {node.label}
                </h3>
                <p className="font-mono text-[11px] text-[#8E9BA8]">hosp:{node.id}</p>
              </div>

              <button
                onClick={onClose}
                className="rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-slate-400 transition hover:border-[#D4AF6E]/40 hover:text-white"
                title="Close Dossier"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
            {/* Live ECG if Patient or Device has BPM */}
            {node.heartRateBpm !== null && (
              <div className="rounded-xl border border-white/10 bg-black/35 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                    <HeartPulse
                      className={`h-3.5 w-3.5 ${
                        node.heartRateBpm > 100 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    />
                    Clinical IoT Telemetry
                  </span>
                  <span
                    className={`font-mono text-sm font-semibold ${
                      node.heartRateBpm > 100 ? 'text-rose-400' : 'text-emerald-300'
                    }`}
                  >
                    {node.heartRateBpm} BPM
                  </span>
                </div>
                <EcgWaveform
                  bpm={node.heartRateBpm}
                  critical={node.heartRateBpm > 100}
                  height={38}
                />
              </div>
            )}

            {/* RDF Types: Asserted vs OWL Inferred */}
            <div className="space-y-2.5 rounded-xl border border-[#D4AF6E]/15 bg-[#080F16]/80 p-3">
              <div className="font-mono text-[10px] tracking-widest text-[#D4AF6E] uppercase">
                Semantic Classification (rdf:type)
              </div>

              <div>
                <div className="mb-1 text-[10px] text-slate-400">Asserted in Source Graph</div>
                <div className="flex flex-wrap gap-1.5">
                  {node.assertedTypes.length > 0 ? (
                    node.assertedTypes.map((t) => (
                      <span
                        key={t}
                        className="rounded-md border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-200"
                      >
                        hosp:{t}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-200 italic">
                      None — Intentionally Untyped
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center gap-1 text-[10px] text-[#EBD09D]">
                  <Sparkles className="h-3 w-3" />
                  <span>
                    OWL 2 RL + RDFS Inferred{' '}
                    {mode === 'asserted' ? '(Switch Reasoning ON to activate)' : ''}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {mode === 'reasoned' && node.inferredTypes.length > 0 ? (
                    node.inferredTypes.map((t) => (
                      <span
                        key={t}
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${
                          t === 'CriticalCarePatient'
                            ? 'border-rose-400/45 bg-rose-500/18 text-rose-200'
                            : 'border-[#D4AF6E]/40 bg-[#D4AF6E]/15 text-[#F6E3BC]'
                        }`}
                      >
                        + hosp:{t}
                      </span>
                    ))
                  ) : (
                    <span className="font-mono text-[10px] text-slate-500">
                      {mode === 'asserted'
                        ? `${node.inferredTypes.length} inferred types hidden in Asserted mode`
                        : 'No additional inferred superclasses'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Literal Properties */}
            {Object.keys(node.properties).length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <div className="font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                  Attributes & Literals
                </div>
                <div className="divide-y divide-white/5">
                  {Object.entries(node.properties).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-1.5">
                      <span className="font-mono text-[11px] text-slate-400">{k}</span>
                      <span className="font-medium text-[#F4F1EA]">
                        {k === 'treatmentCost' ? `${Number(v).toLocaleString()} EGP` : String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Inferred Relationships (Champagne Gold) */}
            {mode === 'reasoned' && inferredEdges.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-[#EBD09D] uppercase">
                    <Sparkles className="h-3 w-3" />
                    Inferred Links ({inferredEdges.length})
                  </span>
                </div>
                <div className="space-y-1.5">
                  {inferredEdges.map((e) => {
                    const isOutgoing = e.source === node.id
                    const otherId = isOutgoing ? e.target : e.source
                    const otherNode = nodeMap.get(otherId)
                    return (
                      <button
                        key={e.id}
                        onClick={() => onSelectNode(otherId)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#D4AF6E]/25 bg-[#D4AF6E]/[0.07] px-2.5 py-2 text-left transition hover:border-[#D4AF6E]/55 hover:bg-[#D4AF6E]/15"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] text-[#EBD09D]">
                            {isOutgoing ? `→ hosp:${e.predicate}` : `← hosp:${e.predicate}`}
                          </div>
                          <div className="truncate font-medium text-[#F4F1EA]">
                            {otherNode?.label || otherId}
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#D4AF6E]" />
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Asserted Relationships (Surgical Emerald) */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-emerald-300/90 uppercase">
                <Link2 className="h-3 w-3" />
                Asserted Links ({assertedEdges.length})
              </div>
              <div className="space-y-1.5">
                {assertedEdges.map((e) => {
                  const isOutgoing = e.source === node.id
                  const otherId = isOutgoing ? e.target : e.source
                  const otherNode = nodeMap.get(otherId)
                  return (
                    <button
                      key={e.id}
                      onClick={() => onSelectNode(otherId)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/8 bg-white/[0.025] px-2.5 py-2 text-left transition hover:border-emerald-400/40 hover:bg-emerald-500/[0.07]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] text-emerald-300/80">
                          {isOutgoing ? `→ hosp:${e.predicate}` : `← hosp:${e.predicate}`}
                        </div>
                        <div className="truncate font-medium text-[#F4F1EA]">
                          {otherNode?.label || otherId}
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
