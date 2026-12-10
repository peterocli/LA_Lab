import { useEffect, useState } from 'react'
import { Home } from './pages/Home'
import { Experiments } from './pages/Experiments'
import { MatrixTransform } from './pages/MatrixTransform'
import { VectorCombination } from './pages/VectorCombination'
import { Eigenvectors } from './pages/Eigenvectors'
import { LinearSystemGeometry } from './pages/LinearSystemGeometry'
import { OrthogonalProjection } from './pages/OrthogonalProjection'
import { SvdGeometry } from './pages/SvdGeometry'
import { IsomorphicVectorSpace } from './pages/IsomorphicVectorSpace'
import { Calculator } from './pages/Calculator'
import { ApplicationDetail, Applications } from './pages/Applications'
import type { Page } from './types'

const routeMap: Record<string, Page> = { '/': 'home', '/calculator': 'calculator', '/visualizations': 'experiments', '/experiments': 'experiments', '/experiments/matrix-transform': 'matrix', '/experiments/vector-combination': 'vector-combination', '/experiments/eigenvectors': 'eigenvectors', '/experiments/linear-systems': 'linear-system-geometry', '/experiments/orthogonal-projection': 'orthogonal-projection', '/experiments/svd-geometry': 'svd-geometry', '/experiments/isomorphic-vector-space': 'isomorphic-vector-space', '/applications': 'applications', '/applications/graphics': 'case-graphics', '/applications/pca': 'case-pca', '/applications/search': 'case-search', '/applications/least-squares': 'case-least-squares', '/applications/markov': 'case-markov', '/applications/svd': 'case-svd', '/applications/secret-sharing': 'case-secret-sharing' }
const pathMap: Record<Page, string> = { home: '/', calculator: '/calculator', experiments: '/visualizations', matrix: '/experiments/matrix-transform', 'vector-combination': '/experiments/vector-combination', eigenvectors: '/experiments/eigenvectors', 'linear-system-geometry': '/experiments/linear-systems', 'orthogonal-projection': '/experiments/orthogonal-projection', 'svd-geometry': '/experiments/svd-geometry', 'isomorphic-vector-space': '/experiments/isomorphic-vector-space', applications: '/applications', 'case-graphics': '/applications/graphics', 'case-pca': '/applications/pca', 'case-search': '/applications/search', 'case-least-squares': '/applications/least-squares', 'case-markov': '/applications/markov', 'case-svd': '/applications/svd', 'case-secret-sharing': '/applications/secret-sharing' }
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '')
const currentRoute = () => {
  const pathname = window.location.pathname
  if (!basePath) return pathname
  return pathname.startsWith(basePath) ? pathname.slice(basePath.length) || '/' : pathname
}

export default function App() {
  const [page, setPage] = useState<Page>(() => routeMap[currentRoute()] ?? 'home')
  const navigate = (next: Page) => { window.history.pushState({}, '', `${basePath}${pathMap[next]}` || '/'); setPage(next); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  useEffect(() => { const handler = () => setPage(routeMap[currentRoute()] ?? 'home'); window.addEventListener('popstate', handler); return () => window.removeEventListener('popstate', handler) }, [])
  return <div className="app"><nav className="site-nav"><button className="brand" onClick={() => navigate('home')}><span>LA</span> Linear Algebra Lab</button><div className="nav-links"><button onClick={() => navigate('calculator')}>计算</button><button onClick={() => navigate('experiments')}>可视化</button><button onClick={() => navigate('applications')}>项目</button></div></nav>{page === 'home' && <Home navigate={navigate}/>} {page === 'calculator' && <Calculator navigate={navigate}/>} {page === 'experiments' && <Experiments navigate={navigate}/>} {page === 'matrix' && <MatrixTransform navigate={navigate}/>} {page === 'vector-combination' && <VectorCombination navigate={navigate}/>} {page === 'eigenvectors' && <Eigenvectors navigate={navigate}/>} {page === 'linear-system-geometry' && <LinearSystemGeometry navigate={navigate}/>} {page === 'orthogonal-projection' && <OrthogonalProjection navigate={navigate}/>} {page === 'svd-geometry' && <SvdGeometry navigate={navigate}/>} {page === 'isomorphic-vector-space' && <IsomorphicVectorSpace navigate={navigate}/>} {page === 'applications' && <Applications navigate={navigate}/>} {page === 'case-graphics' && <ApplicationDetail id="graphics" navigate={navigate}/>} {page === 'case-pca' && <ApplicationDetail id="pca" navigate={navigate}/>} {page === 'case-search' && <ApplicationDetail id="search" navigate={navigate}/>} {page === 'case-least-squares' && <ApplicationDetail id="least-squares" navigate={navigate}/>} {page === 'case-markov' && <ApplicationDetail id="markov" navigate={navigate}/>} {page === 'case-svd' && <ApplicationDetail id="svd" navigate={navigate}/>} {page === 'case-secret-sharing' && <ApplicationDetail id="secret-sharing" navigate={navigate}/>}</div>
}
