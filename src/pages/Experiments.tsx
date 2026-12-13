import type { Page } from '../types'

const cards = [
  { number: '01', title: '二维空间上的矩阵变换', text: '编辑 2 × 2 矩阵，直观看见平面图形的旋转、缩放、剪切与翻转。', page: 'matrix' as Page, symbol: 'matrix' },
  { number: '02', title: '向量线性组合', text: '调节组合系数，探索向量在二维与三维空间中的合成关系。', page: 'vector-combination' as Page, symbol: 'vectors' },
  { number: '03', title: '特征值与特征子空间', text: '编辑方阵，观察特征值、特征子空间及其基向量。', page: 'eigenvectors' as Page, symbol: 'eigen' },
  { number: '04', title: '线性方程组的几何意义', text: '编辑二维或三维方程系数，观察直线、平面与解集的关系。', page: 'linear-system-geometry' as Page, symbol: 'system' },
  { number: '05', title: '正交投影与施密特正交化', text: '编辑二阶或三阶矩阵，通过连续投影分解得到相互正交的列向量组。', page: 'orthogonal-projection' as Page, symbol: 'projection' },
  { number: '06', title: '奇异值分解的几何意义', text: '比较直接计算 Av 与依次经过 Vᵀ、Σ、U 的变换路径。', page: 'svd-geometry' as Page, symbol: 'svd' },
  { number: '07', title: '同构向量空间', text: '沿圆、三角形或字母 A 拖动向量，观察图形在 R³ 像空间中的变化。', page: 'isomorphic-vector-space' as Page, symbol: 'isomorphism' },
]

function CardSymbol({ type }: { type: string }) {
  if (type === 'matrix') return <div className="card-icon symbol-matrix" aria-hidden="true"><span><i/><i/><i/><i/></span></div>
  if (type === 'vectors') return <div className="card-icon symbol-vectors" aria-hidden="true"><span><i/><i/><i/></span></div>
  if (type === 'eigen') return <div className="card-icon symbol-eigen" aria-hidden="true"><span><i/><b>λ</b><em/></span></div>
  if (type === 'system') return <div className="card-icon symbol-system" aria-hidden="true"><span><i/><i/><b/></span></div>
  if (type === 'projection') return <div className="card-icon symbol-projection" aria-hidden="true"><span><i/><i/><b/></span></div>
  if (type === 'isomorphism') return <div className="card-icon symbol-isomorphism" aria-hidden="true"><span><i/><i/><b/></span></div>
  return <div className="card-icon symbol-svd" aria-hidden="true"><span><i/><b>σ</b></span></div>
}

export function Experiments({ navigate }: { navigate: (page: Page) => void }) {
  return <main className="page-shell experiments-page">
    <button className="back-link" onClick={() => navigate('home')}>← 返回首页</button>
    <header className="page-title"><span className="eyebrow">选择一个实验</span><h1>从直觉开始理解</h1><p>每个实验都可以动手调整。试一试，再观察发生了什么。</p></header>
    <section className="cards">
      {cards.map(card => <article className="experiment-card active" key={card.number}>
        <div className="card-top"><span>{card.number}</span><b className="available-badge">可交互</b></div>
        <CardSymbol type={card.symbol}/><h2>{card.title}</h2><p>{card.text}</p>
        <button aria-label={`进入实验：${card.title}`} onClick={() => navigate(card.page)}>进入实验 <span>→</span></button>
      </article>)}
    </section>
  </main>
}
