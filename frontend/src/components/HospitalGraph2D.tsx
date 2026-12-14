import { useMemo, useState } from 'react'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  FaHeartbeat,
  FaHospitalAlt,
  FaNotesMedical,
  FaPills,
  FaProcedures,
  FaSyringe,
  FaUserMd,
  FaUserNurse,
} from 'react-icons/fa'
import { HiOutlineSparkles } from 'react-icons/hi2'
import { MdMonitorHeart } from 'react-icons/md'
import type {
  EntityCategory,
  Graph3DResponse,
  GraphMode,
  GraphNode3D,
} from '../types/hospital'
import { useTheme } from '../context/ThemeContext'
import { EntityDossier } from './EntityDossier'

type SubgraphFilter = 'all' | 'icu' | 'care' | 'departments' | 'iot'

interface HospitalFlowData extends Record<string, unknown> {
  node: GraphNode3D
  mode: GraphMode
  highlighted: boolean
  dimmed: boolean
  isLight: boolean
}

// Curated clean hierarchical 2D positions so zero nodes overlap!
const POS_2D: Record<string, { x: number; y: number }> = {
  // Tier 1: Department Hierarchy Tree
  Dept_Hospital: { x: 640, y: 20 },
  Dept_GeneralMedicine: { x: 640, y: 120 },
  Dept_Cardiology: { x: 340, y: 220 },
  Dept_Neurology: { x: 940, y: 220 },
  Dept_InterventionalCardio: { x: 160, y: 320 },
  Dept_Neurosurgery: { x: 1120, y: 320 },

  // Tier 2: Doctors
  Doc_Ahmed: { x: 110, y: 445 },
  Doc_Tarek: { x: 380, y: 445 },
  Doc_Sara: { x: 650, y: 445 },
  Doc_Laila: { x: 920, y: 445 },
  Doc_Khaled: { x: 1180, y: 445 },

  // Tier 3: Hospital Rooms
  Room_ICU_101: { x: 140, y: 585 },
  Room_Ward_305: { x: 420, y: 585 },
  Room_Clinic_201: { x: 680, y: 585 },
  Room_Ward_410: { x: 930, y: 585 },
  Room_ICU_102: { x: 1180, y: 585 },

  // Tier 4: Patients
  Pat_Mahmoud: { x: 30, y: 735 },
  Pat_Nadia: { x: 255, y: 735 },
  Pat_Youssef: { x: 485, y: 735 },
  Pat_Salma: { x: 710, y: 735 },
  Pat_Hoda: { x: 935, y: 735 },
  Pat_Omar: { x: 1165, y: 735 },

  // Tier 5: Nurses & IoT Telemetry Devices
  Dev_ECG_01: { x: 10, y: 890 },
  Nurse_Mona: { x: 195, y: 890 },
  Dev_Cardio_03: { x: 375, y: 890 },
  Dev_ECG_02: { x: 560, y: 890 },
  Nurse_Dina: { x: 745, y: 890 },
  Dev_Clinic_04: { x: 930, y: 890 },
  Nurse_Hana: { x: 1105, y: 890 },
  Dev_Neuro_01: { x: 1280, y: 890 },

  // Tier 6: Conditions, Treatments & Medications
  Cond_MyocardialInf: { x: 40, y: 1035 },
  Treat_Angioplasty: { x: 245, y: 1035 },
  Med_Heparin: { x: 445, y: 1035 },
  Cond_Arrhythmia: { x: 625, y: 1035 },
  Treat_ECGMonitor: { x: 825, y: 1035 },
  Cond_Hypertension: { x: 1025, y: 1035 },
  Treat_Consult: { x: 1225, y: 1035 },

  Cond_Migraine: { x: 180, y: 1145 },
  Med_Sumatriptan: { x: 410, y: 1145 },
  Treat_BrainMRI: { x: 640, y: 1145 },
  Cond_Stroke: { x: 870, y: 1145 },
  Treat_Thrombolysis: { x: 1080, y: 1145 },
  Med_Alteplase: { x: 1290, y: 1145 },
}

const CATEGORY_HEX: Record<EntityCategory, string> = {
  Department: '#E0BE7C',
  Room: '#38BDF8',
  Patient: '#F43F5E',
  Doctor: '#2DD4BF',
  Nurse: '#6EE7B7',
  MedicalDevice: '#22D3EE',
  MedicalCondition: '#F59E0B',
  Treatment: '#818CF8',
  Medication: '#C084FC',
  Entity: '#94A3B8',
}

function CategoryIcon({ category, color }: { category: EntityCategory; color: string }) {
  const style = { color }
  switch (category) {
    case 'Department':
      return <FaHospitalAlt className="h-3.5 w-3.5 shrink-0" style={style} />
    case 'Room':
      return <FaProcedures className="h-3.5 w-3.5 shrink-0" style={style} />
    case 'Patient':
      return <FaHeartbeat className="h-3.5 w-3.5 shrink-0" style={style} />
    case 'Doctor':
      return <FaUserMd className="h-3.5 w-3.5 shrink-0" style={style} />
    case 'Nurse':
      return <FaUserNurse className="h-3.5 w-3.5 shrink-0" style={style} />
    case 'MedicalDevice':
      return <MdMonitorHeart className="h-4 w-4 shrink-0" style={style} />
    case 'MedicalCondition':
      return <FaNotesMedical className="h-3.5 w-3.5 shrink-0" style={style} />
    case 'Treatment':
      return <FaSyringe className="h-3.5 w-3.5 shrink-0" style={style} />
    case 'Medication':
      return <FaPills className="h-3.5 w-3.5 shrink-0" style={style} />
    default:
      return <FaHospitalAlt className="h-3.5 w-3.5 shrink-0" style={style} />
  }
}

function LuxuryEntityNode({ data }: NodeProps<Node<HospitalFlowData>>) {
  const { node, mode, highlighted, dimmed, isLight } = data
  const isCriticalReasoned = node.isCriticalCare && mode === 'reasoned'
  const isNadia = node.id === 'Pat_Nadia'
  const color =
    node.category === 'Patient' && !isCriticalReasoned
      ? node.isUntypedSource && mode === 'asserted'
        ? '#64748B'
        : isLight
          ? '#1E3A4C'
          : '#E2E8F0'
      : node.category === 'Room' && node.isIcuRoom
        ? '#E11D48'
        : CATEGORY_HEX[node.category] || '#94A3B8'

  return (
    <div
      className={`min-w-[162px] rounded-xl border px-3 py-2 shadow-lg backdrop-blur-md transition-all ${
        isLight ? 'bg-white/95' : 'bg-[#081018]/95'
      } ${
        highlighted
          ? 'scale-105 border-[#D4AF6E] shadow-[0_0_24px_rgba(212,175,110,0.45)]'
          : isCriticalReasoned
            ? 'border-rose-500/55 shadow-[0_0_18px_rgba(244,63,94,0.22)]'
            : 'border-[#D4AF6E]/30 hover:border-[#D4AF6E]/65'
      }`}
      style={{
        opacity: dimmed ? 0.25 : 1,
        borderLeftWidth: 3,
        borderLeftColor: color,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2 !w-2 !border-[#05090D] !bg-[#D4AF6E]"
      />
      <div className="flex items-center gap-2">
        <CategoryIcon category={node.category} color={color} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[11px] font-semibold text-[#F4F1EA]">{node.label}</div>
          <div className="flex items-center gap-1.5 font-mono text-[9px] text-[#8E9BA8]">
            <span>{node.category.replace('Medical', '')}</span>
            {node.heartRateBpm !== null && (
              <span
                className={
                  node.heartRateBpm > 100 ? 'font-semibold text-rose-400' : 'text-emerald-300'
                }
              >
                · {node.heartRateBpm} BPM
              </span>
            )}
          </div>
        </div>
      </div>

      {isNadia && (
        <div className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[#D4AF6E]/45 bg-[#D4AF6E]/15 px-1.5 py-0.5 font-mono text-[8.5px] text-[#F5DFAF]">
          <HiOutlineSparkles className="h-2.5 w-2.5" />
          <span>{mode === 'reasoned' ? 'OWL CriticalCarePatient' : 'Untyped Source'}</span>
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-[#05090D] !bg-[#1FB8A6]"
      />
    </div>
  )
}

const nodeTypes = { luxuryEntity: LuxuryEntityNode }

interface HospitalGraph2DProps {
  graphData: Graph3DResponse
  mode: GraphMode
  onModeChange: (mode: GraphMode) => void
}

export function HospitalGraph2D({
  graphData,
  mode,
  onModeChange,
}: HospitalGraph2DProps) {
  const { isLight } = useTheme()
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [filter, setFilter] = useState<SubgraphFilter>('all')

  const nodeMap = useMemo(
    () => new Map(graphData.nodes.map((n) => [n.id, n])),
    [graphData.nodes]
  )

  const filteredNodeIds = useMemo(() => {
    const keep = new Set<string>()
    graphData.nodes.forEach((n) => {
      if (filter === 'all') keep.add(n.id)
      else if (filter === 'icu') {
        if (
          n.isCriticalCare ||
          n.isIcuRoom ||
          n.id === 'Doc_Ahmed' ||
          n.id === 'Doc_Khaled' ||
          n.id === 'Dev_ECG_01' ||
          n.id === 'Dev_Cardio_03' ||
          n.id === 'Dev_Neuro_01'
        ) {
          keep.add(n.id)
        }
      } else if (filter === 'care') {
        if (n.category === 'Doctor' || n.category === 'Nurse' || n.category === 'Patient') {
          keep.add(n.id)
        }
      } else if (filter === 'departments') {
        if (n.category === 'Department' || n.category === 'Room') {
          keep.add(n.id)
        }
      } else if (filter === 'iot') {
        if (
          n.category === 'Patient' ||
          n.category === 'MedicalDevice' ||
          n.category === 'MedicalCondition'
        ) {
          keep.add(n.id)
        }
      }
    })
    return keep
  }, [graphData.nodes, filter])

  const connectedSet = useMemo(() => {
    if (!selectedNodeId) return null
    const s = new Set<string>([selectedNodeId])
    graphData.edges.forEach((e) => {
      if (mode === 'asserted' && e.inferred) return
      if (e.source === selectedNodeId) s.add(e.target)
      if (e.target === selectedNodeId) s.add(e.source)
    })
    return s
  }, [selectedNodeId, graphData.edges, mode])

  const flowNodes: Node<HospitalFlowData>[] = useMemo(() => {
    return graphData.nodes
      .filter((n) => filteredNodeIds.has(n.id))
      .map((n, idx) => {
        const pos = POS_2D[n.id] || { x: (idx % 6) * 220, y: Math.floor(idx / 6) * 140 }
        return {
          id: n.id,
          type: 'luxuryEntity',
          position: pos,
          data: {
            node: n,
            mode,
            highlighted: selectedNodeId === n.id,
            dimmed: connectedSet !== null && !connectedSet.has(n.id),
            isLight,
          },
        }
      })
  }, [graphData.nodes, filteredNodeIds, mode, selectedNodeId, connectedSet, isLight])

  const flowEdges: Edge[] = useMemo(() => {
    return graphData.edges
      .filter((e) => {
        if (!filteredNodeIds.has(e.source) || !filteredNodeIds.has(e.target)) return false
        if (e.inferred && mode === 'asserted') return false
        return true
      })
      .map((e) => {
        const isFocusEdge =
          selectedNodeId !== null && (e.source === selectedNodeId || e.target === selectedNodeId)
        const dimmed = selectedNodeId !== null && !isFocusEdge
        const goldColor = isLight ? '#A87928' : '#E5C27D'
        const tealColor = isLight ? '#0D8A7B' : '#1FB8A6'
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: isFocusEdge || filter !== 'all' ? `hosp:${e.predicate}` : undefined,
          animated: e.inferred,
          style: {
            stroke: e.inferred ? goldColor : tealColor,
            strokeWidth: isFocusEdge ? 2.4 : e.inferred ? 1.7 : 1.25,
            strokeDasharray: e.inferred ? '6 4' : undefined,
            opacity: dimmed ? 0.12 : isFocusEdge ? 1 : e.inferred ? 0.9 : 0.55,
          },
          labelStyle: {
            fill: e.inferred
              ? isLight
                ? '#785114'
                : '#FAF0D7'
              : isLight
                ? '#0B6E61'
                : '#A7F3D0',
            fontSize: 10,
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 600,
          },
          labelBgStyle: {
            fill: isLight ? '#FFFFFF' : '#070E16',
            fillOpacity: 0.94,
          },
          labelBgPadding: [4, 2] as [number, number],
          labelBgBorderRadius: 6,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 14,
            height: 14,
            color: e.inferred ? goldColor : tealColor,
          },
        }
      })
  }, [graphData.edges, filteredNodeIds, mode, selectedNodeId, filter, isLight])

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) || null : null

  return (
    <div className="luxury-panel flex w-full flex-col overflow-hidden rounded-3xl border-[#D4AF6E]/25">
      {/* React Flow Cockpit Header */}
      <div className="flex flex-col gap-2.5 border-b border-[#D4AF6E]/15 bg-[#060C12]/95 px-3 py-2.5 sm:px-4 sm:py-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-1 items-center rounded-xl border border-[#D4AF6E]/30 bg-[#04080D] p-1 sm:flex-none">
            <button
              onClick={() => onModeChange('asserted')}
              className={`flex-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition sm:flex-none sm:px-3 sm:text-xs ${
                mode === 'asserted'
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/45'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Asserted ({graphData.stats.assertedTriples})
            </button>
            <button
              onClick={() => onModeChange('reasoned')}
              className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition sm:flex-none sm:px-3 sm:text-xs ${
                mode === 'reasoned'
                  ? 'bg-[#D4AF6E]/22 text-[#FAF0D7] ring-1 ring-[#D4AF6E]/55'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <HiOutlineSparkles className="h-3.5 w-3.5 shrink-0 text-[#EBD09D]" />
              <span>OWL ({graphData.stats.reasonedTriples.toLocaleString()})</span>
            </button>
          </div>

          <span className="hidden font-mono text-[10px] text-[#8E9BA8] sm:inline">
            {flowNodes.length} nodes · {flowEdges.length} directed RDF edges
          </span>
        </div>

        {/* Sub-Graph View Presets (smooth horizontal scroll on phones) */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-[#081018] p-1">
          {(
            [
              ['all', 'Full Hospital'],
              ['icu', 'ICU & Nadia'],
              ['care', 'Care Roster'],
              ['departments', 'Dept Tree'],
              ['iot', 'IoT Vitals'],
            ] as Array<[SubgraphFilter, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                setFilter(id)
                setSelectedNodeId(id === 'icu' ? 'Pat_Nadia' : null)
              }}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition ${
                filter === id
                  ? 'bg-[#D4AF6E]/22 text-[#FAF0D7] ring-1 ring-[#D4AF6E]/45'
                  : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive React Flow Canvas */}
      <div
        className={`relative h-[430px] w-full sm:h-[540px] lg:h-[640px] ${
          isLight ? 'bg-[#F3EFE6]' : 'bg-[#04080C]'
        }`}
      >
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.16 }}
          minZoom={0.28}
          maxZoom={1.75}
          onNodeClick={(_, n) => setSelectedNodeId(n.id)}
          onPaneClick={() => setSelectedNodeId(null)}
          proOptions={{ hideAttribution: true }}
        >
          <Background
            color={isLight ? 'rgba(154, 113, 44, 0.22)' : 'rgba(212, 175, 110, 0.12)'}
            gap={28}
            size={1.2}
          />
          <Controls showInteractive={false} />
          <MiniMap
            className="hidden sm:block"
            nodeColor={(n) => {
              const d = n.data as HospitalFlowData | undefined
              return d ? CATEGORY_HEX[d.node.category] || '#D4AF6E' : '#D4AF6E'
            }}
            maskColor={isLight ? 'rgba(244, 240, 232, 0.72)' : 'rgba(5, 9, 13, 0.72)'}
          />
        </ReactFlow>

        <EntityDossier
          node={selectedNode}
          allNodes={graphData.nodes}
          edges={graphData.edges}
          mode={mode}
          onClose={() => setSelectedNodeId(null)}
          onSelectNode={(id) => setSelectedNodeId(id)}
        />
      </div>

      {/* Bottom Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D4AF6E]/15 bg-[#060C12]/95 px-4 py-2.5 font-mono text-[10px] text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5 text-emerald-300">
            <span className="h-[2px] w-5 bg-teal-400" />
            Solid Teal: Asserted RDF Triple
          </span>
          <span className="flex items-center gap-1.5 text-[#EBD09D]">
            <span className="h-[2px] w-5 border-t-2 border-dashed border-[#E5C27D]" />
            Animated Gold: OWL 2 RL Inferred Triple
          </span>
        </div>
        <span>Drag nodes · Scroll to zoom · Click any node to highlight its semantic neighborhood</span>
      </div>
    </div>
  )
}
