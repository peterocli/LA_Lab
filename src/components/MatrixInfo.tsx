import type { Vector2 } from '../types'
import { formatNumber } from '../utils/matrix'

interface Props { e1: Vector2; e2: Vector2; determinant: number }

export function MatrixInfo({ e1, e2, determinant }: Props) {
  const singular = Math.abs(determinant) < 1e-12
  const reversed = determinant < 0
  return (
    <section className="info-panel" aria-label="变换数据">
      <div className="stat"><span>Ae₁</span><strong>({formatNumber(e1[0])}, {formatNumber(e1[1])})</strong></div>
      <div className="stat"><span>Ae₂</span><strong>({formatNumber(e2[0])}, {formatNumber(e2[1])})</strong></div>
      <div className="stat determinant"><span>det(A)</span><strong>{formatNumber(determinant)}</strong></div>
      {(singular || reversed) && (
        <div className={`notice ${singular ? 'danger' : 'warning'}`} role="status">
          <span>{singular ? '!' : '↺'}</span>
          <p><strong>{singular ? '维度坍缩' : '方向反转'}</strong>{singular ? ([...e1, ...e2].every(x => x === 0) ? '零矩阵将整个平面映射到原点。' : '行列式为 0，平面被压缩到一条线。') : '行列式小于 0，变换改变了空间的定向。'}</p>
        </div>
      )}
    </section>
  )
}
