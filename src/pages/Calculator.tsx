import { useMemo, useState } from 'react'
import type { Page } from '../types'
import { formatNumber } from '../utils/matrix'
import { approximateEigenvalues, determinantOf, gramSchmidt, inverse, resizeMatrix, rref, solveLinearSystem, type Matrix } from '../utils/generalMatrix'

type Tool = 'inverse' | 'determinant' | 'rref' | 'eigen' | 'system' | 'orthogonal'
type GeneralSolution = { particular: number[]; basis: number[][]; freeColumns: number[] }
type Result = { label: string; matrix?: Matrix; scalar?: string; values?: string[]; generalSolution?: GeneralSolution; detail: string }

const tools: Array<{ id: Tool; icon: string; title: string; text: string }> = [
  { id: 'inverse', icon: 'A⁻¹', title: '逆矩阵计算', text: '高斯–若尔当消元求逆' },
  { id: 'determinant', icon: '|A|', title: '行列式计算', text: '消元法计算1 至 5 阶行列式' },
  { id: 'rref', icon: 'R', title: '行最简形', text: '初等行变换化 RREF' },
  { id: 'eigen', icon: 'λ', title: '特征值计算', text: 'QR 迭代近似实特征值' },
  { id: 'system', icon: 'Ax', title: '线性方程组', text: '求解任意形状的线性方程组' },
  { id: 'orthogonal', icon: '⊥', title: '正交与单位化', text: 'Gram–Schmidt 正交化' },
]

function MatrixView({ matrix, name = "A", editable, onChange }: { matrix: Matrix; name?: string; editable?: boolean; onChange?: (row: number, col: number, value: number) => void }) {
  return <div className={`standard-matrix ${editable ? 'editable' : ''}`} style={{ '--matrix-cols': matrix[0]?.length ?? 1 } as React.CSSProperties}><div className="matrix-values">{matrix.flatMap((row, rowIndex) => row.map((value, colIndex) => editable ? <input key={`${rowIndex}-${colIndex}`} aria-label={`${name} 第 ${rowIndex + 1} 行第 ${colIndex + 1} 列`} type="number" step="0.1" value={value} onChange={event => onChange?.(rowIndex, colIndex, Number(event.target.value))}/> : <span key={`${rowIndex}-${colIndex}`}>{formatNumber(value)}</span>))}</div></div>
}

export function Calculator({ navigate }: { navigate: (page: Page) => void }) {
  const [active, setActive] = useState<Tool>('inverse')
  const [rows, setRows] = useState(2)
  const [cols, setCols] = useState(2)
  const [matrix, setMatrix] = useState<Matrix>([[2, 1], [1, 2]])
  const [rightSide, setRightSide] = useState([5, 4])

  const changeSize = (nextRows: number, nextCols: number) => {
    setRows(nextRows); setCols(nextCols); setMatrix(current => resizeMatrix(current, nextRows, nextCols)); setRightSide(current => Array.from({ length: nextRows }, (_, index) => current[index] ?? 0))
  }
  const updateMatrix = (row: number, col: number, value: number) => setMatrix(current => current.map((line, rowIndex) => line.map((item, colIndex) => rowIndex === row && colIndex === col ? value : item)))

  const result = useMemo<Result>(() => {
    const square = rows === cols
    if (active === 'rref') { const reduced = rref(matrix); return { label: 'RREF(A)', matrix: reduced.matrix, detail: `矩阵的秩为 ${reduced.rank}。` } }
    if (active === 'orthogonal') { const q = gramSchmidt(matrix); return q ? { label: '正交单位列向量 Q', matrix: q, detail: 'Q 的各列两两正交且长度为 1。' } : { label: '正交单位列向量 Q', scalar: '无法完成', detail: '列向量线性相关，或列数超过了可用维度。' } }
    if (active === 'system') {
      const solution = solveLinearSystem(matrix, rightSide)
      if (solution.status === 'none') return { label: '方程组 Ax = b', scalar: '无解', detail: '增广矩阵出现了系数全为 0、常数项不为 0 的矛盾行。' }
      if (solution.status === 'unique') return { label: '唯一解 x', matrix: solution.solution.map(value => [value]), detail: `共有 ${cols} 个主元，没有自由变量。` }
      return { label: '无穷多解 · 通解', generalSolution: solution, detail: `共有 ${solution.freeColumns.length} 个自由变量：${solution.freeColumns.map((col, index) => `x${col + 1} = t${index + 1}`).join('，')}。` }
    }
    if (!square) return { label: '尺寸不适用', scalar: '需要方阵', detail: '当前工具要求矩阵的行数与列数相同。请调整矩阵尺寸。' }
    if (active === 'determinant') { const det = determinantOf(matrix) ?? 0; return { label: 'det(A)', scalar: formatNumber(det), detail: det === 0 ? '行列式为 0，矩阵不可逆。' : '使用带主元选择的高斯消元计算。' } }
    if (active === 'inverse') { const output = inverse(matrix); return output ? { label: 'A⁻¹', matrix: output, detail: '通过增广矩阵 [A | I] 的高斯–若尔当消元得到。' } : { label: 'A⁻¹', scalar: '不存在', detail: '矩阵奇异，不能化为单位矩阵。' } }
    const values = approximateEigenvalues(matrix); return values ? { label: '实特征值', values: values.map((value, index) => `λ${index + 1} = ${formatNumber(value)}`), detail: rows <= 2 ? '由特征方程 det(A − λI) = 0 得到。' : '使用 QR 迭代进行数值近似，结果适用于具有实特征值的矩阵。' } : { label: '实特征值', scalar: '暂无法给出实数结果', detail: '矩阵可能含复特征值，或 QR 迭代遇到退化情形。' }
  }, [active, matrix, rightSide, rows, cols])

  return <main className="calculator-page">
    <section className="calculator-hero"><div className="calculator-hero-image" style={{ backgroundImage: `linear-gradient(90deg,rgba(249,252,255,.94) 0%,rgba(249,252,255,.74) 42%,rgba(249,252,255,.08) 78%),url('${import.meta.env.BASE_URL}calculator-hero.jpg')` }}/><div className="page-shell calculator-hero-content"><button className="back-link" onClick={() => navigate('home')}>← 返回首页</button><div><span>CALCULATE</span><h1>矩阵计算，<br/>清晰而简单。</h1><p>自定义矩阵尺寸，选择工具，即刻获得标准形式的结果与解释。</p></div></div></section>
    <section className="calculator-body page-shell">
      <header className="tool-section-heading"><span>计算工具箱</span><h2>选择一项计算</h2></header>
      <div className="tool-card-grid">{tools.map(tool => <button key={tool.id} aria-pressed={active === tool.id} className={`tool-card ${active === tool.id ? 'selected' : ''}`} onClick={() => setActive(tool.id)}><i>{tool.icon}</i><strong>{tool.title}</strong><span>{tool.text}</span><b>›</b></button>)}</div>
      <section className="live-calculator">
        <div className="live-input"><div className="matrix-input-header"><span className="section-label">输入矩阵 A</span><div className="size-controls"><label>行 <select value={rows} onChange={event => changeSize(Number(event.target.value), cols)}>{[1,2,3,4,5].map(value => <option key={value}>{value}</option>)}</select></label><span>×</span><label>列 <select value={cols} onChange={event => changeSize(rows, Number(event.target.value))}>{[1,2,3,4,5].map(value => <option key={value}>{value}</option>)}</select></label></div></div><div className="matrix-scroll"><MatrixView matrix={matrix} editable onChange={updateMatrix}/></div>{active === 'system' && <><span className="section-label secondary">右端向量 b</span><div className="vector-matrix"><MatrixView name="b" matrix={rightSide.map(value => [value])} editable onChange={(row, _col, value) => setRightSide(current => current.map((item, index) => index === row ? value : item))}/></div></>}</div>
        <div className="calculation-divider"><span>→</span></div>
        <div className="live-result" aria-live="polite"><span className="section-label">{result.label}</span>{result.matrix && <div className="result-matrix-scroll"><MatrixView matrix={result.matrix}/></div>}{result.scalar && <strong>{result.scalar}</strong>}{result.values && <div className="eigen-values">{result.values.map(value => <span key={value}>{value}</span>)}</div>}{result.generalSolution && <div className="general-solution"><div className="solution-expression"><span>x</span><b>=</b><MatrixView matrix={result.generalSolution.particular.map(value => [value])}/>{result.generalSolution.basis.map((basis, index) => <div className="parameter-term" key={index}><b>+</b><i>t<sub>{index + 1}</sub></i><MatrixView matrix={basis.map(value => [value])}/></div>)}</div><div className="parameter-note">t₁{result.generalSolution.basis.length > 1 ? `, …, t${result.generalSolution.basis.length}` : ''} ∈ ℝ</div></div>}<p>{result.detail}</p></div>
      </section>
    </section>
  </main>
}
