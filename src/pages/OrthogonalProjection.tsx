import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Page, Vector2 } from '../types'
import { formatNumber } from '../utils/matrix'

type Dimension = '2d' | '3d'
type GramData = {
  columns: number[][]
  orthogonal: number[][]
  projectionParts: number[][][]
  projectionSums: number[][]
}

const SIZE = 520
const CENTER = 260
const originalColor = '#1684ef'
const orthogonalColor = '#25a47a'
const auxiliaryColor = '#755be2'

export function OrthogonalProjection({ navigate }: { navigate: (page: Page) => void }) {
  const [dimension, setDimension] = useState<Dimension>('2d')
  const [matrix2, setMatrix2] = useState([[2, 1], [1, 2]])
  const [matrix3, setMatrix3] = useState([[2, 1, 1], [1, 2, 0], [0, 1, 2]])
  const matrix = dimension === '2d' ? matrix2 : matrix3
  const setMatrix = dimension === '2d' ? setMatrix2 : setMatrix3
  const data = useMemo(() => gramSchmidt(matrix), [matrix])
  const normalized = data.orthogonal.map(vector => {
    const length = norm(vector)
    return length > 1e-8 ? vector.map(value => value / length) : null
  })

  const update = (index: number, value: number) => {
    const size = matrix.length
    const values = matrix.flat()
    values[index] = value
    setMatrix(Array.from({ length: size }, (_, row) => values.slice(row * size, (row + 1) * size)))
  }

  return <main className="interactive-page page-shell">
    <button className="back-link" onClick={() => navigate('experiments')}>← 所有实验</button>
    <header className="interactive-header">
      <div><span className="eyebrow">实验 05</span><h1>正交投影与施密特正交化</h1></div>
      <p>把列向量依次减去它在已有正交方向上的投影，得到互相垂直但不强制单位长度的正交向量组。</p>
    </header>
    <div className="dimension-switch" aria-label="选择矩阵阶数">
      <button className={dimension === '2d' ? 'active' : ''} onClick={() => setDimension('2d')}>二阶可逆矩阵</button>
      <button className={dimension === '3d' ? 'active' : ''} onClick={() => setDimension('3d')}>三阶可逆矩阵</button>
    </div>
    <section className="interactive-layout">
      <aside className="interactive-controls concept-controls gram-controls">
        <span className="eyebrow">手动编辑矩阵</span>
        <h2>{dimension === '2d' ? '2 × 2' : '3 × 3'} 矩阵 A</h2>
        <div className={`gram-column-labels columns-${matrix.length}`}>
          {data.columns.map((_, index) => <span key={index}>a{subscript(index + 1)}</span>)}
        </div>
        <div className={`compact-matrix matrix-${matrix.length}`}><div>
          {matrix.flat().map((value, index) => <input
            aria-label={`矩阵第${Math.floor(index / matrix.length) + 1}行第${index % matrix.length + 1}列`}
            key={index}
            type="number"
            step=".1"
            value={value}
            onChange={event => update(index, Number(event.target.value))}
          />)}
        </div></div>
        <div className="gram-result-group">
          <h3>正交向量组</h3>
          <div className="gram-results">
            {data.orthogonal.map((vector, index) => <div key={index}>
              <span>u{subscript(index + 1)}</span><strong>({vector.map(formatNumber).join(', ')})</strong>
            </div>)}
          </div>
        </div>
        <div className="gram-result-group normalized-results">
          <h3>规范正交向量组</h3>
          <div className="gram-results">
            {normalized.map((vector, index) => <div key={index}>
              <span>q{subscript(index + 1)}</span>
              <strong>{vector ? `(${vector.map(formatNumber).join(', ')})` : '无法单位化'}</strong>
            </div>)}
          </div>
        </div>
        <div className="normal-equation">
          u<sub>j</sub> = a<sub>j</sub> − Σ proj<sub>uᵢ</sub>(a<sub>j</sub>)<br />
          q<sub>j</sub> = u<sub>j</sub> / ‖u<sub>j</sub>‖
        </div>
      </aside>
      {dimension === '2d' ? <GramCanvas2D data={data} /> : <GramCanvas3D data={data} />}
    </section>
  </main>
}

function GramCanvas2D({ data }: { data: GramData }) {
  const center: Vector2 = [340, 250]
  const maxLength = Math.max(1, ...data.columns.map(norm), ...data.orthogonal.map(norm))
  const unit = Math.min(70, 185 / maxLength)
  const screen = (vector: number[]): Vector2 => [center[0] + vector[0] * unit, center[1] - vector[1] * unit]
  const arrow = (vector: number[], color: string, id: string, label: string, labelOffset: Vector2) => {
    const end = screen(vector)
    return <g key={label}>
      <line x1={center[0]} y1={center[1]} x2={end[0]} y2={end[1]} stroke={color}
        strokeWidth="3" markerEnd={`url(#${id})`} />
      <text x={end[0] + labelOffset[0]} y={end[1] + labelOffset[1]} fill={color}>{label}</text>
    </g>
  }
  const projectionEnd = screen(data.projectionSums[1])
  const columnEnd = screen(data.columns[1])

  return <article className="interactive-canvas-card orthogonal-card">
    <header>
      <h2>二维正交化过程</h2>
      <p>蓝色实线为原向量，绿色实线为正交向量，紫色虚线表示投影分解。</p>
    </header>
    <svg viewBox="0 0 680 500" className="interactive-canvas" role="img" aria-label="同一坐标系中的二维施密特正交化过程">
      <GramMarkers />
      <rect width="680" height="500" fill="#fbfdff" />
      <CoordinatePlane2D center={center} unit={unit} />
      {data.columns.map((vector, index) =>
        arrow(vector, originalColor, 'gram-original', `a${subscript(index + 1)}`, [5, -5 - index * 4]))}
      <line x1={center[0]} y1={center[1]} x2={projectionEnd[0]} y2={projectionEnd[1]}
        stroke={auxiliaryColor} strokeWidth="2.4" strokeDasharray="7 6" markerEnd="url(#gram-auxiliary)" />
      <line x1={projectionEnd[0]} y1={projectionEnd[1]} x2={columnEnd[0]} y2={columnEnd[1]}
        stroke={auxiliaryColor} strokeWidth="2.4" strokeDasharray="7 6" markerEnd="url(#gram-auxiliary)" />
      {data.orthogonal.map((vector, index) =>
        arrow(vector, orthogonalColor, 'gram-orthogonal', `u${subscript(index + 1)}`, [5, 8 + index * 4]))}
      <circle cx={center[0]} cy={center[1]} r="3" fill="#172337" />
    </svg>
  </article>
}

function CoordinatePlane2D({ center, unit }: { center: Vector2; unit: number }) {
  const lines: ReactNode[] = []
  for (let n = -5; n <= 5; n++) {
    lines.push(
      <line key={`x${n}`} x1={center[0] + n * unit} y1="40" x2={center[0] + n * unit} y2="450" className="grid-line" />,
      <line key={`y${n}`} x1="55" y1={center[1] + n * unit} x2="625" y2={center[1] + n * unit} className="grid-line" />,
    )
  }
  return <g>{lines}
    <line x1="45" y1={center[1]} x2="635" y2={center[1]} className="axis" />
    <line x1={center[0]} y1="30" x2={center[0]} y2="460" className="axis" />
    <text x="620" y={center[1] - 10} fill="#687587">x</text>
    <text x={center[0] + 10} y="45" fill="#687587">y</text>
  </g>
}

function GramCanvas3D({ data }: { data: GramData }) {
  const [rotation, setRotation] = useState({ yaw: -.65, pitch: .48 })
  const [step, setStep] = useState(3)
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const maxLength = Math.max(1, ...data.columns.map(norm), ...data.orthogonal.map(norm))
  const unit = Math.min(55, 175 / maxLength)
  const project = ([x, y, z]: number[]): Vector2 => {
    const cy = Math.cos(rotation.yaw), sy = Math.sin(rotation.yaw)
    const cp = Math.cos(rotation.pitch), sp = Math.sin(rotation.pitch)
    const x1 = cy * x + sy * z
    const z1 = -sy * x + cy * z
    const y1 = cp * y - sp * z1
    return [CENTER + x1 * unit, CENTER - y1 * unit]
  }
  const gridLines: ReactNode[] = []
  for (let n = -4; n <= 4; n++) {
    const a = project([n, -4, 0]), b = project([n, 4, 0]), c = project([-4, n, 0]), d = project([4, n, 0])
    gridLines.push(
      <line key={`x${n}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="grid-line" />,
      <line key={`y${n}`} x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} className="grid-line" />,
    )
  }
  const axis = (vector: number[], label: string) => {
    const end = project(vector)
    return <g><line x1={CENTER} y1={CENTER} x2={end[0]} y2={end[1]} className="axis" />
      <text x={end[0] + 7} y={end[1] - 7} fill="#687587">{label}</text></g>
  }
  const segment = (
    from: number[],
    to: number[],
    color: string,
    id: string,
    label = '',
    dashed = false,
    opacity = 1,
    labelOffset: Vector2 = [7, -7],
  ) => {
    const start = project(from), end = project(to)
    return <g opacity={opacity}>
      <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={color}
        strokeWidth={dashed ? 2.2 : 3} strokeDasharray={dashed ? '7 6' : undefined}
        markerEnd={`url(#${id})`} />
      {label && <text x={end[0] + labelOffset[0]} y={end[1] + labelOffset[1]} fill={color}>{label}</text>}
    </g>
  }
  const zero = [0, 0, 0]
  const stepElements: ReactNode[] = []

  if (step < 3) {
    const current = data.columns[step]
    stepElements.push(segment(zero, current, originalColor, 'gram-original', `a${subscript(step + 1)}`, false, 1, [5, -5 - step * 4]))
    data.orthogonal.slice(0, step).forEach((vector, index) => {
      stepElements.push(segment(zero, vector, orthogonalColor, 'gram-orthogonal', `u${subscript(index + 1)}`, false, 1, [5, 8 + index * 4]))
    })

    const parts = data.projectionParts[step]
    const projectionSum = data.projectionSums[step]
    parts.forEach(part => {
      stepElements.push(segment(zero, part, auxiliaryColor, 'gram-auxiliary', '', true))
    })

    if (step === 2 && parts.length === 2) {
      const first = parts[0], second = parts[1]
      stepElements.push(segment(first, projectionSum, auxiliaryColor, 'gram-auxiliary', '', true, .72))
      stepElements.push(segment(second, projectionSum, auxiliaryColor, 'gram-auxiliary', '', true, .72))
      stepElements.push(segment(zero, projectionSum, auxiliaryColor, 'gram-auxiliary', '', true))
    }

    if (step === 0) {
      stepElements.push(segment(zero, data.orthogonal[0], orthogonalColor, 'gram-orthogonal', 'u₁', false, 1, [5, 8]))
    } else {
      stepElements.push(segment(projectionSum, current, auxiliaryColor, 'gram-auxiliary', '', true))
      stepElements.push(segment(zero, data.orthogonal[step], orthogonalColor, 'gram-orthogonal', `u${subscript(step + 1)}`, false, 1, [5, 8 + step * 4]))
    }
  } else {
    data.columns.forEach((vector, index) => {
      stepElements.push(segment(zero, vector, originalColor, 'gram-original', `a${subscript(index + 1)}`, false, 1, [5, -5 - index * 4]))
    })
    data.orthogonal.forEach((vector, index) => {
      stepElements.push(segment(zero, vector, orthogonalColor, 'gram-orthogonal', `u${subscript(index + 1)}`, false, 1, [5, 8 + index * 4]))
    })
  }

  const descriptions = [
    '第一列无需分解，直接得到 u₁ = a₁。',
    '从 a₂ 中减去它在 u₁ 上的投影，余向量就是 u₂。',
    'a₃ 在 span(u₁,u₂) 上的投影等于两个正交投影之和；紫色虚线平行四边形展示这一向量加法。',
    '蓝色实线为原向量，绿色实线为最终正交向量组。',
  ]

  return <article className="interactive-canvas-card canvas-3d orthogonal-card">
    <header><h2>三维正交化：分步观察</h2><p>{descriptions[step]}</p></header>
    <div className="gram-step-switch" aria-label="选择三维正交化步骤">
      {['第 1 步', '第 2 步', '第 3 步', '最终结果'].map((label, index) =>
        <button key={label} className={step === index ? 'active' : ''} onClick={() => setStep(index)}>{label}</button>)}
    </div>
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="interactive-canvas draggable-canvas"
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
      onPointerUp={() => { drag.current = null }}
      onPointerCancel={() => { drag.current = null }}
      role="img" aria-label="可拖动旋转并分步查看的三维施密特正交化">
      <GramMarkers />
      <rect width={SIZE} height={SIZE} fill="#fbfdff" />
      {gridLines}
      {axis([4.5, 0, 0], 'x')}{axis([0, 4.5, 0], 'y')}{axis([0, 0, 4.5], 'z')}
      {stepElements}
      <circle cx={CENTER} cy={CENTER} r="3" fill="#172337" />
    </svg>
    <div className="drag-hint">拖动旋转 · 仅正交化，不做单位化</div>
  </article>
}

function GramMarkers() {
  return <defs>
    <marker id="gram-original" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
      <path d="M0,0 L0,10 L10,5 z" fill={originalColor} />
    </marker>
    <marker id="gram-orthogonal" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0,0 L0,8 L8,4 z" fill={orthogonalColor} />
    </marker>
    <marker id="gram-auxiliary" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0,0 L0,8 L8,4 z" fill={auxiliaryColor} />
    </marker>
  </defs>
}

function gramSchmidt(matrix: number[][]): GramData {
  const columns = Array.from({ length: matrix.length }, (_, column) => matrix.map(row => row[column]))
  const orthogonal: number[][] = []
  const projectionParts: number[][][] = []
  const projectionSums: number[][] = []

  for (const column of columns) {
    const nonzeroPrevious = orthogonal.filter(vector => norm(vector) > 1e-8)
    const parts = nonzeroPrevious.map(vector => scale(vector, dot(column, vector) / dot(vector, vector)))
    const sum = parts.reduce(
      (total, item) => total.map((value, index) => value + item[index]),
      Array(column.length).fill(0),
    )
    projectionParts.push(parts)
    projectionSums.push(sum)
    orthogonal.push(column.map((value, index) => value - sum[index]))
  }

  return { columns, orthogonal, projectionParts, projectionSums }
}

function dot(left: number[], right: number[]) {
  return left.reduce((sum, value, index) => sum + value * right[index], 0)
}
function norm(vector: number[]) {
  return Math.hypot(...vector)
}
function scale(vector: number[], factor: number) {
  return vector.map(value => value * factor)
}

function subscript(value: number) {
  const digits = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']
  return String(value).replace(/\d/g, digit => digits[Number(digit)])
}
