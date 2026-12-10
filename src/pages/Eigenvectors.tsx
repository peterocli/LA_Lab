import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Matrix2, Page, Vector2 } from '../types'
import { formatNumber, multiplyVector } from '../utils/matrix'

type Dimension = '2d' | '3d'
type Vector3 = [number, number, number]
type Matrix3 = [Vector3, Vector3, Vector3]
type EigenItem = { lambda: number; vector: number[]; basis: number[][] }

function eigenData2([[a, b], [c, d]]: Matrix2) {
  const trace = a + d
  const determinant = a * d - b * c
  const discriminant = trace * trace - 4 * determinant
  if (discriminant < -.000001) return { complex: true, scalar: false, items: [] as EigenItem[] }
  const roots = Math.abs(discriminant) < .000001 ? [trace / 2] : [(trace + Math.sqrt(discriminant)) / 2, (trace - Math.sqrt(discriminant)) / 2]
  const scalar = Math.abs(b) < 1e-8 && Math.abs(c) < 1e-8 && Math.abs(a - d) < 1e-8
  const items = roots.map(lambda => { const basis = nullspace([[a-lambda,b],[c,d-lambda]]); return { lambda, vector: basis[0] ?? [1,0], basis } })
  return { complex: false, scalar, items }
}

function eigenData3(matrix: Matrix3) {
  const trace = matrix[0][0] + matrix[1][1] + matrix[2][2]
  const coefficient2 = matrix[0][0] * matrix[1][1] + matrix[0][0] * matrix[2][2] + matrix[1][1] * matrix[2][2] - matrix[0][1] * matrix[1][0] - matrix[0][2] * matrix[2][0] - matrix[1][2] * matrix[2][1]
  const determinant = determinant3(matrix)
  const cubicA = -trace
  const cubicB = coefficient2
  const cubicC = -determinant
  const p = cubicB - cubicA * cubicA / 3
  const q = 2 * cubicA ** 3 / 27 - cubicA * cubicB / 3 + cubicC
  const discriminant = q * q / 4 + p * p * p / 27
  let roots: number[]
  let complexPair = false
  let complexValues: [number, number] | null = null
  if (discriminant > 1e-9) {
    const first = Math.cbrt(-q / 2 + Math.sqrt(discriminant))
    const second = Math.cbrt(-q / 2 - Math.sqrt(discriminant))
    roots = [first + second - cubicA / 3]
    complexValues = [-(first + second) / 2 - cubicA / 3, Math.abs(Math.sqrt(3) * (first - second) / 2)]
    complexPair = true
  } else if (Math.abs(p) < 1e-9 && Math.abs(q) < 1e-9) {
    roots = [-cubicA / 3]
  } else {
    const radius = 2 * Math.sqrt(Math.max(0, -p / 3))
    const cosine = Math.max(-1, Math.min(1, (3 * q / (2 * p)) * Math.sqrt(-3 / p)))
    const angle = Math.acos(cosine) / 3
    roots = [0, 1, 2].map(index => radius * Math.cos(angle - 2 * Math.PI * index / 3) - cubicA / 3)
      .sort((left, right) => right - left)
      .filter((value, index, list) => index === 0 || Math.abs(value - list[index - 1]) > 1e-6)
  }
  const scalar = matrix.every((row, rowIndex) => row.every((value, columnIndex) => Math.abs(value - (rowIndex === columnIndex ? matrix[0][0] : 0)) < 1e-8))
  const items = roots.map(lambda => { const basis = nullspace(matrix.map((row,rowIndex)=>row.map((value,columnIndex)=>value-(rowIndex===columnIndex?lambda:0)))); return { lambda, vector: basis[0] ?? [1,0,0], basis } })
  return { complexPair, complexValues, scalar, items }
}

const SIZE = 520
const CENTER = 260
const SCALE = 43
const grid = Array.from({ length: 13 }, (_, index) => index - 6)
const colors = ['#1684ef', '#ef7866', '#25a47a']

export function Eigenvectors({ navigate }: { navigate: (page: Page) => void }) {
  const [dimension, setDimension] = useState<Dimension>('2d')
  const [matrix2, setMatrix2] = useState<Matrix2>([[2, 1], [1, 2]])
  const [matrix3, setMatrix3] = useState<Matrix3>([[2, 1, 0], [1, 2, 1], [0, 1, 2]])
  const data2 = useMemo(() => eigenData2(matrix2), [matrix2])
  const data3 = useMemo(() => eigenData3(matrix3), [matrix3])
  const matrix = dimension === '2d' ? matrix2 : matrix3
  const values = matrix.flat()
  const data = dimension === '2d' ? data2 : data3
  const update = (index: number, value: number) => {
    if (dimension === '2d') {
      const next = [...matrix2.flat()]; next[index] = value
      setMatrix2([[next[0], next[1]], [next[2], next[3]]])
    } else {
      const next = [...matrix3.flat()]; next[index] = value
      setMatrix3([[next[0], next[1], next[2]], [next[3], next[4], next[5]], [next[6], next[7], next[8]]])
    }
  }

  return <main className="interactive-page page-shell">
    <button className="back-link" onClick={() => navigate('experiments')}>← 所有实验</button>
    <header className="interactive-header"><div><span className="eyebrow">实验 03</span><h1>特征值与特征向量</h1></div><p>在二维或三维空间中观察特征向量经过矩阵变换后保持方向不变，以及特征值如何决定缩放倍数。</p></header>
    <div className="dimension-switch" aria-label="选择矩阵阶数"><button className={dimension === '2d' ? 'active' : ''} onClick={() => setDimension('2d')}>二阶方阵</button><button className={dimension === '3d' ? 'active' : ''} onClick={() => setDimension('3d')}>三阶方阵</button></div>
    <section className="interactive-layout">
      <aside className="interactive-controls"><h2>{dimension === '2d' ? '2 × 2' : '3 × 3'} 矩阵 A</h2><div className={`compact-matrix matrix-${dimension === '2d' ? 2 : 3}`}><div>{values.map((value, index) => <input aria-label={`矩阵第 ${index + 1} 个元素`} key={index} type="number" step=".1" value={value} onChange={event => update(index, Number(event.target.value))}/>)}</div></div><EigenResults dimension={dimension} data={data} scalarValue={matrix[0][0]}/></aside>
      {dimension === '2d' ? <EigenCanvas2D matrix={matrix2} data={data2}/> : <EigenCanvas3D matrix={matrix3} data={data3}/>} 
    </section>
  </main>
}

function EigenResults({ dimension, data, scalarValue }: { dimension: Dimension; data: ReturnType<typeof eigenData2> | ReturnType<typeof eigenData3>; scalarValue: number }) {
  const complex = dimension === '2d' ? 'complex' in data && data.complex : 'complexPair' in data && data.complexPair
  const complexValues = 'complexValues' in data ? data.complexValues : null
  return <div className="eigen-results">{data.scalar ? <div className="eigen-message"><strong>整个空间都是特征子空间</strong><p>所有非零向量都是特征向量，标准基可作为一组基，特征值 λ = {formatNumber(scalarValue)}。</p></div> : <>{data.items.map((item, index) => <div className="eigen-result" key={index}><span>λ{index + 1}</span><strong>{formatNumber(item.lambda)}</strong><p className="eigen-basis">E<sub>{formatNumber(item.lambda)}</sub> = span {'{'}{item.basis.map(vector => `(${vector.map(formatNumber).join(', ')})`).join(', ')}{'}'}</p></div>)}{complex && <div className="eigen-message"><strong>{dimension === '2d' ? '没有实特征子空间' : '另有一对共轭复特征值'}</strong><p>{dimension === '2d' ? '该矩阵在实平面中没有保持方向的非零向量。' : complexValues ? `λ₂,₃ = ${formatNumber(complexValues[0])} ± ${formatNumber(complexValues[1])}i；三维图形仅展示实特征子空间。` : '三维图形仅展示对应于实特征值的特征子空间。'}</p></div>}</>}</div>
}

function EigenCanvas2D({ matrix, data }: { matrix: Matrix2; data: ReturnType<typeof eigenData2> }) {
  const screen = ([x, y]: Vector2): Vector2 => [CENTER + x * SCALE, CENTER - y * SCALE]
  return <article className="interactive-canvas-card">
    <header><h2>二维特征子空间</h2><p>虚线表示完整特征子空间；箭头表示它的一组基向量及对应的 Av。</p></header>
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="interactive-canvas">
      <EigenMarkers count={2}/><rect width={SIZE} height={SIZE} fill="#fbfdff"/>
      {grid.map(n => <line key={`x${n}`} x1={CENTER + n * SCALE} y1="0" x2={CENTER + n * SCALE} y2={SIZE} className="grid-line"/>)}
      {grid.map(n => <line key={`y${n}`} x1="0" y1={CENTER - n * SCALE} x2={SIZE} y2={CENTER - n * SCALE} className="grid-line"/>)}
      <line x1="0" y1={CENTER} x2={SIZE} y2={CENTER} className="axis"/>
      <line x1={CENTER} y1="0" x2={CENTER} y2={SIZE} className="axis"/>
      {data.scalar && <rect x="10" y="10" width={SIZE-20} height={SIZE-20} rx="12" fill="#1684ef" fillOpacity=".035" stroke="#1684ef" strokeWidth="1.5" strokeDasharray="7 6" opacity=".55"/>}
      {!data.complex && !data.scalar && data.items.map((item,index)=>{
        const vector=item.basis[0] as Vector2
        const start=screen([-vector[0]*7,-vector[1]*7])
        const end=screen([vector[0]*7,vector[1]*7])
        return <line key={`space-${index}`} x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={colors[index]} strokeWidth="1.5" strokeDasharray="7 6" opacity=".55"/>
      })}
      {!data.complex && data.items.flatMap((item,itemIndex)=>item.basis.map((basis,basisIndex)=>{
        const color=colors[itemIndex]
        const vector=basis as Vector2
        const end=screen(vector)
        const transformedEnd=screen(multiplyVector(matrix,vector))
        const label=item.basis.length>1?`${itemIndex+1},${basisIndex+1}`:`${itemIndex+1}`
        return <g key={`basis-${itemIndex}-${basisIndex}`}>
          <line x1={CENTER} y1={CENTER} x2={transformedEnd[0]} y2={transformedEnd[1]} stroke={color} strokeWidth="2.6" opacity=".42" markerEnd={`url(#eigen-av-${itemIndex})`}/>
          <VectorLabel x={transformedEnd[0]+8} y={transformedEnd[1]+16} color={color} opacity={.7} prefix="Av" index={label}/>
          <line x1={CENTER} y1={CENTER} x2={end[0]} y2={end[1]} stroke={color} strokeWidth="2.6" markerEnd={`url(#eigen-v-${itemIndex})`}/>
          <VectorLabel x={end[0]+8} y={end[1]-8} color={color} prefix="v" index={label}/>
        </g>
      }))}
      <circle cx={CENTER} cy={CENTER} r="3" fill="#172337"/>
    </svg>
  </article>
}

function EigenCanvas3D({ matrix, data }: { matrix: Matrix3; data: ReturnType<typeof eigenData3> }) {
  const [rotation, setRotation] = useState({ yaw: -.65, pitch: .48 })
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const project = ([x,y,z]: number[]): Vector2 => { const cy=Math.cos(rotation.yaw),sy=Math.sin(rotation.yaw),cp=Math.cos(rotation.pitch),sp=Math.sin(rotation.pitch); const x1=cy*x+sy*z,z1=-sy*x+cy*z,y1=cp*y-sp*z1; return [CENTER+x1*50,CENTER-y1*50] }
  const axis = (end: Vector3, color: string, label: string) => { const point=project(end); return <g><line x1={CENTER} y1={CENTER} x2={point[0]} y2={point[1]} stroke={color} strokeWidth="1.5" markerEnd="url(#eigen-axis)"/><text x={point[0]+7} y={point[1]-7} fill={color}>{label}</text></g> }
  const gridLines=[] as ReactNode[]; for(let n=-5;n<=5;n++){const a=project([n,-5,0]),b=project([n,5,0]),c=project([-5,n,0]),d=project([5,n,0]);gridLines.push(<line key={`gx${n}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="grid-line"/>,<line key={`gy${n}`} x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} className="grid-line"/>)}
  return <article className="interactive-canvas-card canvas-3d">
    <header><h2>三维特征子空间</h2><p>虚线表示特征直线或特征平面；箭头表示各子空间的一组基。</p></header>
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="interactive-canvas draggable-canvas"
      onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);drag.current={x:event.clientX,y:event.clientY,...rotation}}}
      onPointerMove={event=>{if(!drag.current)return;setRotation({yaw:drag.current.yaw+(event.clientX-drag.current.x)*.012,pitch:Math.max(-1.3,Math.min(1.3,drag.current.pitch+(event.clientY-drag.current.y)*.01))})}}
      onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}
      role="img" aria-label="可拖动旋转、显示特征子空间及其基的三阶方阵视图">
      <EigenMarkers count={3}/>
      <defs><marker id="eigen-axis" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L0,5 L5,2.5 z" fill="#7c899a"/></marker></defs>
      <rect width={SIZE} height={SIZE} fill="#fbfdff"/>{gridLines}
      {axis([5,0,0],'#e3655a','x')}{axis([0,5,0],'#40a174','y')}{axis([0,0,5],'#5379d8','z')}
      {!data.scalar && data.items.map((item,index)=>{
        const color=colors[index]
        if(item.basis.length===1){
          const start=project(item.basis[0].map(value=>-value*5))
          const end=project(item.basis[0].map(value=>value*5))
          return <line key={`space-${index}`} x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={color} strokeWidth="1.5" strokeDasharray="7 6" opacity=".55"/>
        }
        const first=item.basis[0],second=item.basis[1]
        const corners=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>project(first.map((value,coordinate)=>(a*value+b*second[coordinate])*3)))
        return <g key={`space-${index}`}>
          <polygon points={corners.map(point=>point.join(',')).join(' ')} fill={color} fillOpacity=".08" stroke={color} strokeWidth="1.5" strokeDasharray="7 6" opacity=".7"/>
          <line x1={corners[0][0]} y1={corners[0][1]} x2={corners[2][0]} y2={corners[2][1]} stroke={color} strokeWidth="1" strokeDasharray="5 7" opacity=".35"/>
          <line x1={corners[1][0]} y1={corners[1][1]} x2={corners[3][0]} y2={corners[3][1]} stroke={color} strokeWidth="1" strokeDasharray="5 7" opacity=".35"/>
        </g>
      })}
      {data.items.flatMap((item,itemIndex)=>item.basis.map((vector,basisIndex)=>{
        const color=colors[itemIndex]
        const end=project(vector)
        const transformedEnd=project(multiplyMatrix3Vector(matrix,vector))
        const label=item.basis.length>1?`${itemIndex+1},${basisIndex+1}`:`${itemIndex+1}`
        return <g key={`basis-${itemIndex}-${basisIndex}`}>
          <line x1={CENTER} y1={CENTER} x2={transformedEnd[0]} y2={transformedEnd[1]} stroke={color} strokeWidth="2.7" opacity=".42" markerEnd={`url(#eigen-av-${itemIndex})`}/>
          <VectorLabel x={transformedEnd[0]+8} y={transformedEnd[1]+16} color={color} opacity={.7} prefix="Av" index={label}/>
          <line x1={CENTER} y1={CENTER} x2={end[0]} y2={end[1]} stroke={color} strokeWidth="2.7" markerEnd={`url(#eigen-v-${itemIndex})`}/>
          <VectorLabel x={end[0]+8} y={end[1]-8} color={color} prefix="v" index={label}/>
        </g>
      }))}
      <circle cx={CENTER} cy={CENTER} r="3" fill="#172337"/>
    </svg>
    <div className="drag-hint">拖动旋转 · 当前视角 {Math.round(rotation.yaw*180/Math.PI)}° / {Math.round(rotation.pitch*180/Math.PI)}°</div>
  </article>
}

function VectorLabel({ x, y, color, opacity, prefix, index }: { x: number; y: number; color: string; opacity?: number; prefix: 'v' | 'Av'; index: string }) {
  return <text x={x} y={y} fill={color} opacity={opacity}>{prefix}<tspan baselineShift="sub" fontSize="70%">{index}</tspan></text>
}

function EigenMarkers({ count }: { count: number }) { return <defs>{colors.slice(0,count).flatMap((color,index)=>[<marker key={`v-${index}`} id={`eigen-v-${index}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L0,5 L5,2.5 z" fill={color}/></marker>,<marker key={`av-${index}`} id={`eigen-av-${index}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L0,5 L5,2.5 z" fill={color} opacity=".55"/></marker>])}</defs> }
function multiplyMatrix3Vector(matrix: Matrix3, vector: number[]) { return matrix.map(row => row.reduce((sum,value,index)=>sum+value*vector[index],0)) }
function determinant3(matrix: number[][]) { return matrix[0][0]*(matrix[1][1]*matrix[2][2]-matrix[1][2]*matrix[2][1])-matrix[0][1]*(matrix[1][0]*matrix[2][2]-matrix[1][2]*matrix[2][0])+matrix[0][2]*(matrix[1][0]*matrix[2][1]-matrix[1][1]*matrix[2][0]) }
function nullspace(matrix: number[][]) {
  const reduced=matrix.map(row=>[...row]);const rowCount=reduced.length,columnCount=reduced[0].length,pivots:number[]=[];let pivotRow=0
  for(let column=0;column<columnCount&&pivotRow<rowCount;column++){let best=pivotRow;for(let row=pivotRow+1;row<rowCount;row++)if(Math.abs(reduced[row][column])>Math.abs(reduced[best][column]))best=row;if(Math.abs(reduced[best][column])<1e-6)continue;[reduced[pivotRow],reduced[best]]=[reduced[best],reduced[pivotRow]];const pivot=reduced[pivotRow][column];reduced[pivotRow]=reduced[pivotRow].map(value=>value/pivot);for(let row=0;row<rowCount;row++){if(row===pivotRow)continue;const factor=reduced[row][column];reduced[row]=reduced[row].map((value,index)=>value-factor*reduced[pivotRow][index])}pivots.push(column);pivotRow++}
  const free=Array.from({length:columnCount},(_,index)=>index).filter(column=>!pivots.includes(column))
  return free.map(freeColumn=>{const vector=Array(columnCount).fill(0);vector[freeColumn]=1;pivots.forEach((pivotColumn,row)=>{vector[pivotColumn]=-reduced[row][freeColumn]});const norm=Math.hypot(...vector);let normalized=vector.map(value=>Math.abs(value/norm)<1e-10?0:value/norm);const signIndex=normalized.findIndex(value=>Math.abs(value)>1e-8);if(signIndex>=0&&normalized[signIndex]<0)normalized=normalized.map(value=>-value);return normalized})
}
