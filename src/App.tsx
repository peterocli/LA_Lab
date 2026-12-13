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

import { pathMap } from './routes'

const routeMap: Record<string, Page> = {
  ...Object.fromEntries(Object.entries(pathMap).map(([page, path]) => [path, page])),
  '/experiments': 'experiments',
}
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '')
const currentRoute = () => {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
  if (!basePath) return pathname
  return pathname.startsWith(basePath) ? pathname.slice(basePath.length) || '/' : pathname
}

export default function App() {
  const [page, setPage] = useState<Page>(() => routeMap[currentRoute()] ?? 'home')
  const navigate = (next: Page) => {
    if (next !== page) window.history.pushState({}, '', basePath + pathMap[next])
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  useEffect(() => {
    const title = document.querySelector('main h1')?.textContent
    document.title = page === 'home' || !title ? 'Linear Algebra Lab' : title + ' · Linear Algebra Lab'
  }, [page])
  const module = page.startsWith('case-') ? 'applications'
    : ['calculator', 'home', 'applications'].includes(page) ? page : 'experiments'
  useEffect(() => { const handler = () => setPage(routeMap[currentRoute()] ?? 'home'); window.addEventListener('popstate', handler); return () => window.removeEventListener('popstate', handler) }, [])
  return <div className="app"><nav className="site-nav"><button className="brand" aria-label="Linear Algebra Lab 首页" onClick={() => navigate('home')}><span>LA</span> Linear Algebra Lab</button><div className="nav-links"><button aria-current={module === 'calculator' ? 'page' : undefined} onClick={() => navigate('calculator')}>计算</button><button aria-current={module === 'experiments' ? 'page' : undefined} onClick={() => navigate('experiments')}>可视化</button><button aria-current={module === 'applications' ? 'page' : undefined} onClick={() => navigate('applications')}>项目</button></div></nav>{page === 'home' && <Home navigate={navigate}/>} {page === 'calculator' && <Calculator navigate={navigate}/>} {page === 'experiments' && <Experiments navigate={navigate}/>} {page === 'matrix' && <MatrixTransform navigate={navigate}/>} {page === 'vector-combination' && <VectorCombination navigate={navigate}/>} {page === 'eigenvectors' && <Eigenvectors navigate={navigate}/>} {page === 'linear-system-geometry' && <LinearSystemGeometry navigate={navigate}/>} {page === 'orthogonal-projection' && <OrthogonalProjection navigate={navigate}/>} {page === 'svd-geometry' && <SvdGeometry navigate={navigate}/>} {page === 'isomorphic-vector-space' && <IsomorphicVectorSpace navigate={navigate}/>} {page === 'applications' && <Applications navigate={navigate}/>} {page === 'case-graphics' && <ApplicationDetail id="graphics" navigate={navigate}/>} {page === 'case-pca' && <ApplicationDetail id="pca" navigate={navigate}/>} {page === 'case-search' && <ApplicationDetail id="search" navigate={navigate}/>} {page === 'case-least-squares' && <ApplicationDetail id="least-squares" navigate={navigate}/>} {page === 'case-markov' && <ApplicationDetail id="markov" navigate={navigate}/>} {page === 'case-svd' && <ApplicationDetail id="svd" navigate={navigate}/>} {page === 'case-secret-sharing' && <ApplicationDetail id="secret-sharing" navigate={navigate}/>}</div>
}
