import type { Page } from '../types'

const modules: Array<{ title: string; kicker: string; description: string; page: Page; image: string; color: string }> = [
  { title: '计算工具', kicker: 'CALCULATE', description: '快速完成矩阵运算，清晰呈现每一步结果。', page: 'calculator', image: 'module-calculator.jpg', color: 'blue' },
  { title: '可视化展示', kicker: 'VISUALIZE', description: '拖动参数，让向量与空间变化真正看得见。', page: 'experiments', image: 'module-visualize.jpg', color: 'violet' },
  { title: '应用项目', kicker: 'BUILD', description: '领取真实任务，用实验、证据和模型完成一份解决方案。', page: 'applications', image: 'module-applications.jpg', color: 'cyan' },
]

export function Home({ navigate }: { navigate: (page: Page) => void }) {
  return <main className="home-page">
    <section className="home-hero">
      <div className="hero-background" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}linear-algebra-hero.jpg`} alt="" fetchPriority="high" />
      </div>
      <div className="hero-content page-shell">
        <span className="hero-badge"><i /> 交互式线性代数实验系统</span>
        <h1>让抽象的数学，<br/><strong>变得触手可及。</strong></h1>
        <p>计算、观察、探索。在一个清晰直观的空间里，重新理解矩阵、向量与线性变换。</p>
        <button className="hero-action" onClick={() => navigate('experiments')}>开始探索 <span>›</span></button>
      </div>
      <div className="scroll-hint"><span /> 向下探索</div>
    </section>
    <section className="module-section page-shell">
      <header className="module-heading"><div><span>探索实验室</span><h2>从哪里开始？</h2></div><p>选择一种方式，建立属于你的数学直觉。</p></header>
      <div className="module-cards">
        {modules.map(module => <button className={`module-card ${module.color}`} key={module.title} onClick={() => navigate(module.page)} aria-label={`进入${module.title}模块`}>
          <div className="module-image"><img src={`${import.meta.env.BASE_URL}${module.image}`} alt={`${module.title}主题图`} width="1536" height="1024" /></div>
          <span className="module-kicker">{module.kicker}</span>
          <h3>{module.title}</h3><p>{module.description}</p>
          <div className="module-link">进入模块 <span>→</span></div>
        </button>)}
      </div>
    </section>
    <section className="home-statement"><span>Think in vectors.</span><h2>看见结构，理解变化。</h2><p>不是记住公式，而是理解公式正在做什么。</p></section>
    <footer className="home-copyright">© 版权所有：讲线代的李老师（NCEPU）</footer>
  </main>
}
