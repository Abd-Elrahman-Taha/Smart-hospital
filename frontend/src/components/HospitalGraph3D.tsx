import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  OrbitControls,
  QuadraticBezierLine,
  Sparkles,
} from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  Compass,
  Eye,
  EyeOff,
  Layers,
  Pause,
  Play,
  Sparkles as SparklesIcon,
  Tag,
} from 'lucide-react'
import type {
  EntityCategory,
  Graph3DResponse,
  GraphEdge3D,
  GraphMode,
  GraphNode3D,
} from '../types/hospital'
import { useTheme } from '../context/ThemeContext'
import { EntityDossier } from './EntityDossier'

export type CameraPresetKey = 'overview' | 'icu' | 'nadia' | 'doctors' | 'departments'

interface CameraTarget {
  position: [number, number, number]
  target: [number, number, number]
}

const CAMERA_PRESETS: Record<CameraPresetKey, { label: string; view: CameraTarget }> = {
  overview: {
    label: 'Constellation',
    view: { position: [12.8, 6.0, 14.2], target: [0, 0.3, 0] },
  },
  icu: {
    label: 'ICU Wing',
    view: { position: [0.0, 2.5, 11.4], target: [0.0, 0.0, 3.6] },
  },
  nadia: {
    label: 'Nadia Proof',
    view: { position: [-0.6, 1.7, 10.6], target: [-0.8, -0.1, 4.3] },
  },
  doctors: {
    label: 'Doctor Network',
    view: { position: [0.4, 4.8, 9.4], target: [-0.4, 1.6, 1.4] },
  },
  departments: {
    label: 'Departments',
    view: { position: [7.6, 7.6, 8.2], target: [0, 3.6, 0] },
  },
}

const CATEGORY_COLORS: Record<EntityCategory, string> = {
  Department: '#E0BE7C',
  Room: '#38BDF8',
  Patient: '#F4F1EA',
  Doctor: '#2DD4BF',
  Nurse: '#6EE7B7',
  MedicalDevice: '#22D3EE',
  MedicalCondition: '#F59E0B',
  Treatment: '#818CF8',
  Medication: '#C084FC',
  Entity: '#94A3B8',
}

const ALL_CATEGORIES: EntityCategory[] = [
  'Department',
  'Room',
  'Patient',
  'Doctor',
  'Nurse',
  'MedicalDevice',
  'MedicalCondition',
  'Treatment',
  'Medication',
]

function getNodeColor(node: GraphNode3D, mode: GraphMode): string {
  if (node.category === 'Patient') {
    if (node.isUntypedSource && mode === 'asserted') return '#64748B'
    if (node.isCriticalCare && mode === 'reasoned') return '#F43F5E'
    return '#F4F1EA'
  }
  if (node.category === 'Room' && node.isIcuRoom) return '#FB7185'
  if (node.category === 'MedicalCondition') {
    const sev = String(node.properties.severityLevel || '')
    if (sev === 'Critical') return '#F43F5E'
    if (sev === 'High') return '#F59E0B'
    if (sev === 'Moderate') return '#D4AF6E'
    return '#38BDF8'
  }
  return CATEGORY_COLORS[node.category] || '#94A3B8'
}

// -----------------------------------------------------------------------------
// Pure WebGL Canvas2D Sprite Label (Zero ReactDOM Portals = Zero React 19 Errors
// & Never Overlaps Slide-Over Dossier or HUD Toolbars!)
// -----------------------------------------------------------------------------
function SpriteBadge({
  text,
  badge,
  variant,
  position,
  isLight,
}: {
  text: string
  badge?: string
  variant: 'active' | 'nadia' | 'critical' | 'default'
  position: [number, number, number]
  isLight: boolean
}) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const dpr = 2
    const padX = 24
    const height = 54

    if (!ctx) {
      const tex = new THREE.CanvasTexture(canvas)
      return { texture: tex, aspect: 3 }
    }

    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif'
    const mainWidth = ctx.measureText(text).width
    ctx.font = '600 18px "JetBrains Mono", monospace'
    const badgeWidth = badge ? ctx.measureText(badge).width + 16 : 0
    const width = Math.max(120, Math.ceil(mainWidth + badgeWidth + padX * 2))

    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    // Rounded pill path
    const r = height / 2
    ctx.beginPath()
    ctx.roundRect(1.5, 1.5, width - 3, height - 3, r)

    if (isLight) {
      if (variant === 'active') {
        ctx.fillStyle = 'rgba(255, 253, 249, 0.97)'
        ctx.strokeStyle = 'rgba(154, 113, 44, 0.95)'
        ctx.lineWidth = 2.4
      } else if (variant === 'nadia') {
        ctx.fillStyle = 'rgba(255, 250, 240, 0.96)'
        ctx.strokeStyle = 'rgba(154, 113, 44, 0.85)'
        ctx.lineWidth = 2.1
      } else if (variant === 'critical') {
        ctx.fillStyle = 'rgba(255, 245, 247, 0.95)'
        ctx.strokeStyle = 'rgba(190, 18, 60, 0.78)'
        ctx.lineWidth = 2
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.93)'
        ctx.strokeStyle = 'rgba(154, 113, 44, 0.45)'
        ctx.lineWidth = 1.6
      }
    } else if (variant === 'active') {
      ctx.fillStyle = 'rgba(10, 18, 27, 0.94)'
      ctx.strokeStyle = 'rgba(235, 208, 157, 0.9)'
      ctx.lineWidth = 2.2
    } else if (variant === 'nadia') {
      ctx.fillStyle = 'rgba(20, 18, 14, 0.92)'
      ctx.strokeStyle = 'rgba(235, 208, 157, 0.78)'
      ctx.lineWidth = 2
    } else if (variant === 'critical') {
      ctx.fillStyle = 'rgba(24, 10, 16, 0.90)'
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)'
      ctx.lineWidth = 1.8
    } else {
      ctx.fillStyle = 'rgba(8, 15, 23, 0.84)'
      ctx.strokeStyle = 'rgba(212, 175, 110, 0.34)'
      ctx.lineWidth = 1.5
    }
    ctx.fill()
    ctx.stroke()

    // Main label text
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = isLight
      ? variant === 'critical'
        ? '#9F1239'
        : '#10222C'
      : variant === 'active' || variant === 'nadia'
        ? '#FAF0D7'
        : variant === 'critical'
          ? '#FFE4E6'
          : '#E8EEF5'
    ctx.fillText(text, padX, height / 2 + 0.5)

    // Optional BPM / OWL micro-badge
    if (badge) {
      ctx.font = '600 18px "JetBrains Mono", monospace'
      ctx.fillStyle = isLight
        ? variant === 'nadia'
          ? '#8C6220'
          : variant === 'critical'
            ? '#BE123C'
            : '#0B6E61'
        : variant === 'nadia'
          ? '#F3D082'
          : variant === 'critical'
            ? '#FDA4AF'
            : '#5EEAD4'
      ctx.fillText(badge, padX + mainWidth + 14, height / 2 + 0.5)
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.needsUpdate = true
    return { texture: tex, aspect: width / height }
  }, [text, badge, variant, isLight])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  const spriteHeight = variant === 'active' ? 0.36 : 0.33

  return (
    <sprite position={position} scale={[spriteHeight * aspect, spriteHeight, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  )
}

// -----------------------------------------------------------------------------
// Error Boundary for WebGL Resilience
// -----------------------------------------------------------------------------
class WebGLErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }
  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Gracefully fallback if WebGL context cannot initialize
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
          <p className="font-display text-2xl text-[#F4F1EA]">
            3D WebGL Observatory Unavailable in Current Browser Context
          </p>
          <p className="mt-2 max-w-md text-xs text-slate-400">
            All clinical suites, SPARQL queries, and Before/After reasoning labs remain fully operational.
          </p>
        </div>
      )
    }
    return this.props.children
  }
}

// -----------------------------------------------------------------------------
// Architectural Luxury Floor Pavilion
// -----------------------------------------------------------------------------
function ArchitecturalPavilion({ isLight }: { isLight: boolean }) {
  const ringRef = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.035
    }
  })

  return (
    <group position={[0, -4.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <group ref={ringRef}>
        {[3.2, 5.8, 8.6, 11.4].map((radius, idx) => (
          <mesh key={radius}>
            <ringGeometry args={[radius - 0.02, radius + 0.02, 96]} />
            <meshBasicMaterial
              color={
                isLight
                  ? idx % 2 === 0
                    ? '#A87928'
                    : '#0D8A7B'
                  : idx % 2 === 0
                    ? '#D4AF6E'
                    : '#1FB8A6'
              }
              transparent
              opacity={isLight ? 0.34 - idx * 0.05 : idx === 0 ? 0.22 : 0.13 - idx * 0.02}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      <mesh position={[0, 0, -0.02]}>
        <circleGeometry args={[12.0, 64]} />
        <meshStandardMaterial
          color={isLight ? '#E7E1D5' : '#060C12'}
          roughness={isLight ? 0.82 : 0.7}
          metalness={isLight ? 0.12 : 0.4}
          transparent
          opacity={isLight ? 0.85 : 0.78}
        />
      </mesh>
    </group>
  )
}

// -----------------------------------------------------------------------------
// Smooth Camera Choreographer
// -----------------------------------------------------------------------------
function CameraRig({
  cameraTarget,
  controlsRef,
  isTransitioning,
  onTransitionEnd,
}: {
  cameraTarget: CameraTarget | null
  controlsRef: React.RefObject<OrbitControlsImpl | null>
  isTransitioning: boolean
  onTransitionEnd: () => void
}) {
  const { camera } = useThree()
  const goalPos = useMemo(() => new THREE.Vector3(), [])
  const goalLook = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    if (!isTransitioning || !cameraTarget || !controlsRef.current) return

    goalPos.set(...cameraTarget.position)
    goalLook.set(...cameraTarget.target)

    const step = 1 - Math.exp(-3.8 * delta)
    camera.position.lerp(goalPos, step)
    controlsRef.current.target.lerp(goalLook, step)
    controlsRef.current.update()

    if (
      camera.position.distanceTo(goalPos) < 0.06 &&
      controlsRef.current.target.distanceTo(goalLook) < 0.06
    ) {
      onTransitionEnd()
    }
  })

  return null
}

// -----------------------------------------------------------------------------
// Curved Relationship Edge + Traveling Pulse Photon
// -----------------------------------------------------------------------------
function RelationshipArc({
  edge,
  start,
  end,
  highlighted,
  dimmed,
  showPulse,
  isLight,
}: {
  edge: GraphEdge3D
  start: [number, number, number]
  end: [number, number, number]
  highlighted: boolean
  dimmed: boolean
  showPulse: boolean
  isLight: boolean
}) {
  const pulseRef = useRef<THREE.Mesh>(null)
  const curve = useMemo(() => {
    const s = new THREE.Vector3(...start)
    const e = new THREE.Vector3(...end)
    const mid = s.clone().add(e).multiplyScalar(0.5)
    const dist = s.distanceTo(e)
    mid.y += edge.inferred ? Math.min(2.2, dist * 0.26 + 0.55) : Math.min(1.1, dist * 0.12 + 0.15)
    return {
      midTuple: [mid.x, mid.y, mid.z] as [number, number, number],
      bezier: new THREE.QuadraticBezierCurve3(s, mid, e),
    }
  }, [start, end, edge.inferred])

  const phaseOffset = useMemo(() => {
    let hash = 0
    for (let i = 0; i < edge.id.length; i++) hash = (hash * 31 + edge.id.charCodeAt(i)) % 1000
    return hash / 1000
  }, [edge.id])

  useFrame(({ clock }) => {
    if (!showPulse || !pulseRef.current) return
    const speed = edge.inferred ? 0.28 : 0.22
    const t = (clock.getElapsedTime() * speed + phaseOffset) % 1
    const pt = curve.bezier.getPoint(t)
    pulseRef.current.position.copy(pt)
  })

  const color = edge.inferred
    ? isLight
      ? '#A87928'
      : '#E6C27A'
    : isLight
      ? '#0D8A7B'
      : '#2DD4BF'
  const opacity = highlighted
    ? 0.94
    : dimmed
      ? 0.08
      : edge.inferred
        ? isLight
          ? 0.72
          : 0.54
        : isLight
          ? 0.36
          : 0.24
  const lineWidth = highlighted ? 2.1 : edge.inferred ? 1.4 : 0.95

  return (
    <group>
      <QuadraticBezierLine
        start={start}
        end={end}
        mid={curve.midTuple}
        color={color}
        lineWidth={lineWidth}
        transparent
        opacity={opacity}
        dashed={edge.inferred && !highlighted}
        dashScale={edge.inferred ? 6 : 1}
        gapSize={edge.inferred ? 1.4 : 0}
      />
      {showPulse && (
        <mesh ref={pulseRef}>
          <sphereGeometry args={[highlighted ? 0.075 : 0.055, 10, 10]} />
          <meshBasicMaterial
            color={
              edge.inferred
                ? isLight
                  ? '#8C6220'
                  : '#FFE6AD'
                : isLight
                  ? '#0B6E61'
                  : '#7BF1E1'
            }
          />
        </mesh>
      )}
    </group>
  )
}

// -----------------------------------------------------------------------------
// Individual 3D Clinical Node Mesh
// -----------------------------------------------------------------------------
function ClinicalNode3D({
  node,
  mode,
  selected,
  hovered,
  dimmed,
  showLandmarkLabel,
  isLight,
  onSelect,
  onHover,
}: {
  node: GraphNode3D
  mode: GraphMode
  selected: boolean
  hovered: boolean
  dimmed: boolean
  showLandmarkLabel: boolean
  isLight: boolean
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const outerRingRef = useRef<THREE.Mesh>(null)
  const meshRef = useRef<THREE.Mesh>(null)

  const rawColor = getNodeColor(node, mode)
  const color = isLight && rawColor === '#F4F1EA' ? '#2B4858' : rawColor
  const isCriticalReasoned = node.isCriticalCare && mode === 'reasoned'
  const isNadiaReasoned = node.id === 'Pat_Nadia' && mode === 'reasoned'
  const isIcu = node.isIcuRoom

  const phase = useMemo(() => {
    let h = 0
    for (let i = 0; i < node.id.length; i++) h = (h * 17 + node.id.charCodeAt(i)) % 628
    return h / 100
  }, [node.id])

  const baseRadius = useMemo(() => {
    if (node.id === 'Dept_Hospital') return 0.54
    if (node.category === 'Patient') return isCriticalReasoned ? 0.42 : 0.36
    if (node.category === 'Room') return 0.44
    if (node.category === 'Doctor') return 0.38
    if (node.category === 'Department') return 0.38
    if (node.category === 'Nurse') return 0.31
    if (node.category === 'MedicalDevice') return 0.25
    return 0.26
  }, [node.id, node.category, isCriticalReasoned])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (groupRef.current) {
      groupRef.current.position.y = node.position[1] + Math.sin(t * 0.9 + phase) * 0.08
    }
    if (meshRef.current) {
      meshRef.current.rotation.y = t * 0.32 + phase
      if (node.category === 'Department' || node.category === 'MedicalCondition') {
        meshRef.current.rotation.x = Math.sin(t * 0.35 + phase) * 0.2
      }
    }
    if (haloRef.current) {
      const bpm = node.heartRateBpm || (isIcu ? 95 : 72)
      const beatFreq = (bpm / 60) * Math.PI * 2
      const pulse = 1 + Math.pow(Math.max(0, Math.sin(t * beatFreq * 0.5)), 6) * 0.26
      haloRef.current.scale.setScalar(pulse)
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.45 + phase
      outerRingRef.current.rotation.x = Math.PI / 2.4
    }
  })

  const active = selected || hovered
  const opacity = dimmed ? 0.22 : node.isUntypedSource && mode === 'asserted' ? 0.48 : 0.96
  const emissiveIntensity = active
    ? 1.15
    : isCriticalReasoned || isIcu
      ? 0.65
      : node.category === 'Department'
        ? 0.35
        : 0.28

  // Keep labels ultra-clean and uncluttered: Patients + Apex Hospital + Active/Hovered node
  const shouldShowLabel =
    active ||
    (showLandmarkLabel &&
      !dimmed &&
      (node.category === 'Patient' || node.id === 'Dept_Hospital'))

  const badgeText =
    node.id === 'Pat_Nadia'
      ? mode === 'reasoned'
        ? '106 BPM · OWL ICU'
        : 'UNTYPED'
      : node.category === 'Patient' && node.heartRateBpm
        ? `${node.heartRateBpm} BPM`
        : node.category === 'MedicalDevice' && node.heartRateBpm
          ? `${node.heartRateBpm} BPM`
          : undefined

  const badgeVariant: 'active' | 'nadia' | 'critical' | 'default' = active
    ? 'active'
    : isNadiaReasoned
      ? 'nadia'
      : isCriticalReasoned || isIcu
        ? 'critical'
        : 'default'

  return (
    <group ref={groupRef} position={node.position}>
      <mesh
        ref={meshRef}
        scale={active ? 1.24 : 1}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(node.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
          onHover(node.id)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'auto'
          onHover(null)
        }}
      >
        {node.category === 'Department' && <octahedronGeometry args={[baseRadius, 0]} />}
        {node.category === 'Room' && (
          <boxGeometry args={[baseRadius * 1.4, baseRadius * 1.05, baseRadius * 1.4]} />
        )}
        {node.category === 'Patient' && <sphereGeometry args={[baseRadius, 28, 28]} />}
        {node.category === 'Doctor' && <icosahedronGeometry args={[baseRadius, 0]} />}
        {node.category === 'Nurse' && <dodecahedronGeometry args={[baseRadius, 0]} />}
        {node.category === 'MedicalDevice' && (
          <cylinderGeometry args={[baseRadius * 0.72, baseRadius * 0.85, baseRadius * 1.5, 16]} />
        )}
        {node.category === 'MedicalCondition' && <octahedronGeometry args={[baseRadius * 0.95, 0]} />}
        {(node.category === 'Treatment' ||
          node.category === 'Medication' ||
          node.category === 'Entity') && (
          <capsuleGeometry args={[baseRadius * 0.55, baseRadius * 0.9, 8, 16]} />
        )}

        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          roughness={node.category === 'Department' ? 0.22 : 0.28}
          metalness={node.category === 'Department' || node.category === 'Doctor' ? 0.72 : 0.35}
          transparent={opacity < 0.99}
          opacity={opacity}
        />
      </mesh>

      {/* Heartbeat / ICU Pulse Ring */}
      {(isCriticalReasoned || isIcu || active) && (
        <mesh ref={haloRef} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[baseRadius * 1.55, 0.022, 12, 48]} />
          <meshBasicMaterial
            color={
              isNadiaReasoned
                ? '#F3D082'
                : isCriticalReasoned || isIcu
                  ? '#F43F5E'
                  : '#D4AF6E'
            }
            transparent
            opacity={active ? 0.92 : 0.62}
          />
        </mesh>
      )}

      {/* Champagne Gold OWL Inference Crown Ring */}
      {isCriticalReasoned && (
        <mesh ref={outerRingRef}>
          <torusGeometry args={[baseRadius * 1.95, 0.015, 12, 48]} />
          <meshBasicMaterial
            color="#EBD09D"
            transparent
            opacity={isNadiaReasoned ? 0.9 : 0.52}
          />
        </mesh>
      )}

      {/* Pure WebGL Canvas2D Sprite Label (Crisp, Zero DOM Portal Conflicts!) */}
      {shouldShowLabel && (
        <SpriteBadge
          text={node.label}
          badge={badgeText}
          variant={badgeVariant}
          position={[0, baseRadius + 0.56, 0]}
          isLight={isLight}
        />
      )}
    </group>
  )
}

// -----------------------------------------------------------------------------
// Main Exported Interactive 3D Observatory Component
// -----------------------------------------------------------------------------
interface HospitalGraph3DProps {
  graphData: Graph3DResponse
  mode: GraphMode
  onModeChange: (mode: GraphMode) => void
  externalFocusNodeId?: string | null
  externalPreset?: CameraPresetKey | null
  onExternalActionHandled?: () => void
}

export function HospitalGraph3D({
  graphData,
  mode,
  onModeChange,
  externalFocusNodeId,
  externalPreset,
  onExternalActionHandled,
}: HospitalGraph3DProps) {
  const { isLight } = useTheme()
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('overview')
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(
    CAMERA_PRESETS.overview.view
  )
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [autoRotate, setAutoRotate] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [showAssertedEdges, setShowAssertedEdges] = useState(true)
  const [showInferredEdges, setShowInferredEdges] = useState(true)
  const [enabledCategories, setEnabledCategories] = useState<Set<EntityCategory>>(
    () => new Set(ALL_CATEGORIES)
  )

  const controlsRef = useRef<OrbitControlsImpl | null>(null)

  const nodeMap = useMemo(
    () => new Map(graphData.nodes.map((n) => [n.id, n])),
    [graphData.nodes]
  )

  useEffect(() => {
    if (externalPreset && CAMERA_PRESETS[externalPreset]) {
      setActivePreset(externalPreset)
      setCameraTarget(CAMERA_PRESETS[externalPreset].view)
      setIsTransitioning(true)
      setAutoRotate(false)
      if (externalPreset === 'nadia') {
        setSelectedNodeId('Pat_Nadia')
      }
      onExternalActionHandled?.()
    } else if (externalFocusNodeId && nodeMap.has(externalFocusNodeId)) {
      focusNode(externalFocusNodeId)
      onExternalActionHandled?.()
    }
  }, [externalPreset, externalFocusNodeId])

  const focusNode = (nodeId: string) => {
    const node = nodeMap.get(nodeId)
    if (!node) return
    setSelectedNodeId(nodeId)
    setAutoRotate(false)
    const [x, y, z] = node.position
    setCameraTarget({
      position: [x + 3.4, y + 2.0, z + 5.2],
      target: [x, y, z],
    })
    setIsTransitioning(true)
  }

  const handlePreset = (key: CameraPresetKey) => {
    setActivePreset(key)
    setCameraTarget(CAMERA_PRESETS[key].view)
    setIsTransitioning(true)
    if (key === 'nadia') {
      setSelectedNodeId('Pat_Nadia')
      setAutoRotate(false)
    } else if (key === 'overview') {
      setSelectedNodeId(null)
      setAutoRotate(true)
    } else {
      setAutoRotate(false)
    }
  }

  const toggleCategory = (cat: EntityCategory) => {
    setEnabledCategories((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) {
        if (next.size > 1) next.delete(cat)
      } else {
        next.add(cat)
      }
      return next
    })
  }

  const focusId = hoveredNodeId || selectedNodeId

  const visibleNodes = useMemo(
    () => graphData.nodes.filter((n) => enabledCategories.has(n.category)),
    [graphData.nodes, enabledCategories]
  )
  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes])

  const visibleEdges = useMemo(
    () =>
      graphData.edges.filter((e) => {
        if (!visibleNodeIds.has(e.source) || !visibleNodeIds.has(e.target)) return false
        if (e.inferred) return mode === 'reasoned' && showInferredEdges
        return showAssertedEdges
      }),
    [graphData.edges, visibleNodeIds, mode, showAssertedEdges, showInferredEdges]
  )

  const connectedToFocus = useMemo(() => {
    if (!focusId) return null
    const set = new Set<string>([focusId])
    visibleEdges.forEach((e) => {
      if (e.source === focusId) set.add(e.target)
      if (e.target === focusId) set.add(e.source)
    })
    return set
  }, [focusId, visibleEdges])

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) || null : null
  const hoveredNode = hoveredNodeId ? nodeMap.get(hoveredNodeId) || null : null

  return (
    <div className="luxury-panel flex w-full flex-col overflow-hidden rounded-3xl border-[#D4AF6E]/25">
      {/* CLEAN ARCHITECTURAL COCKPIT HEADER BAR — ZERO OVERLAP AT ANY VIEWPORT */}
      <div className="flex flex-col gap-2.5 border-b border-[#D4AF6E]/15 bg-[#060C12]/95 px-3 py-2.5 sm:px-4 sm:py-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        {/* Left: Reasoning Engine Toggle + Edge Layer Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start">
          <div className="flex flex-1 items-center rounded-xl border border-[#D4AF6E]/30 bg-[#04080D] p-1 sm:flex-none">
            <button
              onClick={() => onModeChange('asserted')}
              className={`flex-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-all sm:flex-none sm:px-3 sm:text-xs ${
                mode === 'asserted'
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>Asserted</span>
              <span className="ml-1 font-mono text-[10px] opacity-80">
                {graphData.stats.assertedTriples}
              </span>
            </button>
            <button
              onClick={() => onModeChange('reasoned')}
              className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-all sm:flex-none sm:px-3 sm:text-xs ${
                mode === 'reasoned'
                  ? 'bg-gradient-to-r from-[#D4AF6E]/30 to-[#EBD09D]/18 text-[#FAF0D7] shadow-[0_0_20px_-6px_rgba(212,175,110,0.6)] ring-1 ring-[#D4AF6E]/55'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SparklesIcon className="h-3.5 w-3.5 shrink-0 text-[#EBD09D]" />
              <span>OWL Reasoned</span>
              <span className="font-mono text-[10px] text-[#F5DFAF]">
                {graphData.stats.reasonedTriples.toLocaleString()}
              </span>
            </button>
          </div>

          <div className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-[#081018] px-2 py-1 sm:flex">
            <button
              onClick={() => setShowAssertedEdges((v) => !v)}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[10px] transition ${
                showAssertedEdges
                  ? 'bg-emerald-500/15 text-emerald-200'
                  : 'text-slate-500 line-through'
              }`}
            >
              <span className="h-1.5 w-2.5 rounded-full bg-teal-400" />
              Asserted ({graphData.stats.assertedEdgeCount})
            </button>
            <button
              onClick={() => setShowInferredEdges((v) => !v)}
              disabled={mode === 'asserted'}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[10px] transition ${
                mode === 'reasoned' && showInferredEdges
                  ? 'bg-[#D4AF6E]/18 text-[#F3DFB6]'
                  : 'text-slate-500 opacity-50'
              }`}
            >
              <span className="h-1.5 w-2.5 rounded-full bg-[#E6C27A]" />
              OWL Inferred ({mode === 'reasoned' ? graphData.stats.inferredEdgeCount : 0})
            </button>
          </div>
        </div>

        {/* Right: Camera Presets + Orbit & Label Controls (horizontal scroll on phones) */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-[#081018] p-1">
            <Compass className="mx-1 h-3.5 w-3.5 shrink-0 text-[#D4AF6E]" />
            {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
              <button
                key={key}
                onClick={() => handlePreset(key)}
                className={`rounded-lg px-2 py-1 text-[11px] font-medium whitespace-nowrap transition sm:px-2.5 ${
                  activePreset === key
                    ? 'bg-[#D4AF6E]/22 text-[#F7E8C8] ring-1 ring-[#D4AF6E]/45'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setAutoRotate((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#081018] px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-[#D4AF6E]/45 hover:text-[#F4F1EA]"
            title="Toggle Auto-Orbit"
          >
            {autoRotate ? (
              <Pause className="h-3.5 w-3.5 text-[#D4AF6E]" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">{autoRotate ? 'Orbiting' : 'Paused'}</span>
          </button>

          <button
            onClick={() => setShowLabels((v) => !v)}
            className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#081018] px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-[#D4AF6E]/45 hover:text-[#F4F1EA]"
            title="Toggle 3D Landmark Badges"
          >
            {showLabels ? (
              <Eye className="h-3.5 w-3.5 text-[#D4AF6E]" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <Tag className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* FULL-WIDTH 3D WEBGL VIEWPORT */}
      <div
        className={`relative h-[400px] w-full sm:h-[520px] lg:h-[630px] ${
          isLight ? 'bg-[#F2EDE3]' : 'bg-[#04080C]'
        }`}
      >
        {/* Hover Micro-Status Pill (Top-Left of Canvas, subtle) */}
        {hoveredNode && !selectedNode && (
          <div className="pointer-events-none absolute top-3 left-4 z-20 flex items-center gap-2 rounded-full border border-[#D4AF6E]/45 bg-[#070F18]/92 px-3 py-1 text-xs backdrop-blur-md">
            <span className="font-mono text-[10px] text-[#D4AF6E] uppercase">
              {hoveredNode.category}
            </span>
            <span className="font-medium text-[#F4F1EA]">{hoveredNode.label}</span>
            <span className="font-mono text-[10px] text-slate-400">· Click to inspect</span>
          </div>
        )}

        <WebGLErrorBoundary>
          <Canvas
            style={{ width: '100%', height: '100%', display: 'block' }}
            camera={{ position: [12.8, 6.0, 14.2], fov: 44, near: 0.1, far: 120 }}
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
            onPointerMissed={() => setSelectedNodeId(null)}
          >
            <color attach="background" args={[isLight ? '#F2EDE3' : '#04080C']} />
            <fog attach="fog" args={[isLight ? '#F2EDE3' : '#04080C', 20, 44]} />

            {/* Luxury Studio & Clinical Lighting */}
            <ambientLight intensity={isLight ? 0.92 : 0.48} color={isLight ? '#FFFFFF' : '#DCE7F3'} />
            <hemisphereLight
              args={isLight ? ['#FFFDF9', '#D6CFC0', 0.85] : ['#F5E5C6', '#0A1926', 0.55]}
            />
            <directionalLight
              position={[10, 14, 10]}
              intensity={isLight ? 1.15 : 1.35}
              color={isLight ? '#FFF5E0' : '#F6E2B8'}
            />
            <pointLight position={[-9, 4, 8]} intensity={isLight ? 0.7 : 1.4} distance={26} color="#1FB8A6" />
            <pointLight position={[0, 1.5, 6]} intensity={isLight ? 0.45 : 0.9} distance={18} color="#F43F5E" />
            <pointLight position={[0, 7, 0]} intensity={isLight ? 0.65 : 1.1} distance={20} color="#E6C27A" />

            <Sparkles
              count={85}
              scale={[22, 13, 22]}
              size={1.6}
              speed={0.22}
              opacity={isLight ? 0.25 : 0.32}
              color={isLight ? '#A87928' : '#E8C987'}
            />

            <ArchitecturalPavilion isLight={isLight} />

            {visibleEdges.map((edge) => {
              const sNode = nodeMap.get(edge.source)
              const tNode = nodeMap.get(edge.target)
              if (!sNode || !tNode) return null

              const highlighted =
                focusId !== null && (edge.source === focusId || edge.target === focusId)
              const dimmed = focusId !== null && !highlighted
              const showPulse =
                highlighted ||
                (focusId === null &&
                  edge.inferred &&
                  (edge.source === 'Pat_Nadia' ||
                    edge.target === 'Pat_Nadia' ||
                    edge.predicate === 'collaboratesWith' ||
                    edge.predicate === 'hasPrimaryDoctor'))

              return (
                <RelationshipArc
                  key={edge.id}
                  edge={edge}
                  start={sNode.position}
                  end={tNode.position}
                  highlighted={highlighted}
                  dimmed={dimmed}
                  showPulse={showPulse}
                  isLight={isLight}
                />
              )
            })}

            {visibleNodes.map((node) => {
              const dimmed = connectedToFocus !== null && !connectedToFocus.has(node.id)
              return (
                <ClinicalNode3D
                  key={node.id}
                  node={node}
                  mode={mode}
                  selected={selectedNodeId === node.id}
                  hovered={hoveredNodeId === node.id}
                  dimmed={dimmed}
                  showLandmarkLabel={showLabels}
                  isLight={isLight}
                  onSelect={focusNode}
                  onHover={setHoveredNodeId}
                />
              )
            })}

            <OrbitControls
              ref={controlsRef}
              enableDamping
              dampingFactor={0.06}
              autoRotate={autoRotate && !isTransitioning && !selectedNodeId}
              autoRotateSpeed={0.55}
              minDistance={4.2}
              maxDistance={28}
              maxPolarAngle={Math.PI * 0.56}
              onStart={() => setIsTransitioning(false)}
            />

            <CameraRig
              cameraTarget={cameraTarget}
              controlsRef={controlsRef}
              isTransitioning={isTransitioning}
              onTransitionEnd={() => setIsTransitioning(false)}
            />
          </Canvas>
        </WebGLErrorBoundary>

        {/* Slide-Over Entity Clinical Dossier (Now 100% Above All WebGL Sprites!) */}
        <EntityDossier
          node={selectedNode}
          allNodes={graphData.nodes}
          edges={graphData.edges}
          mode={mode}
          onClose={() => setSelectedNodeId(null)}
          onSelectNode={focusNode}
        />
      </div>

      {/* CLEAN BOTTOM CATEGORY LEGEND BAR */}
      <div className="flex flex-col gap-2 border-t border-[#D4AF6E]/15 bg-[#060C12]/95 px-3 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
          <Layers className="mr-1 h-3.5 w-3.5 shrink-0 text-[#D4AF6E]" />
          {ALL_CATEGORIES.map((cat) => {
            const active = enabledCategories.has(cat)
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap transition ${
                  active
                    ? 'border-white/15 bg-white/[0.06] text-[#F4F1EA]'
                    : 'border-white/5 bg-transparent text-slate-500 opacity-50'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor:
                      cat === 'Patient' && mode === 'reasoned'
                        ? '#F43F5E'
                        : CATEGORY_COLORS[cat],
                  }}
                />
                <span>{cat.replace('Medical', '')}</span>
              </button>
            )
          })}
        </div>

        <span className="font-mono text-[10px] text-slate-400">
          Drag to orbit · Scroll to zoom · Click any 3D entity for Clinical Dossier
        </span>
      </div>
    </div>
  )
}
