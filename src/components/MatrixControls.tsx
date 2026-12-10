import { useState } from 'react'
import type { Matrix2 } from '../types'

interface Props { matrix: Matrix2; onChange: (matrix: Matrix2) => void; onReset: () => void }
type TransformKind = 'custom' | 'flip' | 'shear' | 'scale' | 'rotate'
type FlipMode = 'x' | 'y' | 'origin' | 'line'
type ShearMode = 'x' | 'y'

const categories: Array<{ id: TransformKind; name: string; symbol: string }> = [
  { id: 'custom', name: '自定义', symbol: 'A' },
  { id: 'flip', name: '翻转', symbol: '↔' },
  { id: 'shear', name: '剪切', symbol: '▱' },
  { id: 'scale', name: '缩放', symbol: '⤢' },
  { id: 'rotate', name: '旋转', symbol: '↻' },
]

const rounded = (value: number) => Math.abs(value) < 0.0005 ? 0 : Number(value.toFixed(3))

export function MatrixControls({ matrix, onChange, onReset }: Props) {
  const [kind, setKind] = useState<TransformKind>('custom')
  const [flipMode, setFlipMode] = useState<FlipMode>('x')
  const [shearMode, setShearMode] = useState<ShearMode>('x')
  const [reflectK, setReflectK] = useState(1)
  const [shearK, setShearK] = useState(.5)
  const [scaleX, setScaleX] = useState(1.4)
  const [scaleY, setScaleY] = useState(1)
  const [alpha, setAlpha] = useState(45)
  const values = matrix.flat()

  const flipMatrix = (mode: FlipMode, k = reflectK): Matrix2 => {
    if (mode === 'x') return [[1, 0], [0, -1]]
    if (mode === 'y') return [[-1, 0], [0, 1]]
    if (mode === 'origin') return [[-1, 0], [0, -1]]
    const denominator = 1 + k * k
    return [[rounded((1-k*k)/denominator), rounded(2*k/denominator)], [rounded(2*k/denominator), rounded((k*k-1)/denominator)]]
  }
  const shearMatrix = (mode: ShearMode, k = shearK): Matrix2 => mode === 'x' ? [[1, k], [0, 1]] : [[1, 0], [k, 1]]
  const scaleMatrix = (x = scaleX, y = scaleY): Matrix2 => [[x, 0], [0, y]]
  const rotationMatrix = (degrees: number): Matrix2 => { const radians = degrees * Math.PI / 180; const cosine = rounded(Math.cos(radians)); const sine = rounded(Math.sin(radians)); return [[cosine, -sine], [sine, cosine]] }

  const selectKind = (next: TransformKind) => {
    setKind(next)
    if (next === 'custom') { onReset(); return }
    if (next === 'flip') onChange(flipMatrix(flipMode))
    if (next === 'shear') onChange(shearMatrix(shearMode))
    if (next === 'scale') onChange(scaleMatrix())
    if (next === 'rotate') onChange(rotationMatrix(alpha))
  }
  const update = (index: number, value: number) => { const next = [...values]; next[index] = value; setKind('custom'); onChange([[next[0], next[1]], [next[2], next[3]]]) }
  const chooseFlip = (mode: FlipMode) => { setFlipMode(mode); onChange(flipMatrix(mode)) }
  const chooseShear = (mode: ShearMode) => { setShearMode(mode); onChange(shearMatrix(mode)) }

  return <section className="transform-controls" aria-labelledby="transform-heading">
    <div className="transform-control-heading"><div><span className="eyebrow">选择一种变换</span><h2 id="transform-heading">观察矩阵如何改变图形</h2></div><button className="reset-button" onClick={() => { setKind('custom'); onReset() }}>恢复单位矩阵</button></div>
    <div className="transform-category-tabs">{categories.map(category => <button key={category.id} className={kind === category.id ? 'active' : ''} onClick={() => selectKind(category.id)}><i>{category.symbol}</i><span>{category.name}</span></button>)}</div>
    <div className="transform-editor-layout">
      <div className="transform-editor-copy"><span className="eyebrow">实际变换矩阵</span><h3>{kind === 'custom' ? '自定义矩阵 A' : `${categories.find(item => item.id === kind)?.name}矩阵 A`}</h3><p>中间显示当前实际参与计算的数值。你也可以直接修改任意元素。</p>{kind === 'rotate' && <div className="rotation-standard"><span>标准旋转矩阵</span><div><i>R(α) =</i><div className="symbolic-matrix"><b>cos α</b><b>−sin α</b><b>sin α</b><b>cos α</b></div></div></div>}</div>
      <div className="centered-matrix-editor"><span>A =</span><div className="matrix-input-bracket"><div>{values.map((value, index) => <input key={index} aria-label={`矩阵元素 ${index + 1}`} type="number" step="0.1" value={rounded(value)} onChange={event => update(index, Number(event.target.value))}/>)}</div></div></div>
      <aside className="transform-options">
        {kind === 'custom' && <div className="option-empty"><i>A</i><strong>自由编辑模式</strong><p>选择上方变换类型，可显示对应的参数选项。</p></div>}
        {kind === 'flip' && <><span className="option-title">选择翻转轴</span><div className="option-buttons four"><button className={flipMode==='x'?'active':''} onClick={() => chooseFlip('x')}>关于 x 轴</button><button className={flipMode==='y'?'active':''} onClick={() => chooseFlip('y')}>关于 y 轴</button><button className={flipMode==='origin'?'active':''} onClick={() => chooseFlip('origin')}>关于原点</button><button className={flipMode==='line'?'active':''} onClick={() => chooseFlip('line')}>关于 y = kx</button></div>{flipMode === 'line' && <RangeControl label="直线斜率 k" value={reflectK} min={-2} max={2} step={.1} onChange={value => { setReflectK(value); onChange(flipMatrix('line', value)) }}/>}</>}
        {kind === 'shear' && <><span className="option-title">选择剪切方向</span><div className="option-buttons"><button className={shearMode==='x'?'active':''} onClick={() => chooseShear('x')}>沿 x 方向</button><button className={shearMode==='y'?'active':''} onClick={() => chooseShear('y')}>沿 y 方向</button></div><RangeControl label="剪切系数 k" value={shearK} min={-2} max={2} step={.1} onChange={value => { setShearK(value); onChange(shearMatrix(shearMode, value)) }}/></>}
        {kind === 'scale' && <><span className="option-title">分方向缩放</span><RangeControl label="x 方向比例 kₓ" value={scaleX} min={.2} max={2} step={.1} onChange={value => { setScaleX(value); onChange(scaleMatrix(value, scaleY)) }}/><RangeControl label="y 方向比例 kᵧ" value={scaleY} min={.2} max={2} step={.1} onChange={value => { setScaleY(value); onChange(scaleMatrix(scaleX, value)) }}/><div className="option-formula">A = diag(kₓ, kᵧ) · det(A) = kₓkᵧ</div></>}
        {kind === 'rotate' && <><span className="option-title">逆时针旋转 α 角</span><RangeControl label="旋转角度 α" value={alpha} min={-180} max={180} step={1} suffix="°" onChange={value => { setAlpha(value); onChange(rotationMatrix(value)) }}/><div className="option-formula">α = {alpha}° · {alpha < 0 ? '顺时针' : '逆时针'}</div></>}
      </aside>
    </div>
  </section>
}

function RangeControl({ label, value, min, max, step, suffix = '', onChange }: { label: string; value: number; min: number; max: number; step: number; suffix?: string; onChange: (value: number) => void }) {
  return <label className="transform-range"><span>{label}<strong>{value}{suffix}</strong></span><input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))}/><small><b>{min}{suffix}</b><b>{max}{suffix}</b></small></label>
}
