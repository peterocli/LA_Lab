import { useMemo, useState, type CSSProperties } from 'react'
import type { Matrix2, Page, Vector2 } from '../types'
import { formatNumber } from '../utils/matrix'

type SvdResult = { U: Matrix2; sigma: Matrix2; Vt: Matrix2; sigma1: number; sigma2: number }
type VectorStageProps = { center: Vector2; vector: Vector2; scale: number; label: string; color: string; marker: string; size?: number }

const WIDTH = 1000
const HEIGHT = 600

export function SvdGeometry({ navigate }: { navigate: (page: Page) => void }) {
  const [matrix, setMatrix] = useState<Matrix2>([[2, 1], [0.5, 1.5]])
  const [vector, setVector] = useState<Vector2>([1.2, 0.8])
  const svd = useMemo(() => svd2(matrix), [matrix])
  const stages = useMemo(() => {
    const direct = multiply(matrix, vector)
    const afterVt = multiply(svd.Vt, vector)
    const afterSigma = multiply(svd.sigma, afterVt)
    const afterU = multiply(svd.U, afterSigma)
    return { direct, afterVt, afterSigma, afterU, error: Math.hypot(direct[0] - afterU[0], direct[1] - afterU[1]) }
  }, [matrix, svd, vector])
  const plotScale = useMemo(() => {
    const all = [vector, stages.direct, stages.afterVt, stages.afterSigma, stages.afterU]
    const largest = Math.max(1.25, ...all.flatMap(([x, y]) => [Math.abs(x), Math.abs(y)]))
    return Math.max(9, Math.min(58, 68 / largest))
  }, [stages, vector])

  const updateMatrix = (index: number, value: number) => {
    const values = matrix.flat()
    values[index] = value
    setMatrix([[values[0], values[1]], [values[2], values[3]]])
  }
  const updateVector = (index: number, value: number) => {
    setVector(current => index === 0 ? [value, current[1]] : [current[0], value])
  }

  return (
    <main className="interactive-page page-shell">
      <button className="back-link" onClick={() => navigate('experiments')}>← 所有实验</button>
      <header className="interactive-header svd-path-header">
        <div><span className="eyebrow">实验 06</span><h1>奇异值分解的几何意义</h1></div>
        <p>比较一次完成的矩阵变换与“旋转、缩放、再旋转”的 SVD 分解路径。</p>
      </header>

      <section className="svd-path-layout">
        <aside className="interactive-controls svd-path-controls">
          <span className="eyebrow">输入数据</span><h2>矩阵 A 与向量 v</h2>
          <label className="svd-control-label">二阶方阵 A</label>
          <div className="compact-matrix"><div>{matrix.flat().map((value, index) => (
            <input aria-label={`矩阵 A 第 ${index + 1} 个元素`} key={index} type="number" step="0.1" value={value} onChange={event => updateMatrix(index, Number(event.target.value))} />
          ))}</div></div>
          <label className="svd-control-label">向量 v</label>
          <div className="svd-vector-editor">{vector.map((value, index) => (
            <label key={index}><span>v<sub>{index + 1}</sub></span><input aria-label={`向量 v 第 ${index + 1} 个分量`} type="number" step="0.1" value={value} onChange={event => updateVector(index, Number(event.target.value))} /></label>
          ))}</div>
          <div className="singular-metrics">
            <div><span>最大奇异值 σ₁</span><strong>{formatNumber(svd.sigma1)}</strong></div>
            <div><span>最小奇异值 σ₂</span><strong>{formatNumber(svd.sigma2)}</strong></div>
          </div>
          <div className="svd-route-error"><span>两条路径的终点误差</span><strong>‖Av − UΣVᵀv‖ = {formatScientific(stages.error)}</strong></div>
        </aside>

        <div className="svd-path-content">
          <section className="svd-factor-card" aria-label="奇异值分解矩阵">
            <div className="svd-equation-title"><span>奇异值分解</span><strong>A = UΣVᵀ</strong></div>
            <MatrixReadout name="U" matrix={svd.U} note="输出空间中的旋转或反射" />
            <MatrixReadout name="Σ" matrix={svd.sigma} note="沿坐标轴分别缩放" />
            <MatrixReadout name="Vᵀ" matrix={svd.Vt} note="对准右奇异方向" />
          </section>

          <article className="interactive-canvas-card svd-geometry-card svd-route-card">
            <header><h2>两条线性变换路径</h2><p>所有坐标系使用相同尺度；同色终点重合表示 A = UΣVᵀ。</p></header>
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="interactive-canvas" role="img" aria-label="向量 v 直接经过 A 与依次经过 V 转置、Sigma 和 U 的变换路径对比">
              <defs>
                <marker id="svd-input-arrow" markerWidth="7" markerHeight="7" refX="5.8" refY="3.5" orient="auto"><path d="M0,0 L0,7 L7,3.5 z" fill="#1684ef" /></marker>
                <marker id="svd-middle-arrow" markerWidth="7" markerHeight="7" refX="5.8" refY="3.5" orient="auto"><path d="M0,0 L0,7 L7,3.5 z" fill="#755be2" /></marker>
                <marker id="svd-output-arrow" markerWidth="7" markerHeight="7" refX="5.8" refY="3.5" orient="auto"><path d="M0,0 L0,7 L7,3.5 z" fill="#ef7866" /></marker>
              </defs>
              <rect width={WIDTH} height={HEIGHT} fill="#fbfdff" />
              <text x="42" y="52" className="svd-lane-title">路径一 · 直接变换</text>
              <text x="42" y="323" className="svd-lane-title">路径二 · SVD 分解变换</text>
              <line x1="42" y1="292" x2="958" y2="292" className="svd-lane-divider" />
              <VectorStage center={[270, 168]} vector={vector} scale={plotScale} label="v" color="#1684ef" marker="svd-input-arrow" size={92} />
              <Operator x={500} y={168} symbol="A" caption="一次变换" />
              <VectorStage center={[730, 168]} vector={stages.direct} scale={plotScale} label="Av" color="#ef7866" marker="svd-output-arrow" size={92} />
              <VectorStage center={[130, 455]} vector={vector} scale={plotScale} label="v" color="#1684ef" marker="svd-input-arrow" size={76} />
              <Operator x={255} y={455} symbol="Vᵀ" caption="旋转 / 反射" compact />
              <VectorStage center={[375, 455]} vector={stages.afterVt} scale={plotScale} label="Vᵀv" color="#755be2" marker="svd-middle-arrow" size={76} />
              <Operator x={495} y={455} symbol="Σ" caption="轴向缩放" compact />
              <VectorStage center={[615, 455]} vector={stages.afterSigma} scale={plotScale} label="ΣVᵀv" color="#755be2" marker="svd-middle-arrow" size={76} />
              <Operator x={735} y={455} symbol="U" caption="旋转 / 反射" compact />
              <VectorStage center={[855, 455]} vector={stages.afterU} scale={plotScale} label="UΣVᵀv" color="#ef7866" marker="svd-output-arrow" size={76} />
            </svg>
          </article>

          <section className="svd-analysis-grid">
            <div><span>直接路径</span><strong>Av = {vectorText(stages.direct)}</strong><p>矩阵 A 一次作用于 v，直接得到最终向量。</p></div>
            <div><span>分解路径</span><strong>UΣVᵀv = {vectorText(stages.afterU)}</strong><p>Vᵀ 调整方向，Σ 沿正交轴缩放，U 再把结果送到输出方向。</p></div>
            <div className="matched"><span>对比结论</span><strong>两条路径得到同一向量</strong><p>中间过程不同，但终点在浮点误差范围内完全一致。</p></div>
          </section>
        </div>
      </section>
    </main>
  )
}

function MatrixReadout({ name, matrix, note }: { name: string; matrix: Matrix2; note: string }) {
  return <div className="svd-factor"><div><strong>{name}</strong><span>{note}</span></div><div className="standard-matrix"><div className="matrix-values" style={{ '--matrix-cols': 2 } as CSSProperties}>{matrix.flat().map((value, index) => <span key={index}>{formatNumber(value)}</span>)}</div></div></div>
}

function VectorStage({ center, vector, scale, label, color, marker, size = 82 }: VectorStageProps) {
  const end: Vector2 = [center[0] + vector[0] * scale, center[1] - vector[1] * scale]
  const labelX = end[0] + (vector[0] >= 0 ? 8 : -8)
  const labelY = end[1] + (vector[1] >= 0 ? -8 : 18)
  return <g>
    <rect x={center[0] - size} y={center[1] - size} width={size * 2} height={size * 2} rx="16" className="svd-stage-bg" />
    {[-1, 1].map(n => <g key={n}><line x1={center[0] + n * scale} y1={center[1] - size} x2={center[0] + n * scale} y2={center[1] + size} className="grid-line" /><line x1={center[0] - size} y1={center[1] + n * scale} x2={center[0] + size} y2={center[1] + n * scale} className="grid-line" /></g>)}
    <line x1={center[0] - size} y1={center[1]} x2={center[0] + size} y2={center[1]} className="axis" /><line x1={center[0]} y1={center[1] - size} x2={center[0]} y2={center[1] + size} className="axis" />
    <line x1={center[0]} y1={center[1]} x2={end[0]} y2={end[1]} stroke={color} strokeWidth="3" markerEnd={`url(#${marker})`} /><circle cx={center[0]} cy={center[1]} r="3" fill={color} />
    <text x={labelX} y={labelY} fill={color} textAnchor={vector[0] >= 0 ? 'start' : 'end'}>{label}</text><text x={center[0]} y={center[1] + size + 24} textAnchor="middle" className="svd-vector-value">{vectorText(vector)}</text>
  </g>
}

function Operator({ x, y, symbol, caption, compact = false }: { x: number; y: number; symbol: string; caption: string; compact?: boolean }) {
  return <g><line x1={x - (compact ? 34 : 70)} y1={y} x2={x + (compact ? 34 : 70)} y2={y} className="svd-route-line" /><circle cx={x} cy={y} r={compact ? 24 : 29} className="svd-operator-circle" /><text x={x} y={y + 6} textAnchor="middle" className="svd-operator-symbol">{symbol}</text><text x={x} y={y + (compact ? 43 : 49)} textAnchor="middle" className="svd-operator-caption">{caption}</text></g>
}

function svd2(matrix: Matrix2): SvdResult {
  const [[a, b], [c, d]] = matrix
  const s11 = a * a + c * c, s12 = a * b + c * d, s22 = b * b + d * d
  const trace = s11 + s22, root = Math.sqrt(Math.max(0, (s11 - s22) ** 2 + 4 * s12 * s12))
  const lambda1 = (trace + root) / 2, lambda2 = (trace - root) / 2
  const sigma1 = Math.sqrt(Math.max(0, lambda1)), sigma2 = Math.sqrt(Math.max(0, lambda2))
  let v1: Vector2
  if (Math.abs(s12) > 1e-10) v1 = normalize2([s12, lambda1 - s11])
  else v1 = s11 >= s22 ? [1, 0] : [0, 1]
  const v2: Vector2 = [-v1[1], v1[0]]
  const av1 = multiply(matrix, v1), av2 = multiply(matrix, v2)
  const u1: Vector2 = sigma1 > 1e-10 ? [av1[0] / sigma1, av1[1] / sigma1] : [1, 0]
  const u2: Vector2 = sigma2 > 1e-10 ? [av2[0] / sigma2, av2[1] / sigma2] : [-u1[1], u1[0]]
  return { U: [[u1[0], u2[0]], [u1[1], u2[1]]], sigma: [[sigma1, 0], [0, sigma2]], Vt: [[v1[0], v1[1]], [v2[0], v2[1]]], sigma1, sigma2 }
}

function normalize2([x, y]: Vector2): Vector2 { const norm = Math.hypot(x, y); return norm < 1e-10 ? [1, 0] : [x / norm, y / norm] }
function multiply(matrix: Matrix2, [x, y]: Vector2): Vector2 { return [matrix[0][0] * x + matrix[0][1] * y, matrix[1][0] * x + matrix[1][1] * y] }
function vectorText([x, y]: Vector2) { return `(${formatNumber(x)}, ${formatNumber(y)})` }
function formatScientific(value: number) { return value < 1e-10 ? '0' : value.toExponential(2) }
