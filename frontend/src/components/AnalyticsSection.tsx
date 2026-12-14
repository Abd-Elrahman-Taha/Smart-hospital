import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  FaChartPie,
  FaCoins,
  FaHeartbeat,
  FaHospitalAlt,
  FaProjectDiagram,
  FaUserMd,
} from 'react-icons/fa'
import { useTheme } from '../context/ThemeContext'
import type { AnalyticsResponse, CompareResponse } from '../types/hospital'
import { CountUp, SpotlightCard } from './ReactBits'

interface AnalyticsSectionProps {
  analytics: AnalyticsResponse
  comparison: CompareResponse
}

const PIE_COLORS = ['#B5893D', '#0D8A7B', '#E11D48', '#0284C7', '#7C3AED']

export function AnalyticsSection({
  analytics,
  comparison,
}: AnalyticsSectionProps) {
  const { isLight } = useTheme()
  const TOOLTIP_STYLE = {
    backgroundColor: isLight ? '#FFFFFF' : '#081018',
    border: '1px solid rgba(176, 132, 56, 0.42)',
    borderRadius: 12,
    fontSize: 12,
    color: isLight ? '#10222C' : '#F4F1EA',
  }
  const GRID_STROKE = isLight ? 'rgba(16, 34, 44, 0.09)' : 'rgba(255,255,255,0.06)'
  const AXIS_TICK = isLight ? '#10222C' : '#F4F1EA'
  const AXIS_MUTED = isLight ? '#4A5E6C' : '#8E9BA8'
  const totalCost = analytics.treatmentCosts.reduce((sum, x) => sum + x.costEgp, 0)
  const avgCriticalBpm =
    analytics.avgBpmBySeverity.find((s) => s.severity === 'Critical')?.avgBpm || 112

  return (
    <div className="space-y-7">
      {/* Executive Header + Animated CountUp Summary Strip */}
      <div className="luxury-panel rounded-2xl p-5 sm:rounded-3xl sm:p-6 lg:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end lg:gap-6">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.18em] text-[#D4AF6E] uppercase sm:text-[11px]">
              Live React Graphs · Computed Directly from Final.py SPARQL Aggregations
            </p>
            <h2 className="mt-1 font-display text-3xl font-medium text-[#F4F1EA] sm:text-4xl">
              Clinical Telemetry &amp; Semantic Analytics Suite
            </h2>
            <p className="mt-2 max-w-2xl text-xs text-[#9DAAB6] sm:text-sm">
              Visualizing Q9 cardiac alerts, Q11 physician caseloads, Q12 EGP treatment billing,
              Q13 severity–BPM correlation, and OWL 2 RL knowledge expansion in real time.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
            <div className="rounded-2xl border border-[#D4AF6E]/25 bg-[#060C12] px-4 py-3 text-center">
              <div className="font-mono text-[9px] tracking-widest text-[#8E9BA8] uppercase">
                Total Billing
              </div>
              <div className="mt-1 font-num text-xl font-semibold text-[#EBD09D] sm:text-2xl">
                <CountUp to={totalCost} suffix=" EGP" />
              </div>
            </div>
            <div className="rounded-2xl border border-rose-500/25 bg-[#060C12] px-4 py-3 text-center">
              <div className="font-mono text-[9px] tracking-widest text-[#8E9BA8] uppercase">
                ICU Mean BPM
              </div>
              <div className="mt-1 font-num text-xl font-semibold text-rose-400 sm:text-2xl">
                <CountUp to={avgCriticalBpm} suffix=" BPM" />
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-400/25 bg-[#060C12] px-4 py-3 text-center">
              <div className="font-mono text-[9px] tracking-widest text-[#8E9BA8] uppercase">
                OWL Expansion
              </div>
              <div className="mt-1 font-num text-xl font-semibold text-emerald-300 sm:text-2xl">
                <CountUp to={comparison.inferredTriples} prefix="+" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Interactive Luxury Charts Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* CHART 1: Q12 Treatment Cost per Patient (EGP) */}
        <SpotlightCard className="rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF6E]/35 bg-[#D4AF6E]/12">
                <FaCoins className="h-4 w-4 text-[#EBD09D]" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-medium text-[#F4F1EA]">
                  Treatment Billing per Patient (Q12)
                </h3>
                <p className="font-mono text-[10px] text-[#8E9BA8]">
                  GROUP BY + SUM · Egyptian Pounds (EGP)
                </p>
              </div>
            </div>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.treatmentCosts}
                layout="vertical"
                margin={{ left: 10, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis
                  type="number"
                  stroke="#8E9BA8"
                  tick={{ fill: AXIS_MUTED, fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="patient"
                  stroke="#8E9BA8"
                  tick={{ fill: AXIS_TICK, fontSize: 12 }}
                  width={76}
                />
                <Tooltip
                  formatter={(v) => [`${Number(v).toLocaleString()} EGP`, 'Total Cost']}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Bar dataKey="costEgp" radius={[0, 8, 8, 0]}>
                  {analytics.treatmentCosts.map((entry, idx) => (
                    <Cell
                      key={entry.patient}
                      fill={idx < 2 ? '#D4AF6E' : idx < 4 ? '#1FB8A6' : '#64748B'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>

        {/* CHART 2: Live Patient Heart Rate Telemetry + 100 BPM Threshold (Q9 / Q17) */}
        <SpotlightCard className="rounded-3xl p-6" spotlightColor="rgba(244, 63, 94, 0.14)">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/12">
                <FaHeartbeat className="h-4 w-4 text-rose-400" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-medium text-[#F4F1EA]">
                  IoT Cardiac Telemetry vs. Alert Line (Q9)
                </h3>
                <p className="font-mono text-[10px] text-[#8E9BA8]">
                  Live Device BPM · Red Dashed Threshold = 100 BPM
                </p>
              </div>
            </div>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.patientVitals}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis dataKey="patient" stroke={AXIS_MUTED} tick={{ fill: AXIS_TICK, fontSize: 12 }} />
                <YAxis domain={[0, 140]} stroke={AXIS_MUTED} tick={{ fill: AXIS_MUTED, fontSize: 11 }} />
                <Tooltip
                  formatter={(v) => [`${v} BPM`, 'Heart Rate']}
                  contentStyle={TOOLTIP_STYLE}
                />
                <ReferenceLine
                  y={100}
                  stroke="#F43F5E"
                  strokeDasharray="5 4"
                  label={{
                    value: '100 BPM Alert',
                    fill: '#FDA4AF',
                    fontSize: 10,
                    position: 'insideTopRight',
                  }}
                />
                <Bar dataKey="bpm" radius={[8, 8, 0, 0]}>
                  {analytics.patientVitals.map((entry) => (
                    <Cell
                      key={entry.patient}
                      fill={entry.bpm > 100 ? '#F43F5E' : '#1FB8A6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>

        {/* CHART 3: Q13 Average BPM by Condition Severity */}
        <SpotlightCard className="rounded-3xl p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/12">
              <FaProjectDiagram className="h-4 w-4 text-amber-300" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-medium text-[#F4F1EA]">
                Severity–Heart Rate Physiological Correlation (Q13)
              </h3>
              <p className="font-mono text-[10px] text-[#8E9BA8]">
                GROUP BY ?sev + AVG(?bpm) · Confirms Clinical Escalation
              </p>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.avgBpmBySeverity}>
                <defs>
                  <linearGradient id="bpmGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4AF6E" stopOpacity={0.48} />
                    <stop offset="95%" stopColor="#D4AF6E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis dataKey="severity" stroke={AXIS_MUTED} tick={{ fill: AXIS_TICK, fontSize: 12 }} />
                <YAxis domain={[50, 130]} stroke={AXIS_MUTED} tick={{ fill: AXIS_MUTED, fontSize: 11 }} />
                <Tooltip
                  formatter={(v) => [`${v} BPM`, 'Average BPM']}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Area
                  type="monotone"
                  dataKey="avgBpm"
                  stroke="#EBD09D"
                  strokeWidth={2.5}
                  fill="url(#bpmGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>

        {/* CHART 4: Q11 Physician Caseload Donut + Legend */}
        <SpotlightCard className="rounded-3xl p-6" spotlightColor="rgba(31, 184, 166, 0.14)">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-400/35 bg-teal-500/12">
              <FaUserMd className="h-4 w-4 text-teal-300" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-medium text-[#F4F1EA]">
                Physician Patient Caseload (Q11 · owl:inverseOf)
              </h3>
              <p className="font-mono text-[10px] text-[#8E9BA8]">
                GROUP BY + COUNT(DISTINCT ?p) via Inferred hasPrimaryDoctor
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.doctorCaseload}
                    dataKey="patients"
                    nameKey="fullName"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {analytics.doctorCaseload.map((d, idx) => (
                      <Cell key={d.doctor} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {analytics.doctorCaseload.map((d, idx) => (
                <div
                  key={d.doctor}
                  className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.025] px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-[#F4F1EA]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {d.fullName}
                  </span>
                  <span className="font-mono font-semibold text-[#EBD09D]">
                    {d.patients} {d.patients === 1 ? 'patient' : 'patients'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </SpotlightCard>

        {/* CHART 5: Triple Materialization Breakdown (291 vs 1,179) */}
        <SpotlightCard className="rounded-3xl p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF6E]/35 bg-[#D4AF6E]/12">
              <FaChartPie className="h-4 w-4 text-[#EBD09D]" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-medium text-[#F4F1EA]">
                RDF Knowledge Expansion Ratio (5.05×)
              </h3>
              <p className="font-mono text-[10px] text-[#8E9BA8]">
                291 Asserted Source Triples vs. 1,179 Materialized OWL 2 RL Facts
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-[230px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.tripleBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {analytics.tripleBreakdown.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3">
              {analytics.tripleBreakdown.map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border border-white/8 bg-white/[0.025] p-3.5"
                >
                  <div className="flex items-center gap-2 text-xs text-[#9DAAB6]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </div>
                  <div className="mt-1 font-num text-2xl font-semibold text-[#F4F1EA]">
                    {item.value.toLocaleString()}{' '}
                    <span className="text-sm font-normal text-[#9DAAB6]">triples</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SpotlightCard>

        {/* CHART 6: 43 Domain Entities by Category */}
        <SpotlightCard className="rounded-3xl p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/12">
              <FaHospitalAlt className="h-4 w-4 text-sky-300" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-medium text-[#F4F1EA]">
                Smart Hospital Entity Architecture (43 Nodes)
              </h3>
              <p className="font-mono text-[10px] text-[#8E9BA8]">
                Distribution of Asserted Domain Instances Across 9 Clinical Categories
              </p>
            </div>
          </div>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.entityDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis
                  dataKey="category"
                  stroke="#8E9BA8"
                  tick={{ fill: AXIS_TICK, fontSize: 10 }}
                />
                <YAxis allowDecimals={false} stroke="#8E9BA8" tick={{ fill: '#8E9BA8', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Instances" fill="#1FB8A6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>
      </div>
    </div>
  )
}
