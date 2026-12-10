import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Page, Vector2 } from '../types'
import { formatNumber } from '../utils/matrix'

type Dimension='2d'|'3d'
type EquationSystem={matrix:number[][];constants:number[]}
const SIZE=520,CENTER=260,SCALE=40
const ticks=Array.from({length:13},(_,index)=>index-6)
const colors=['#1684ef','#ef7866','#25a47a']

export function LinearSystemGeometry({navigate}:{navigate:(page:Page)=>void}){
  const [dimension,setDimension]=useState<Dimension>('2d')
  const [system2,setSystem2]=useState<EquationSystem>({matrix:[[1,1],[1,-1]],constants:[3,1]})
  const [system3,setSystem3]=useState<EquationSystem>({matrix:[[1,1,1],[1,-1,1],[1,1,-1]],constants:[3,1,1]})
  const system=dimension==='2d'?system2:system3,setSystem=dimension==='2d'?setSystem2:setSystem3
  const analysis=analyzeSystem(system.matrix,system.constants)
  const update=(row:number,column:number,value:number)=>setSystem({matrix:system.matrix.map((items,rowIndex)=>items.map((item,columnIndex)=>rowIndex===row&&columnIndex===column?value:item)),constants:system.constants.map((item,rowIndex)=>rowIndex===row&&column===system.matrix[0].length?value:item)})
  const variableCount=system.matrix[0].length
  const status=analysis.kind==='unique'?'唯一解':analysis.kind==='none'?'无解':'无穷多解'
  const detail=analysis.kind==='unique'?`公共交点为 (${analysis.solution!.map(formatNumber).join(', ')})。`:analysis.kind==='none'?`系数矩阵秩为 ${analysis.rankA}，增广矩阵秩为 ${analysis.rankAug}，方程互相矛盾。`:`系数矩阵与增广矩阵的秩同为 ${analysis.rankA}，小于未知数个数 ${variableCount}。`
  return <main className="interactive-page page-shell"><button className="back-link" onClick={()=>navigate('experiments')}>← 所有实验</button><header className="interactive-header"><div><span className="eyebrow">实验 04</span><h1>线性方程组的几何意义</h1></div><p>二维方程表示直线，三维方程表示平面；它们的公共部分就是方程组的解集。</p></header><div className="dimension-switch" aria-label="选择方程组维度"><button className={dimension==='2d'?'active':''} onClick={()=>setDimension('2d')}>二维方程组</button><button className={dimension==='3d'?'active':''} onClick={()=>setDimension('3d')}>三维方程组</button></div><section className="interactive-layout"><aside className="interactive-controls concept-controls system-controls"><span className="eyebrow">手动编辑系数</span><h2>{dimension==='2d'?'ax + by = d':'ax + by + cz = d'}</h2><div className={`equation-editor equation-editor-${dimension}`}>{system.matrix.map((row,rowIndex)=><div className="equation-row" key={rowIndex}><b style={{color:colors[rowIndex]}}>E{rowIndex+1}</b>{row.map((value,columnIndex)=><label key={columnIndex}><input aria-label={`第${rowIndex+1}个方程${['x','y','z'][columnIndex]}的系数`} type="number" step=".1" value={value} onChange={event=>update(rowIndex,columnIndex,Number(event.target.value))}/><span>{['x','y','z'][columnIndex]}{columnIndex<row.length-1?' + ':''}</span></label>)}<i>=</i><label><input aria-label={`第${rowIndex+1}个方程右端常数`} type="number" step=".1" value={system.constants[rowIndex]} onChange={event=>update(rowIndex,row.length,Number(event.target.value))}/><span>d</span></label></div>)}</div><div className={`concept-result ${analysis.kind==='none'?'warning':''}`}><span>解的情况</span><strong>{status}</strong><p>{detail}</p></div></aside>{dimension==='2d'?<SystemCanvas2D system={system2} analysis={analyzeSystem(system2.matrix,system2.constants)}/>:<SystemCanvas3D system={system3} analysis={analyzeSystem(system3.matrix,system3.constants)}/>}</section></main>
}

function SystemCanvas2D({system,analysis}:{system:EquationSystem;analysis:ReturnType<typeof analyzeSystem>}){
  const screen=([x,y]:number[]):Vector2=>[CENTER+x*SCALE,CENTER-y*SCALE]
  return <article className="interactive-canvas-card"><header><h2>二维：直线的公共部分</h2><p>两条直线相交、平行或重合，分别对应唯一解、无解或无穷多解。</p></header><svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="interactive-canvas" role="img" aria-label={`二维方程组当前为${analysis.kind==='unique'?'唯一解':analysis.kind==='none'?'无解':'无穷多解'}`}><defs><clipPath id="system-2d-clip"><rect width={SIZE} height={SIZE} rx="18"/></clipPath></defs><rect width={SIZE} height={SIZE} fill="#fbfdff"/>{ticks.map(n=><line key={`x${n}`} x1={CENTER+n*SCALE} y1="0" x2={CENTER+n*SCALE} y2={SIZE} className="grid-line"/>)}{ticks.map(n=><line key={`y${n}`} x1="0" y1={CENTER-n*SCALE} x2={SIZE} y2={CENTER-n*SCALE} className="grid-line"/>)}<line x1="0" y1={CENTER} x2={SIZE} y2={CENTER} className="axis"/><line x1={CENTER} y1="0" x2={CENTER} y2={SIZE} className="axis"/><g clipPath="url(#system-2d-clip)">{system.matrix.map((row,index)=><EquationLine key={index} coefficients={row} constant={system.constants[index]} color={colors[index]} label={`L${index+1}`} screen={screen}/>)}</g>{analysis.solution&&Math.abs(analysis.solution[0])<=6.3&&Math.abs(analysis.solution[1])<=6.3&&<g><circle cx={screen(analysis.solution)[0]} cy={screen(analysis.solution)[1]} r="8" fill="#755be2" stroke="#fff" strokeWidth="3"/><text x={screen(analysis.solution)[0]+12} y={screen(analysis.solution)[1]-12} fill="#755be2">解</text></g>}</svg></article>
}

function EquationLine({coefficients:[a,b],constant,color,label,screen}:{coefficients:number[];constant:number;color:string;label:string;screen:(point:number[])=>Vector2}){
  const candidates:number[][]=[]
  if(Math.abs(b)>1e-8){candidates.push([-7,(constant+7*a)/b],[7,(constant-7*a)/b])}
  if(Math.abs(a)>1e-8){candidates.push([(constant+7*b)/a,-7],[(constant-7*b)/a,7])}
  const points=candidates.filter(([x,y])=>Math.abs(x)<=7.01&&Math.abs(y)<=7.01)
  if(points.length<2)return null
  const start=screen(points[0]),end=screen(points[1])
  return <g><line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={color} strokeWidth="3"/><text x={(start[0]+end[0])/2+8} y={(start[1]+end[1])/2-8} fill={color}>{label}</text></g>
}

function SystemCanvas3D({system,analysis}:{system:EquationSystem;analysis:ReturnType<typeof analyzeSystem>}){
  const [rotation,setRotation]=useState({yaw:-.65,pitch:.48})
  const drag=useRef<{x:number;y:number;yaw:number;pitch:number}|null>(null)
  const project=([x,y,z]:number[]):Vector2=>{const cy=Math.cos(rotation.yaw),sy=Math.sin(rotation.yaw),cp=Math.cos(rotation.pitch),sp=Math.sin(rotation.pitch),x1=cy*x+sy*z,z1=-sy*x+cy*z,y1=cp*y-sp*z1;return [CENTER+x1*46,CENTER-y1*46]}
  const gridLines:ReactNode[]=[];for(let n=-5;n<=5;n++){const a=project([n,-5,0]),b=project([n,5,0]),c=project([-5,n,0]),d=project([5,n,0]);gridLines.push(<line key={`gx${n}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="grid-line"/>,<line key={`gy${n}`} x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} className="grid-line"/>)}
  const axis=(end:number[],label:string)=>{const point=project(end);return <g><line x1={CENTER} y1={CENTER} x2={point[0]} y2={point[1]} className="axis"/><text x={point[0]+7} y={point[1]-7} fill="#657386">{label}</text></g>}
  const pairs:[[number,number],string][]=[[[0,1],'#8a69d4'],[[0,2],'#168b91'],[[1,2],'#d1843e']]
  return <article className="interactive-canvas-card canvas-3d"><header><h2>三维：平面的公共部分</h2><p>彩色平面表示方程；虚线表示任意两个非平行平面的交线。</p></header><svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="interactive-canvas draggable-canvas" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);drag.current={x:event.clientX,y:event.clientY,...rotation}}} onPointerMove={event=>{if(!drag.current)return;setRotation({yaw:drag.current.yaw+(event.clientX-drag.current.x)*.012,pitch:Math.max(-1.3,Math.min(1.3,drag.current.pitch+(event.clientY-drag.current.y)*.01))})}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} role="img" aria-label="可拖动旋转并显示两两平面交线的三元线性方程组视图"><rect width={SIZE} height={SIZE} fill="#fbfdff"/>{gridLines}{axis([5.5,0,0],'x')}{axis([0,5.5,0],'y')}{axis([0,0,5.5],'z')}{system.matrix.map((normal,index)=><PlanePolygon key={index} normal={normal} constant={system.constants[index]} color={colors[index]} project={project} label={`P${index+1}`}/>)}{pairs.map(([[first,second],color])=><PlaneIntersection key={`${first}-${second}`} firstNormal={system.matrix[first]} firstConstant={system.constants[first]} secondNormal={system.matrix[second]} secondConstant={system.constants[second]} color={color} project={project}/>) }{analysis.solution&&Math.max(...analysis.solution.map(Math.abs))<=5.5&&<g><circle cx={project(analysis.solution)[0]} cy={project(analysis.solution)[1]} r="8" fill="#755be2" stroke="#fff" strokeWidth="3"/><text x={project(analysis.solution)[0]+11} y={project(analysis.solution)[1]-10} fill="#755be2">公共解</text></g>}</svg><div className="drag-hint">拖动旋转 · 虚线为两两交线 · 当前视角 {Math.round(rotation.yaw*180/Math.PI)}° / {Math.round(rotation.pitch*180/Math.PI)}°</div></article>
}

function PlanePolygon({normal,constant,color,project,label}:{normal:number[];constant:number;color:string;project:(point:number[])=>Vector2;label:string}){
  const norm=Math.hypot(...normal);if(norm<1e-8)return null
  const n=normal.map(value=>value/norm),center=n.map(value=>value*constant/norm)
  const helper=Math.abs(n[2])<.85?[0,0,1]:[0,1,0],u=normalize3(cross(n,helper)),v=cross(n,u),extent=3.8
  const corners=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([s,t])=>project(center.map((value,index)=>value+extent*(s*u[index]+t*v[index]))))
  return <g><polygon points={corners.map(point=>point.join(',')).join(' ')} fill={color} fillOpacity=".13" stroke={color} strokeWidth="1.8"/><text x={corners[0][0]+5} y={corners[0][1]-5} fill={color}>{label}</text></g>
}

function PlaneIntersection({firstNormal,firstConstant,secondNormal,secondConstant,color,project}:{firstNormal:number[];firstConstant:number;secondNormal:number[];secondConstant:number;color:string;project:(point:number[])=>Vector2}){
  const direction=cross(firstNormal,secondNormal),denominator=dot3(direction,direction)
  if(denominator<1e-9)return null
  const firstTerm=cross(secondNormal,direction),secondTerm=cross(direction,firstNormal)
  const point=firstTerm.map((value,index)=>(firstConstant*value+secondConstant*secondTerm[index])/denominator)
  const unitDirection=normalize3(direction),start=project(point.map((value,index)=>value-unitDirection[index]*6)),end=project(point.map((value,index)=>value+unitDirection[index]*6))
  return <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={color} strokeWidth="2.4" strokeDasharray="8 6" opacity=".95"/>
}

function analyzeSystem(matrix:number[][],constants:number[]){
  const variableCount=matrix[0].length,augmented=matrix.map((row,index)=>[...row,constants[index]]),reduced=augmented.map(row=>[...row]);let pivotRow=0
  for(let column=0;column<variableCount&&pivotRow<reduced.length;column++){let best=pivotRow;for(let row=pivotRow+1;row<reduced.length;row++)if(Math.abs(reduced[row][column])>Math.abs(reduced[best][column]))best=row;if(Math.abs(reduced[best][column])<1e-8)continue;[reduced[pivotRow],reduced[best]]=[reduced[best],reduced[pivotRow]];const pivot=reduced[pivotRow][column];reduced[pivotRow]=reduced[pivotRow].map(value=>value/pivot);for(let row=0;row<reduced.length;row++){if(row===pivotRow)continue;const factor=reduced[row][column];reduced[row]=reduced[row].map((value,index)=>value-factor*reduced[pivotRow][index])}pivotRow++}
  const rankA=reduced.filter(row=>row.slice(0,variableCount).some(value=>Math.abs(value)>1e-7)).length,rankAug=reduced.filter(row=>row.some(value=>Math.abs(value)>1e-7)).length
  if(rankA<rankAug)return {kind:'none' as const,rankA,rankAug,solution:null}
  if(rankA<variableCount)return {kind:'infinite' as const,rankA,rankAug,solution:null}
  const solution=Array(variableCount).fill(0);for(const row of reduced){const pivot=row.slice(0,variableCount).findIndex(value=>Math.abs(value)>1e-7);if(pivot>=0)solution[pivot]=row[variableCount]}
  return {kind:'unique' as const,rankA,rankAug,solution}
}
function cross([ax,ay,az]:number[],[bx,by,bz]:number[]){return [ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx]}
function dot3(left:number[],right:number[]){return left.reduce((sum,value,index)=>sum+value*right[index],0)}
function normalize3(vector:number[]){const norm=Math.hypot(...vector);return norm<1e-8?[1,0,0]:vector.map(value=>value/norm)}
