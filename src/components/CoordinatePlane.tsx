import type { Matrix2, Vector2 } from '../types'
import { multiplyVector } from '../utils/matrix'

interface Props { title: string; subtitle: string; matrix?: Matrix2 }
const SIZE = 440
const CENTER = SIZE / 2
const SCALE = 28
const RANGE = 8
const gridLines = Array.from({ length: RANGE * 2 + 1 }, (_, index) => index - RANGE)
const fPoints: Vector2[] = [[1, .8], [1.8, .8], [1.8, 2.6], [3.25, 2.6], [3.25, 3.4], [1.8, 3.4], [1.8, 4.6], [3.8, 4.6], [3.8, 5.4], [1, 5.4]]

export function CoordinatePlane({ title, subtitle, matrix }: Props) {
  const transform = (point: Vector2): Vector2 => matrix ? multiplyVector(matrix, point) : point
  const screen = ([x, y]: Vector2): Vector2 => [CENTER + x * SCALE, CENTER - y * SCALE]
  const polygon = fPoints.map(point => screen(transform(point)).join(',')).join(' ')
  const e1 = screen(transform([1, 0])); const e2 = screen(transform([0, 1]))
  const id = matrix ? 'after' : 'before'

  return <article className="f-plane-card"><header><div><span>{matrix ? 'A(F)' : 'F'}</span><h3>{title}</h3><p>{subtitle}</p></div></header><svg className="f-plane" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={title}><defs><clipPath id={`f-clip-${id}`}><rect width={SIZE} height={SIZE} rx="18"/></clipPath><linearGradient id={`f-fill-${id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={matrix ? '#7c64ea' : '#1684ef'}/><stop offset="1" stopColor={matrix ? '#3d8cf2' : '#52b8f4'}/></linearGradient><marker id={`axis-arrow-${id}`} markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0,0 L0,7 L7,3.5 z" fill="#738197"/></marker><marker id={`basis-arrow-${id}`} markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="#ef7866"/></marker></defs><g clipPath={`url(#f-clip-${id})`}><rect width={SIZE} height={SIZE} fill="#fbfdff"/>{gridLines.map(n => <line key={`v${n}`} x1={CENTER + n*SCALE} y1="0" x2={CENTER + n*SCALE} y2={SIZE} className="grid-line"/>)}{gridLines.map(n => <line key={`h${n}`} x1="0" y1={CENTER - n*SCALE} x2={SIZE} y2={CENTER - n*SCALE} className="grid-line"/>)}<line x1="0" y1={CENTER} x2={SIZE - 8} y2={CENTER} className="axis" markerEnd={`url(#axis-arrow-${id})`}/><line x1={CENTER} y1={SIZE} x2={CENTER} y2="8" className="axis" markerEnd={`url(#axis-arrow-${id})`}/><text x={SIZE - 24} y={CENTER + 24} className="axis-label">x</text><text x={CENTER + 13} y="24" className="axis-label">y</text>{gridLines.filter(n => n !== 0 && n % 2 === 0).map(n => <text key={`xn${n}`} x={CENTER+n*SCALE} y={CENTER+17} className="tick-label">{n}</text>)}{gridLines.filter(n => n !== 0 && n % 2 === 0).map(n => <text key={`yn${n}`} x={CENTER-18} y={CENTER-n*SCALE+4} className="tick-label">{n}</text>)}<polygon points={polygon} fill={`url(#f-fill-${id})`} stroke={matrix ? '#563ec4' : '#0f68c5'} strokeWidth="2.5" opacity=".88"/><line x1={CENTER} y1={CENTER} x2={e1[0]} y2={e1[1]} className="basis-vector" markerEnd={`url(#basis-arrow-${id})`}/><line x1={CENTER} y1={CENTER} x2={e2[0]} y2={e2[1]} className="basis-vector second" markerEnd={`url(#basis-arrow-${id})`}/><circle cx={CENTER} cy={CENTER} r="4" fill="#172235"/></g></svg></article>
}
