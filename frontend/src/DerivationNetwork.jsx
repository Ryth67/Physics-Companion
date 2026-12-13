import React from 'react'
import {Rich} from './Rich'

export function relationNetwork(data){
 const nodes=data.paths.flatMap((path,p)=>path.steps.map((step,i)=>({id:p+':'+i,path:p,index:i,step})))
 const indexed=new Map(nodes.map(node=>[node.id,node]))
 const edges=[]
 function add(r,startPath,endPath){
  const from=indexed.get(startPath+':'+(r.start-1))
  const to=indexed.get(endPath+':'+(r.end-1))
  if(from&&to)edges.push({...r,from,to})
 }
 data.paths.forEach((path,i)=>path.relations.forEach(r=>add(r,i,i)))
 for(const r of data.cross_relations||[])add(r,r.start_path-1,r.end_path-1)
 return {nodes,edges}
}

export default function DerivationNetwork({data,path,index,select,evidence}){
 const {nodes,edges}=relationNetwork(data)
 const selected=path+':'+index
 const adjacent=edges.filter(r=>r.from.id===selected||r.to.id===selected)
 const incoming=adjacent.filter(r=>r.to.id===selected)
 return <div className="derivationNetwork">
  <nav aria-label="推导节点">
   {data.paths.map((route,i)=><div key={i} className="networkPath">
    <strong>{route.title}</strong>
    <div className="row wrap">{nodes.filter(node=>node.path===i).map(node=><button type="button" key={node.id}
     aria-pressed={selected===node.id} onClick={()=>select(node.path,node.index)}>
      {node.step.kind} · {node.step.goal}
    </button>)}</div>
   </div>)}
  </nav>
  <h4>{data.paths[path].steps[index].goal} · {incoming.length} 条入边</h4>
  {!adjacent.length&&<p className="note">该步骤暂无有依据的关系。</p>}
  {adjacent.map((edge,i)=>{
   const other=edge.from.id===selected?edge.to:edge.from
   return <details key={i}>
    <summary>{edge.from.step.goal} → {edge.kind} → {edge.to.step.goal}</summary>
    <Rich>{edge.basis}</Rich>
    <p className="note">成立条件 · {edge.conditions}</p>
    <p className="note">AI 自评 · {edge.confidence}</p>
    {evidence(edge.citations)}
    <button onClick={()=>select(other.path,other.index)}>展开{other.step.kind} · {other.step.goal}</button>
   </details>
  })}
 </div>
}

export function PathComparison({data,path,index,select,evidence}){
 const otherInitial=data.paths.findIndex((_,i)=>i!==path)
 const [chosen,Choose]=React.useState(otherInitial)
 const other=chosen===path?otherInitial:chosen
 const [step,Step]=React.useState(0)
 const stepIndex=Math.min(step,data.paths[other].steps.length-1)
 const left=data.paths[path].steps[index],right=data.paths[other].steps[stepIndex]
 const comparison=(i,node)=><div><strong>{data.paths[i].title}</strong><h4>{node.goal}</h4>
  {node.formula&&<Rich>{'$$\n'+node.formula+'\n$$'}</Rich>}
  <h5>数学工具与依据</h5><Rich>{node.basis}</Rich><h5>成立条件</h5><Rich>{node.conditions}</Rich></div>
 const relations=relationNetwork(data).edges.filter(e=>e.from.path!==e.to.path&&
  ((e.from.id===path+':'+index&&e.to.id===other+':'+stepIndex)||(e.to.id===path+':'+index&&e.from.id===other+':'+stepIndex)))
 return <>
  <div className="row wrap"><label>比较路径 <select value={other} onChange={e=>{Choose(+e.target.value);Step(0)}}>
   {data.paths.map((p,i)=>i!==path&&<option value={i} key={i}>{p.title}</option>)}</select></label>
   <label>比较步骤 <select value={stepIndex} onChange={e=>Step(+e.target.value)}>
    {data.paths[other].steps.map((s,i)=><option value={i} key={i}>{s.goal}</option>)}</select></label>
  </div>
  <div className="pathComparison">{comparison(path,left)}{comparison(other,right)}</div>
  {relations.map((r,i)=><div key={i}><strong>{r.kind} · {r.confidence}</strong>
   <p>{r.basis}</p><p>{r.conditions}</p>{evidence(r.citations)}</div>)}
  {!relations.length&&<p className="note">这两个步骤暂无已标注的直接关系。</p>}
  <button onClick={()=>select(other,stepIndex)}>切换到比较步骤</button>
 </>
}
