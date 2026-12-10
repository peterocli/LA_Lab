import { useState } from 'react'
import { CoordinatePlane } from '../components/CoordinatePlane'
import { MatrixControls } from '../components/MatrixControls'
import { MatrixInfo } from '../components/MatrixInfo'
import type { Matrix2, Page } from '../types'
import { determinant, multiplyVector } from '../utils/matrix'

const identity: Matrix2 = [[1, 0], [0, 1]]

export function MatrixTransform({ navigate }: { navigate: (page: Page) => void }) {
  const [matrix, setMatrix] = useState<Matrix2>(identity)
  const det = determinant(matrix)
  return <main className="lab-page page-shell">
    <button className="back-link" onClick={() => navigate('experiments')}>← 所有实验</button>
    <header className="lab-header transform-lab-header"><div><span className="eyebrow">实验 01</span><h1>二维空间上的矩阵变换</h1></div><p>先选择一种典型变换，再修改矩阵元素，观察第一象限中的字母 F 如何改变位置、方向和形状。</p></header>
    <MatrixControls matrix={matrix} onChange={setMatrix} onReset={() => setMatrix(identity)} />
    <section className="shape-comparison"><CoordinatePlane title="变换前" subtitle="第一象限中的字母 F"/><div className="transform-arrow"><b>A</b><span>→</span><small>应用变换</small></div><CoordinatePlane title="变换后" subtitle="矩阵 A 作用后的图形" matrix={matrix}/></section>
    <MatrixInfo e1={multiplyVector(matrix, [1, 0])} e2={multiplyVector(matrix, [0, 1])} determinant={det}/>
  </main>
}
