import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  FaArrowRight,
  FaBrain,
  FaCube,
  FaHeartbeat,
  FaProjectDiagram,
  FaShieldAlt,
  FaTerminal,
  FaChartLine,
} from 'react-icons/fa'
import { HiOutlineSparkles } from 'react-icons/hi2'
import type {
  Graph3DResponse,
  GraphMode,
  NavTab,
  OverviewResponse,
} from '../types/hospital'
import { HospitalGraph2D } from './HospitalGraph2D'
import { type CameraPresetKey, HospitalGraph3D } from './HospitalGraph3D'
import { CountUp, ShinyText, SpotlightCard } from './ReactBits'
import { SemanticPathFinder } from './SemanticPathFinder'

interface OverviewSectionProps {
  overview: OverviewResponse
  graphData: Graph3DResponse
  mode: GraphMode
  onModeChange: (mode: GraphMode) => void
  onNavigate: (tab: NavTab) => void
  externalFocusNodeId: string | null
  externalPreset: CameraPresetKey | null
  onExternalActionHandled: () => void
  onSpotlightNadia: () => void
}

export function OverviewSection({
  overview,
  graphData,
  mode,
  onModeChange,
  onNavigate,
  externalFocusNodeId,
  externalPreset,
  onExternalActionHandled,
  onSpotlightNadia,
}: OverviewSectionProps) {
  const [graphView, setGraphView] = useState<'3d' | '2d'>('3d')
  const { metrics, nadiaSpotlight } = overview

  return (
    <div className="space-y-8">
      {/* Editorial Luxury Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="luxury-hero relative overflow-hidden rounded-2xl p-5 sm:rounded-3xl sm:p-7 lg:p-10"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#D4AF6E]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-teal-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF6E]/30 bg-[#D4AF6E]/[0.08] px-3.5 py-1 text-[11px] tracking-[0.18em] uppercase">
              <HiOutlineSparkles className="h-3.5 w-3.5 text-[#EBD09D]" />
              <ShinyText text="W3C RDF · RDFS · OWL 2 RL · Zero-Terminal Observatory" />
            </div>

            <h1 className="font-display text-3xl leading-[1.1] font-medium tracking-tight text-[#F4F1EA] sm:text-5xl lg:text-[54px]">
              Precision Clinical{' '}
              <span className="text-champagne-gradient italic">Semantic Intelligence</span>
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-[#9DAAB6] sm:text-base">
              An interactive 3D &amp; 2D architectural observatory for{' '}
              <span className="text-[#F4F1EA]">Smart Hospital Medical Center</span>. Powered live
              by your untouched <code className="font-mono text-xs text-[#EBD09D]">Final.py</code>{' '}
              deductive engine — every option, query, input, and clinical graph runs directly in
              your browser.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <button
              onClick={() => {
                setGraphView('3d')
                onSpotlightNadia()
              }}
              className="group flex w-full items-center justify-center gap-2 rounded-2xl border border-[#D4AF6E]/55 bg-gradient-to-r from-[#D4AF6E]/25 to-[#EBD09D]/12 px-4 py-3 text-xs font-semibold tracking-wide text-[#FAF0D7] shadow-[0_0_32px_-10px_rgba(212,175,110,0.65)] transition hover:border-[#EBD09D] hover:from-[#D4AF6E]/35 sm:w-auto sm:px-5"
            >
              <HiOutlineSparkles className="h-4 w-4 shrink-0 text-[#EBD09D]" />
              <span>Spotlight Nadia Inference in 3D</span>
              <FaArrowRight className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
            <button
              onClick={() => onNavigate('command')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 px-4 py-3 text-xs font-semibold text-emerald-100 transition hover:border-emerald-300/60 hover:bg-emerald-500/20 sm:w-auto sm:px-5"
            >
              <FaTerminal className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span>Open Web Command Deck</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* 4 React Bits SpotlightCard + CountUp KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SpotlightCard className="rounded-2xl border-[#D4AF6E]/25 p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tracking-[0.14em] text-[#8E9BA8] uppercase">
              Semantic Knowledge Base
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D4AF6E]/25 bg-[#D4AF6E]/10">
              <FaBrain className="h-4 w-4 text-[#EBD09D]" />
            </div>
          </div>
          <div className="mt-3 font-num text-3xl font-semibold text-[#F4F1EA] sm:text-4xl">
            <CountUp
              to={mode === 'reasoned' ? metrics.reasonedTriples : metrics.assertedTriples}
            />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#8E9BA8]">
            {mode === 'reasoned'
              ? `+${metrics.inferredTriples.toLocaleString()} OWL/RDFS inferred triples (${metrics.expansionRatio}×)`
              : `Asserted baseline · Toggle Reasoning for +${metrics.inferredTriples.toLocaleString()} facts`}
          </p>
        </SpotlightCard>

        <SpotlightCard
          className="rounded-2xl border-rose-500/25 p-5"
          spotlightColor="rgba(244, 63, 94, 0.14)"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tracking-[0.14em] text-[#8E9BA8] uppercase">
              Auto-Classified ICU Patients
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10">
              <FaShieldAlt className="h-4 w-4 text-rose-400" />
            </div>
          </div>
          <div className="mt-3 font-num text-3xl font-semibold text-[#F4F1EA] sm:text-4xl">
            <CountUp to={metrics.criticalCareCount} /> / {metrics.totalPatients}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#8E9BA8]">
            Derived via CriticalCarePatient ≡ Patient ∩ ∃admittedTo.ICURoom
          </p>
        </SpotlightCard>

        <SpotlightCard
          className="rounded-2xl border-emerald-400/20 p-5"
          spotlightColor="rgba(31, 184, 166, 0.14)"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tracking-[0.14em] text-[#8E9BA8] uppercase">
              Reasoning Query Amplification
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/10">
              <FaChartLine className="h-4 w-4 text-emerald-300" />
            </div>
          </div>
          <div className="mt-3 font-num text-3xl font-semibold text-[#F4F1EA] sm:text-4xl">
            <CountUp to={metrics.queryGainPercent} prefix="+" suffix="%" />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#8E9BA8]">
            Q1–Q6 coverage expanded from {metrics.queryGainBefore} → {metrics.queryGainAfter}{' '}
            verified answers
          </p>
        </SpotlightCard>

        <SpotlightCard
          className="rounded-2xl border-rose-400/20 p-5"
          spotlightColor="rgba(244, 63, 94, 0.14)"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tracking-[0.14em] text-[#8E9BA8] uppercase">
              Peak Clinical IoT Telemetry
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/10">
              <FaHeartbeat className="h-4 w-4 text-rose-300" />
            </div>
          </div>
          <div className="mt-3 font-num text-3xl font-semibold text-[#F4F1EA] sm:text-4xl">
            <CountUp to={metrics.maxHeartRateBpm} suffix=" BPM" />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#8E9BA8]">
            {metrics.highHeartRateAlerts} active alerts (&gt;100 BPM) ·{' '}
            {metrics.totalBillingEgp.toLocaleString()} EGP total billing
          </p>
        </SpotlightCard>
      </section>

      {/* DUAL GRAPH OBSERVATORY: 3D THREE.JS CONSTELLATION ↔ 2D REACT FLOW GRAPH */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#D4AF6E] uppercase">
              {graphView === '3d'
                ? 'Three.js + React Three Fiber 3D Spatial Observatory'
                : 'React Flow Interactive 2D Semantic Node-Edge Graph'}
            </p>
            <h2 className="font-display text-3xl font-medium text-[#F4F1EA]">
              Hospital Knowledge Constellation ({graphData.stats.nodeCount} Entities ·{' '}
              {mode === 'reasoned'
                ? `${graphData.stats.assertedEdgeCount + graphData.stats.inferredEdgeCount} Active Arcs`
                : `${graphData.stats.assertedEdgeCount} Asserted Arcs`}
              )
            </h2>
          </div>

          {/* 3D vs 2D React Graph Switcher */}
          <div className="flex w-full items-center gap-1 rounded-2xl border border-[#D4AF6E]/30 bg-[#070E16] p-1 sm:w-auto">
            <button
              onClick={() => setGraphView('3d')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition sm:flex-none sm:px-3.5 ${
                graphView === '3d'
                  ? 'bg-gradient-to-r from-[#D4AF6E]/28 to-[#EBD09D]/14 text-[#FAF0D7] ring-1 ring-[#D4AF6E]/55'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FaCube className="h-3.5 w-3.5 shrink-0 text-[#EBD09D]" />
              <span>3D Observatory</span>
            </button>
            <button
              onClick={() => setGraphView('2d')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition sm:flex-none sm:px-3.5 ${
                graphView === '2d'
                  ? 'bg-teal-500/22 text-teal-100 ring-1 ring-teal-400/50'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FaProjectDiagram className="h-3.5 w-3.5 shrink-0 text-teal-300" />
              <span>2D React Flow</span>
            </button>
          </div>
        </div>

        {/* Keep 3D mounted cleanly so switching 3D <-> 2D has zero WebGL context tear-down */}
        <div className={graphView === '3d' ? 'block' : 'hidden'}>
          <HospitalGraph3D
            graphData={graphData}
            mode={mode}
            onModeChange={onModeChange}
            externalFocusNodeId={externalFocusNodeId}
            externalPreset={externalPreset}
            onExternalActionHandled={onExternalActionHandled}
          />
        </div>

        {graphView === '2d' && (
          <HospitalGraph2D
            graphData={graphData}
            mode={mode}
            onModeChange={onModeChange}
          />
        )}
      </section>

      {/* Multi-Step Inference Walkthrough: Pat_Nadia */}
      <SpotlightCard className="rounded-3xl p-6 lg:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-[#EBD09D] uppercase">
              <HiOutlineSparkles className="h-3.5 w-3.5" />
              <span>Multi-Step Deductive Proof · hosp:Pat_Nadia</span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-medium text-[#F4F1EA]">
              How OWL 2 RL Autonomously Classifies an Untyped Patient
            </h2>
          </div>

          <button
            onClick={() => {
              setGraphView('3d')
              onSpotlightNadia()
            }}
            className="flex items-center gap-2 rounded-xl border border-[#D4AF6E]/40 bg-[#D4AF6E]/12 px-4 py-2 text-xs font-medium text-[#F5E0B5] transition hover:border-[#EBD09D] hover:bg-[#D4AF6E]/22"
          >
            <span>Inspect Nadia in 3D</span>
            <FaArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {nadiaSpotlight.steps.map((s) => (
            <div
              key={s.step}
              className="relative flex flex-col justify-between rounded-2xl border border-[#D4AF6E]/18 bg-[#070E16]/85 p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#D4AF6E]">
                    STEP 0{s.step}
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF6E]" />
                </div>
                <h3 className="mt-2 font-display text-2xl font-medium text-[#F4F1EA]">
                  {s.label}
                </h3>
                <div className="mt-2.5 rounded-lg border border-[#D4AF6E]/20 bg-black/40 px-3 py-2 font-mono text-[11px] text-[#EBD09D]">
                  {s.axiom}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#9DAAB6]">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </SpotlightCard>

      {/* Live Semantic Shortest-Path Connection Tracer */}
      <SemanticPathFinder nodes={graphData.nodes} />
    </div>
  )
}
