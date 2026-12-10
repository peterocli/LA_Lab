import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Page, Vector2 } from '../types'
import { formatNumber } from '../utils/matrix'

type Dimension = '2d' | '3d'
type Vector = number[]
const SIZE = 520
const CENTER = 260
const grid = Array.from({ length: 13 }, (_, index) => index - 6)

export function VectorCombination({ navigate }: { navigate: (page: Page) => void }) {
  const [dimension, setDimension] = useState<Dimension>('2d')
  const [u2, setU2] = useState<Vector>([2, 1])
  const [v2, setV2] = useState<Vector>([-1, 2])
  const [u3, setU3] = useState<Vector>([2, 1, 1])
  const [v3, setV3] = useState<Vector>([-1, 2, 1])
  const [q3, setQ3] = useState<Vector>([1, -1, 2])
  const [t, setT] = useState(1)
  const [k, setK] = useState(1)
  const [s, setS] = useState(1)
  const [solveError, setSolveError] = useState('')
  const u = dimension === '2d' ? u2 : u3
  const v = dimension === '2d' ? v2 : v3
  const setU = dimension === '2d' ? setU2 : setU3
  const setV = dimension === '2d' ? setV2 : setV3
  const tu = u.map(value => t * value)
  const kv = v.map(value => k * value)
  const sq = q3.map(value => s * value)
  const sum = tu.map((value, index) => value + kv[index] + (dimension === '3d' ? sq[index] : 0))

  const setTargetComponent = (index: number, value: number) => {
    const target = sum.map((item, itemIndex) => itemIndex === index ? value : item)
    if (dimension === '3d') {
      const coefficients = solveThreeBasis(u3, v3, q3, target)
      if (!coefficients) { setSolveError('三个向量线性相关，组合系数不能唯一确定。'); return }
      setT(coefficients[0]); setK(coefficients[1]); setS(coefficients[2]); setSolveError('')
      return
    }
    const uu = dot(u, u), uv = dot(u, v), vv = dot(v, v)
    const denominator = uu * vv - uv * uv
    if (Math.abs(denominator) < 1e-8) { setSolveError('u 与 v 线性相关，组合系数不能唯一确定。'); return }
    const uw = dot(u, target), vw = dot(v, target)
    const nextT = (uw * vv - vw * uv) / denominator
    const nextK = (vw * uu - uw * uv) / denominator
    const reconstructed = u.map((item, itemIndex) => nextT * item + nextK * v[itemIndex])
    const residual = Math.hypot(...target.map((item, itemIndex) => item - reconstructed[itemIndex]))
    setT(nextT); setK(nextK)
    setSolveError(residual > 1e-6 ? '目标向量不在 u、v 张成的平面内，当前显示最接近的投影与系数。' : '')
  }

  const vectorInput = (label: string, value: Vector, setter: (value: Vector) => void) => <div className={`basis-input basis-${value.length}d`}><span>{label}</span><div>{value.map((component, index) => <label key={index}><small>{['x', 'y', 'z'][index]}</small><input type="number" value={component} onChange={event => setter(value.map((item, itemIndex) => itemIndex === index ? Number(event.target.value) : item))}/></label>)}</div></div>

  return <main className="interactive-page page-shell">
    <button className="back-link" onClick={() => navigate('experiments')}>← 所有实验</button>
    <header className="interactive-header"><div><span className="eyebrow">实验 02</span><h1>向量线性组合</h1></div><p>二维空间使用两个向量，三维空间使用三个基向量；改变组合系数或目标向量，实时观察合向量的变化。</p></header>
    <div className="dimension-switch" aria-label="选择空间维度"><button className={dimension === '2d' ? 'active' : ''} onClick={() => { setDimension('2d'); setSolveError('') }}>二维空间</button><button className={dimension === '3d' ? 'active' : ''} onClick={() => { setDimension('3d'); setSolveError('') }}>三维空间</button></div>
    <section className="interactive-layout">
      <aside className="interactive-controls"><span className="eyebrow">{dimension === '2d' ? '二维' : '三维'}向量</span><h2>{dimension === '2d' ? '定义 u 与 v' : '定义三个基向量'}</h2><div className={`basis-input-list ${dimension === '3d' ? 'basis-list-3d' : ''}`}>{vectorInput('u', u, value => { setU(value); setSolveError('') })}{vectorInput('v', v, value => { setV(value); setSolveError('') })}{dimension === '3d' && vectorInput('q', q3, value => { setQ3(value); setSolveError('') })}</div><label className="lab-range"><span>系数 t <strong>{formatNumber(t)}</strong></span><input type="range" min="-20" max="20" step=".1" value={t} onChange={event => { setT(Number(event.target.value)); setSolveError('') }}/></label><label className="lab-range"><span>系数 k <strong>{formatNumber(k)}</strong></span><input type="range" min="-20" max="20" step=".1" value={k} onChange={event => { setK(Number(event.target.value)); setSolveError('') }}/></label>{dimension === '3d' && <label className="lab-range"><span>系数 s <strong>{formatNumber(s)}</strong></span><input type="range" min="-20" max="20" step=".1" value={s} onChange={event => { setS(Number(event.target.value)); setSolveError('') }}/></label>}<div className="target-vector-editor"><span>指定合向量 w</span><div className={`target-components components-${sum.length}`}>{sum.map((component, index) => <label key={index}>{['x', 'y', 'z'][index]}<input type="number" step=".1" value={formatNumber(component)} onChange={event => setTargetComponent(index, Number(event.target.value))}/></label>)}</div><small>修改分量后自动反求 {dimension === '2d' ? 't、k' : 't、k、s'}</small></div><div className={`equation-card ${solveError ? 'equation-error' : ''}`}><span>{solveError ? '组合提示' : '合适的组合系数'}</span><strong>{solveError || (dimension === '2d' ? `t = ${formatNumber(t)}，k = ${formatNumber(k)}` : `t = ${formatNumber(t)}，k = ${formatNumber(k)}，s = ${formatNumber(s)}`)}</strong><p>{dimension === '2d' ? `w = ${formatNumber(t)}u + ${formatNumber(k)}v` : `w = ${formatNumber(t)}u + ${formatNumber(k)}v + ${formatNumber(s)}q`}</p></div></aside>
      {dimension === '2d' ? <VectorCanvas2D u={u as Vector2} v={v as Vector2} tu={tu as Vector2} kv={kv as Vector2} sum={sum as Vector2}/> : <VectorCanvas3D u={u} v={v} q={q3} tu={tu} kv={kv} sq={sq} sum={sum}/>} 
    </section>
  </main>
}

function VectorCanvas2D({ u, v, tu, kv, sum }: { u: Vector2; v: Vector2; tu: Vector2; kv: Vector2; sum: Vector2 }) {
  const scale = 28
  const screen = ([x, y]: Vector2): Vector2 => [CENTER + x * scale, CENTER - y * scale]
  const uEnd = screen(u), vEnd = screen(v)
  const arrow = (vector: Vector2, color: string, id: string, label: string, from: Vector2 = [0, 0], dashed = false) => { const start = screen(from), end = screen([from[0] + vector[0], from[1] + vector[1]]); return <g><line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={color} strokeWidth={dashed ? 1.5 : 2.8} strokeDasharray={dashed ? '7 6' : undefined} markerEnd={`url(#${id})`}/>{!dashed && <text x={end[0] + 8} y={end[1] - 8} fill={color}>{label}</text>}</g> }
  return <article className="interactive-canvas-card"><header><h2>二维向量加法</h2><p>浅色箭头是 u、v；紫色箭头是合向量 w。</p></header><svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="interactive-canvas"><VectorMarkers prefix="vc"/><rect width={SIZE} height={SIZE} fill="#fbfdff"/>{grid.map(n => <line key={`x${n}`} x1={CENTER + n * scale} y1="0" x2={CENTER + n * scale} y2={SIZE} className="grid-line"/>)}{grid.map(n => <line key={`y${n}`} x1="0" y1={CENTER - n * scale} x2={SIZE} y2={CENTER - n * scale} className="grid-line"/>)}<line x1="0" y1={CENTER} x2={SIZE} y2={CENTER} className="axis"/><line x1={CENTER} y1="0" x2={CENTER} y2={SIZE} className="axis"/><g opacity=".42"><line x1={CENTER} y1={CENTER} x2={uEnd[0]} y2={uEnd[1]} stroke="#1684ef" strokeWidth="2" markerEnd="url(#vc-u)"/><text x={uEnd[0]+8} y={uEnd[1]+17} fill="#1684ef">u</text><line x1={CENTER} y1={CENTER} x2={vEnd[0]} y2={vEnd[1]} stroke="#ef7866" strokeWidth="2" markerEnd="url(#vc-v)"/><text x={vEnd[0]+8} y={vEnd[1]+17} fill="#ef7866">v</text></g>{arrow(tu,'#1684ef','vc-u','tu')}{arrow(kv,'#ef7866','vc-v','kv')}{arrow(kv,'#ef7866','vc-v','',tu,true)}{arrow(tu,'#1684ef','vc-u','',kv,true)}{arrow(sum,'#755be2','vc-sum','w')}<circle cx={CENTER} cy={CENTER} r="3" fill="#172337"/></svg></article>
}

function VectorCanvas3D({ u, v, q, tu, kv, sq, sum }: { u: Vector; v: Vector; q: Vector; tu: Vector; kv: Vector; sq: Vector; sum: Vector }) {
  const [rotation, setRotation] = useState({ yaw: -.65, pitch: .48 })
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const project = ([x, y, z]: Vector): Vector2 => { const cy=Math.cos(rotation.yaw),sy=Math.sin(rotation.yaw),cp=Math.cos(rotation.pitch),sp=Math.sin(rotation.pitch); const x1=cy*x+sy*z,z1=-sy*x+cy*z,y1=cp*y-sp*z1; return [CENTER+x1*35,CENTER-y1*35] }
  const axis = (end: Vector, color: string, label: string) => { const point=project(end); return <g><line x1={CENTER} y1={CENTER} x2={point[0]} y2={point[1]} stroke={color} strokeWidth="1.6" markerEnd="url(#v3-axis)"/><text x={point[0]+7} y={point[1]-7} fill={color}>{label}</text></g> }
  const arrow = (vector: Vector, color: string, id: string, label: string, from: Vector=[0,0,0], muted=false, dashed=false) => { const start=project(from),end=project(vector.map((value,index)=>value+(from[index]??0))); return <g opacity={muted ? .42 : 1}><line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={color} strokeWidth={dashed?1.4:muted?1.8:2.8} strokeDasharray={dashed?'7 6':undefined} markerEnd={`url(#${id})`}/>{!dashed&&<text x={end[0]+7} y={end[1]-7} fill={color}>{label}</text>}</g> }
  const dashedEdge = (from: Vector, to: Vector, color: string, key: string) => { const start=project(from),end=project(to); return <line key={key} x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={color} strokeWidth="1.45" strokeDasharray="7 6" opacity=".68"/> }
  const gridLines=[] as ReactNode[]; for(let n=-5;n<=5;n++){const a=project([n,-5,0]),b=project([n,5,0]),c=project([-5,n,0]),d=project([5,n,0]);gridLines.push(<line key={`gx${n}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="grid-line"/>,<line key={`gy${n}`} x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} className="grid-line"/>)}
  const tuKv = tu.map((value, index) => value + kv[index])
  const tuSq = tu.map((value, index) => value + sq[index])
  const kvSq = kv.map((value, index) => value + sq[index])
  const parallelepipedEdges = [
    dashedEdge(kv, tuKv, '#1684ef', 'a-from-b'), dashedEdge(sq, tuSq, '#1684ef', 'a-from-c'), dashedEdge(kvSq, sum, '#1684ef', 'a-from-bc'),
    dashedEdge(tu, tuKv, '#ef7866', 'b-from-a'), dashedEdge(sq, kvSq, '#ef7866', 'b-from-c'), dashedEdge(tuSq, sum, '#ef7866', 'b-from-ac'),
    dashedEdge(tu, tuSq, '#25a47a', 'c-from-a'), dashedEdge(kv, kvSq, '#25a47a', 'c-from-b'), dashedEdge(tuKv, sum, '#25a47a', 'c-from-ab'),
  ]
  return <article className="interactive-canvas-card canvas-3d"><header><h2>三维向量线性组合</h2><p>蓝、橙、绿表示三个分量向量，虚线棱围成对应的平行六面体。</p></header><svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="interactive-canvas draggable-canvas" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);drag.current={x:event.clientX,y:event.clientY,...rotation}}} onPointerMove={event=>{if(!drag.current)return;setRotation({yaw:drag.current.yaw+(event.clientX-drag.current.x)*.012,pitch:Math.max(-1.3,Math.min(1.3,drag.current.pitch+(event.clientY-drag.current.y)*.01))})}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} role="img" aria-label="可拖动旋转、显示平行六面体的三个三维向量线性组合"><VectorMarkers prefix="v3"/><defs><marker id="v3-axis" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L0,5 L5,2.5 z" fill="#7c899a"/></marker></defs><rect width={SIZE} height={SIZE} fill="#fbfdff"/>{gridLines}{axis([5.7,0,0],'#e3655a','x')}{axis([0,5.7,0],'#40a174','y')}{axis([0,0,5.7],'#5379d8','z')}{parallelepipedEdges}{arrow(u,'#1684ef','v3-u','u',[0,0,0],true)}{arrow(v,'#ef7866','v3-v','v',[0,0,0],true)}{arrow(q,'#25a47a','v3-q','q',[0,0,0],true)}{arrow(tu,'#1684ef','v3-u','tu')}{arrow(kv,'#ef7866','v3-v','kv')}{arrow(sq,'#25a47a','v3-q','sq')}{arrow(sum,'#755be2','v3-sum','w')}<circle cx={CENTER} cy={CENTER} r="3" fill="#172337"/></svg><div className="drag-hint">拖动旋转 · 当前视角 {Math.round(rotation.yaw*180/Math.PI)}° / {Math.round(rotation.pitch*180/Math.PI)}°</div></article>
}

function VectorMarkers({ prefix }: { prefix: string }) { return <defs>{[['u','#1684ef'],['v','#ef7866'],['q','#25a47a'],['sum','#755be2']].map(([id,color])=><marker key={id} id={`${prefix}-${id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L0,5 L5,2.5 z" fill={color}/></marker>)}</defs> }
function dot(left: Vector, right: Vector) { return left.reduce((sum, value, index) => sum + value * right[index], 0) }
function determinant3(matrix: number[][]) { return matrix[0][0] * (matrix[1][1] * matrix[2][2] - matrix[1][2] * matrix[2][1]) - matrix[0][1] * (matrix[1][0] * matrix[2][2] - matrix[1][2] * matrix[2][0]) + matrix[0][2] * (matrix[1][0] * matrix[2][1] - matrix[1][1] * matrix[2][0]) }
function solveThreeBasis(u: Vector, v: Vector, q: Vector, target: Vector): Vector | null {
  const matrix = [[u[0], v[0], q[0]], [u[1], v[1], q[1]], [u[2], v[2], q[2]]]
  const determinant = determinant3(matrix)
  if (Math.abs(determinant) < 1e-8) return null
  const replaceColumn = (column: number) => matrix.map((row, rowIndex) => row.map((value, columnIndex) => columnIndex === column ? target[rowIndex] : value))
  return [0, 1, 2].map(column => determinant3(replaceColumn(column)) / determinant)
}
