import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Page, Vector2 } from '../types'
import { formatNumber } from '../utils/matrix'

type Vector3 = [number, number, number]
type ShapeId = 'circle' | 'triangle' | 'letter-a'
type Segment2 = [Vector2, Vector2]

const INPUT_SIZE = 400
const INPUT_CENTER = 200
const INPUT_SCALE = 130
const OUTPUT_SIZE = INPUT_SIZE
const OUTPUT_CENTER = INPUT_CENTER
const CONTOUR_TOLERANCE = .18
const shapes: { id: ShapeId; name: string; symbol: string }[] = [
  { id: 'circle', name: '单位圆', symbol: '○' },
  { id: 'triangle', name: '三角形', symbol: '△' },
  { id: 'letter-a', name: '字母 A', symbol: 'A' },
]

export function IsomorphicVectorSpace({ navigate }: { navigate: (page: Page) => void }) {
  const [matrix, setMatrix] = useState(initialMatrix)
  const [originalMatrix, setOriginalMatrix] = useState(initialMatrix)
  const [shape, setShape] = useState<ShapeId>('circle')
  const [progress, setProgress] = useState(.125)
  const [vector, setVector] = useState<Vector2>(() => pointAtShape('circle', .125))
  const inputDragging = useRef(false)
  const progressRef = useRef(.125)
  const transformed = transform(matrix, vector)
  const orthonormal = hasOrthonormalColumns(matrix)
  const normalized = orthonormalizeColumns(matrix)
  const originalSelected = matricesEqual(matrix, originalMatrix)

  const remember = (nextVector: Vector2, nextProgress?: number) => {
    setVector(nextVector)
    if (nextProgress !== undefined) {
      progressRef.current = nextProgress
      setProgress(nextProgress)
    }
  }

  const vectorFromPointer = (event: ReactPointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - bounds.left) * INPUT_SIZE / bounds.width - INPUT_CENTER) / INPUT_SCALE
    const y = (INPUT_CENTER - (event.clientY - bounds.top) * INPUT_SIZE / bounds.height) / INPUT_SCALE
    const nearest = continuousPointOnShape(shape, [x, y], progressRef.current)
    if (nearest.distance > CONTOUR_TOLERANCE) return
    remember(nearest.point, nearest.progress)
  }

  const chooseShape = (nextShape: ShapeId) => {
    const nextProgress = .08
    const nextVector = pointAtShape(nextShape, nextProgress)
    setShape(nextShape)
    progressRef.current = nextProgress
    setProgress(nextProgress)
    setVector(nextVector)
  }

  const updateMatrix = (row: number, column: number, value: number) => {
    const nextMatrix = matrix.map((items, rowIndex) =>
      items.map((item, columnIndex) => rowIndex === row && columnIndex === column ? value : item))
    setMatrix(nextMatrix)
    setOriginalMatrix(copyMatrix(nextMatrix))
  }

  const useOrthonormalMatrix = () => {
    if (orthonormal || !normalized) return
    const sourceMatrix = copyMatrix(matrix)
    setOriginalMatrix(sourceMatrix)
    setMatrix(normalized)
  }

  return <main className="interactive-page page-shell">
    <button className="back-link" onClick={() => navigate('experiments')}>← 所有实验</button>
    <header className="interactive-header isomorphism-header">
      <div><span className="eyebrow">实验 07</span><h1>同构向量空间</h1></div>
      <p>满列秩矩阵 A 把 R² 一一映射到 R³ 中的二维像空间；选择图形并沿边界移动 v，观察整个图形在三维空间中的像。</p>
    </header>
    <section className="interactive-layout isomorphism-layout">
      <aside className="interactive-controls concept-controls isomorphism-controls">
        <span className="eyebrow">线性映射</span>
        <h2>3 × 2 矩阵 A</h2>
        <div className="compact-matrix matrix-3x2"><div>
          {matrix.flatMap((row, rowIndex) => row.map((value, columnIndex) =>
            <input key={`${rowIndex}-${columnIndex}`} type="number" step=".1" value={value}
              aria-label={`矩阵第${rowIndex + 1}行第${columnIndex + 1}列`}
              onChange={event => updateMatrix(rowIndex, columnIndex, Number(event.target.value))} />))}
        </div></div>
        <div className="matrix-preset-options" aria-label="选择矩阵形式">
          <button className={originalSelected ? 'active' : ''} onClick={() => setMatrix(copyMatrix(originalMatrix))}>
            <span>原矩阵 A</span><strong>恢复最近编辑值</strong>
          </button>
          <button className={orthonormal ? 'active' : ''} disabled={!normalized} onClick={useOrthonormalMatrix}>
            <span>规范正交列矩阵</span><strong>{normalized ? '保持原列空间' : '两列相关，请先修改矩阵'}</strong>
          </button>
        </div>
        <div className="shape-selector" aria-label="选择二维图形">
          <span>选择 v 的移动图形</span>
          <div>{shapes.map(item => <button key={item.id} className={shape === item.id ? 'active' : ''}
            onClick={() => chooseShape(item.id)}><b>{item.symbol}</b>{item.name}</button>)}</div>
        </div>
        <label className="lab-range">
          <span>沿图形的位置 <strong>{Math.round(progress * 100)}%</strong></span>
          <input type="range" min="0" max="1" step=".002" value={progress}
            onChange={event => {
              const nextProgress = Number(event.target.value)
              remember(pointAtShape(shape, nextProgress), nextProgress)
            }} />
        </label>
        <div className="isomorphism-values">
          <div><span>v</span><strong>({vector.map(formatNumber).join(', ')})</strong></div>
          <div><span>Av</span><strong>({transformed.map(formatNumber).join(', ')})</strong></div>
        </div>
        <div className="normal-equation">{!normalized ? '列秩不足，映射不是同构。' : orthonormal ? 'AᵀA = I₂，‖Av‖ = ‖v‖' : 'A : R² → Im(A) ⊂ R³'}</div>
      </aside>
      <article className="interactive-canvas-card isomorphism-card">
        <header><h2>二维图形与三维像空间</h2><p>两侧采用统一单位尺度，直接比较 v 与 Av 的长度和方向。</p></header>
        <div className="isomorphism-views">
          <InputPlane shape={shape} vector={vector} onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId)
            inputDragging.current = true
            vectorFromPointer(event)
          }} onPointerMove={event => {
            if (inputDragging.current) vectorFromPointer(event)
          }} onPointerUp={() => { inputDragging.current = false }}
            onPointerCancel={() => { inputDragging.current = false }} />
          <OutputSpace matrix={matrix} shape={shape} vector={transformed}
            lengthPreserving={orthonormal} />
        </div>
      </article>
    </section>
  </main>
}

function InputPlane({
  shape,
  vector,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: {
  shape: ShapeId
  vector: Vector2
  onPointerDown: (event: ReactPointerEvent<SVGSVGElement>) => void
  onPointerMove: (event: ReactPointerEvent<SVGSVGElement>) => void
  onPointerUp: () => void
  onPointerCancel: () => void
}) {
  const end = inputScreen(vector)
  const grid = [-2, -1, 0, 1, 2]
  const selected = shapes.find(item => item.id === shape)!
  return <section className="isomorphism-view">
    <div><span>输入空间 R²</span><strong>v ∈ {selected.name}</strong></div>
    <svg viewBox={`0 0 ${INPUT_SIZE} ${INPUT_SIZE}`} className="isomorphism-input-svg"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel} role="img" aria-label={`可沿${selected.name}拖动的二维向量`}>
      <defs><marker id="iso-v-arrow" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,0 L0,9 L9,4.5 z" fill="#1684ef" /></marker></defs>
      <rect width={INPUT_SIZE} height={INPUT_SIZE} rx="18" fill="#fbfdff" />
      {grid.map(value => <line key={`vx${value}`} x1={INPUT_CENTER + value * 65} y1="24" x2={INPUT_CENTER + value * 65} y2="376" className="grid-line" />)}
      {grid.map(value => <line key={`hy${value}`} x1="24" y1={INPUT_CENTER + value * 65} x2="376" y2={INPUT_CENTER + value * 65} className="grid-line" />)}
      <line x1="20" y1={INPUT_CENTER} x2="380" y2={INPUT_CENTER} className="axis" />
      <line x1={INPUT_CENTER} y1="20" x2={INPUT_CENTER} y2="380" className="axis" />
      {shapeSegments(shape).map(([from, to], index) => {
        const start = inputScreen(from), finish = inputScreen(to)
        return <line key={index} x1={start[0]} y1={start[1]} x2={finish[0]} y2={finish[1]}
          stroke="#1684ef" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      })}
      <line x1={INPUT_CENTER} y1={INPUT_CENTER} x2={end[0]} y2={end[1]} stroke="#1684ef" strokeWidth="3" markerEnd="url(#iso-v-arrow)" />
      <circle cx={end[0]} cy={end[1]} r="10" fill="#fff" stroke="#1684ef" strokeWidth="4" />
      <text x={end[0] + 10} y={end[1] - 10} fill="#1684ef">v</text>
      <text x="366" y={INPUT_CENTER - 10} fill="#687587">x</text>
      <text x={INPUT_CENTER + 10} y="34" fill="#687587">y</text>
    </svg>
    <p>拖动蓝色端点，v 会自动吸附在{selected.name}的边界或笔画上。</p>
  </section>
}

function OutputSpace({
  matrix,
  shape,
  vector,
  lengthPreserving,
}: {
  matrix: number[][]
  shape: ShapeId
  vector: Vector3
  lengthPreserving: boolean
}) {
  const [rotation, setRotation] = useState({ yaw: -.72, pitch: .48 })
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const column1: Vector3 = [matrix[0][0], matrix[1][0], matrix[2][0]]
  const column2: Vector3 = [matrix[0][1], matrix[1][1], matrix[2][1]]
  const mappedSegments = shapeSegments(shape).map(([from, to]) =>
    [transform(matrix, from), transform(matrix, to)] as [Vector3, Vector3])
  const scale = INPUT_SCALE
  const project = ([x, y, z]: Vector3): Vector2 => {
    const cy = Math.cos(rotation.yaw), sy = Math.sin(rotation.yaw)
    const cp = Math.cos(rotation.pitch), sp = Math.sin(rotation.pitch)
    const x1 = cy * x + sy * z
    const z1 = -sy * x + cy * z
    const y1 = cp * y - sp * z1
    return [OUTPUT_CENTER + x1 * scale, OUTPUT_CENTER - y1 * scale]
  }
  const origin: Vector3 = [0, 0, 0]
  const originPoint = project(origin)
  const vectorEnd = project(vector)
  const imagePlane = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) =>
    project(add3(scale3(column1, a * 1.05), scale3(column2, b * 1.05))))
  const gridLines = []
  for (let index = -3; index <= 3; index++) {
    const value = index * .5
    const first = project([value, -1.5, 0]), second = project([value, 1.5, 0])
    const third = project([-1.5, value, 0]), fourth = project([1.5, value, 0])
    gridLines.push(<line key={`x${value}`} x1={first[0]} y1={first[1]} x2={second[0]} y2={second[1]} className="grid-line" />,
      <line key={`y${value}`} x1={third[0]} y1={third[1]} x2={fourth[0]} y2={fourth[1]} className="grid-line" />)
  }
  const axis = (point: Vector3, label: string) => {
    const end = project(point)
    return <g><line x1={originPoint[0]} y1={originPoint[1]} x2={end[0]} y2={end[1]} className="axis" />
      <text x={end[0] + 7} y={end[1] - 7} fill="#687587">{label}</text></g>
  }
  return <section className="isomorphism-view">
    <div><span>输出空间 R³</span><strong>{lengthPreserving ? '保持长度与形状' : '当前 Av'}</strong></div>
    <svg viewBox={`0 0 ${OUTPUT_SIZE} ${OUTPUT_SIZE}`} className="draggable-canvas"
      onPointerDown={event => {
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { x: event.clientX, y: event.clientY, ...rotation }
      }}
      onPointerMove={event => {
        if (!drag.current) return
        setRotation({
          yaw: drag.current.yaw + (event.clientX - drag.current.x) * .012,
          pitch: Math.max(-1.3, Math.min(1.3, drag.current.pitch + (event.clientY - drag.current.y) * .01)),
        })
      }}
      onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
      role="img" aria-label="可旋转并显示向量 Av 与映射图形的三维空间">
      <defs><marker id="iso-av-arrow" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto"><path d="M0,0 L0,10 L10,5 z" fill="#755be2" /></marker></defs>
      <rect width={OUTPUT_SIZE} height={OUTPUT_SIZE} rx="18" fill="#fbfdff" />
      {gridLines}
      {axis([1.35, 0, 0], 'x')}{axis([0, 1.35, 0], 'y')}{axis([0, 0, 1.35], 'z')}
      <polygon points={imagePlane.map(point => point.join(',')).join(' ')} fill="#755be2" fillOpacity=".035" stroke="#755be2" strokeOpacity=".25" strokeDasharray="6 7" />
      {mappedSegments.map(([from, to], index) => {
        const start = project(from), end = project(to)
        return <line key={index} x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]}
          stroke="#25a47a" strokeWidth="3" strokeLinecap="round" />
      })}
      <line x1={originPoint[0]} y1={originPoint[1]} x2={vectorEnd[0]} y2={vectorEnd[1]} stroke="#755be2" strokeWidth="3.5" markerEnd="url(#iso-av-arrow)" />
      <text x={vectorEnd[0] + 8} y={vectorEnd[1] - 8} fill="#755be2">Av</text>
      <circle cx={originPoint[0]} cy={originPoint[1]} r="3" fill="#172337" />
    </svg>
    <p>二维与三维使用相同单位长度；绿色轮廓表示选定图形经 A 变换后的像。</p>
  </section>
}

function shapeSegments(shape: ShapeId): Segment2[] {
  if (shape === 'circle') {
    const count = 96
    return Array.from({ length: count }, (_, index) => {
      const first = index * Math.PI * 2 / count
      const second = (index + 1) * Math.PI * 2 / count
      return [[Math.cos(first), Math.sin(first)], [Math.cos(second), Math.sin(second)]] as Segment2
    })
  }
  if (shape === 'triangle') {
    const points: Vector2[] = [[0, 1], [-.866, -.5], [.866, -.5]]
    return points.map((point, index) => [point, points[(index + 1) % points.length]])
  }
  return [
    [[-.82, -1], [0, 1]],
    [[0, 1], [.82, -1]],
    [[.82, -1], [.48, -.18]],
    [[.48, -.18], [-.48, -.18]],
  ]
}

function pointAtShape(shape: ShapeId, progress: number): Vector2 {
  const segments = shapeSegments(shape)
  const lengths = segments.map(([from, to]) => Math.hypot(to[0] - from[0], to[1] - from[1]))
  const total = lengths.reduce((sum, length) => sum + length, 0)
  let distance = ((progress % 1 + 1) % 1) * total
  for (let index = 0; index < segments.length; index++) {
    if (distance <= lengths[index] || index === segments.length - 1) {
      const [from, to] = segments[index]
      const ratio = lengths[index] === 0 ? 0 : Math.min(1, distance / lengths[index])
      return [from[0] + (to[0] - from[0]) * ratio, from[1] + (to[1] - from[1]) * ratio]
    }
    distance -= lengths[index]
  }
  return segments[0][0]
}

function continuousPointOnShape(shape: ShapeId, pointer: Vector2, currentProgress: number) {
  const closed = shape !== 'letter-a'
  const searchRadius = .075
  const samples = 80
  let bestProgress = currentProgress
  let bestDistance = Number.POSITIVE_INFINITY
  for (let index = -samples; index <= samples; index++) {
    let candidate = currentProgress + searchRadius * index / samples
    candidate = closed ? (candidate % 1 + 1) % 1 : Math.max(0, Math.min(1, candidate))
    const point = pointAtShape(shape, candidate)
    const distance = Math.hypot(pointer[0] - point[0], pointer[1] - point[1])
    if (distance < bestDistance) {
      bestDistance = distance
      bestProgress = candidate
    }
  }
  return { point: pointAtShape(shape, bestProgress), progress: bestProgress, distance: bestDistance }
}

function inputScreen(vector: Vector2): Vector2 {
  return [INPUT_CENTER + vector[0] * INPUT_SCALE, INPUT_CENTER - vector[1] * INPUT_SCALE]
}

function transform(matrix: number[][], vector: Vector2): Vector3 {
  return [
    matrix[0][0] * vector[0] + matrix[0][1] * vector[1],
    matrix[1][0] * vector[0] + matrix[1][1] * vector[1],
    matrix[2][0] * vector[0] + matrix[2][1] * vector[1],
  ]
}

function initialMatrix() {
  return [[1.2, 0], [0, 1], [.75, .35]]
}

function copyMatrix(matrix: number[][]) {
  return matrix.map(row => [...row])
}

function orthonormalizeColumns(matrix: number[][]) {
  const first: Vector3 = [matrix[0][0], matrix[1][0], matrix[2][0]]
  const second: Vector3 = [matrix[0][1], matrix[1][1], matrix[2][1]]
  const firstLength = norm3(first)
  if (firstLength < 1e-8) return null

  const firstUnit = scale3(first, 1 / firstLength)
  const projectionLength = dot3(second, firstUnit)
  const residual = second.map((value, index) => value - projectionLength * firstUnit[index]) as Vector3
  const residualLength = norm3(residual)
  if (residualLength < 1e-8) return null

  const secondUnit = scale3(residual, 1 / residualLength)
  return matrix.map((_, row) => [firstUnit[row], secondUnit[row]])
}

function hasOrthonormalColumns(matrix: number[][]) {
  const first: Vector3 = [matrix[0][0], matrix[1][0], matrix[2][0]]
  const second: Vector3 = [matrix[0][1], matrix[1][1], matrix[2][1]]
  const dot = first.reduce((sum, value, index) => sum + value * second[index], 0)
  return Math.abs(norm3(first) - 1) < 1e-5 && Math.abs(norm3(second) - 1) < 1e-5 && Math.abs(dot) < 1e-5
}

function matricesEqual(first: number[][], second: number[][]) {
  return first.every((row, rowIndex) => row.every((value, columnIndex) =>
    Math.abs(value - second[rowIndex][columnIndex]) < 1e-8))
}

function norm3(vector: Vector3) {
  return Math.hypot(...vector)
}

function scale3(vector: Vector3, scalar: number): Vector3 {
  return vector.map(value => value * scalar) as Vector3
}

function add3(first: Vector3, second: Vector3): Vector3 {
  return first.map((value, index) => value + second[index]) as Vector3
}

function dot3(first: Vector3, second: Vector3) {
  return first.reduce((sum, value, index) => sum + value * second[index], 0)
}
