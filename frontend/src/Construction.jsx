import {SourceQuote} from './SourceQuote'
import React,{useState} from 'react'
import {Rich} from './Rich'
import {currentSource,quotePosition} from './tutor'
import {locate} from './documents'
import {saved,save} from './Context'
import Network,{PathComparison} from './DerivationNetwork'
import {url} from './search'
import {ModelPlot} from './ModelPlot'

export function notebooks(){
 try{
  const items=JSON.parse(saved('derivation-notes','{}'))
  return Object.fromEntries(Object.entries(items).filter(([,r])=>r?.data?.paths?.[r.pathIndex]&&Array.isArray(r.refs)))
 }catch{return {}}
}

export function toMarkdown(data,path,refs,notes){
 const parts=['# '+data.topic,'## '+path.title,'AI 推导 · '+path.entry]
 for(const [i,step] of path.steps.entries()){
  parts.push('### '+step.phase+' · '+step.goal,'AI 推导',step.operation,
   ...(step.formula?['$$\n'+step.formula+'\n$$']:[]),
   '依据 · '+step.basis,'物理意义 · '+step.meaning,'条件 · '+step.conditions)
  for(const number of step.citations||[]){
   const ref=refs[number-1]
   if(ref)parts.push((ref.origin||'讲义原文')+' · PDF 第 '+ref.page+' 页 · '+ref.docId+' · 版本 '+ref.revision+'\n\n> '+ref.quote.replace(/\n/g,'\n> '))
  }
  if(notes.steps?.[i])parts.push('我的推导与解释',notes.steps[i])
 }
 if(path.relations.length){
  parts.push('## 路径关系',...path.relations.map(r=>path.steps[r.start-1].goal+' → '+r.kind+' → '+path.steps[r.end-1].goal+
   '\n\n'+r.basis+'\n\n适用条件 · '+r.conditions+'\n\nAI 自评 · '+r.confidence))
 }
 if(notes.own?.length)parts.push('## 我的推导步骤',...notes.own.flatMap(node=>[
  '### '+node.goal,node.operation,...(node.formula?['$$\n'+node.formula+'\n$$']:[]),'依据 · '+node.basis,'条件 · '+node.conditions
 ]))
 const nodes=personalNodes(path,notes)
 if(notes.edges?.length)parts.push('## 我的推导关系',...notes.edges.map(edge=>
  nodeLabel(nodes,edge.start)+' → '+edge.kind+' → '+nodeLabel(nodes,edge.end)+'\n\n依据 · '+edge.basis+'\n\n条件 · '+edge.conditions))
 if(notes.insights)parts.push('## 我的灵感',notes.insights)
 if(notes.links)parts.push('## 我的知识关联',notes.links)
 if(notes.summary)parts.push('## 我的理解',notes.summary)
 if(notes.web)parts.push('## 我补充的网络资料',notes.web)
 if(data.insights?.length){
  parts.push('## AI 灵感关联',...data.insights.map(insight=>
   '### '+insight.title+' · '+insight.rigor+'\n\n'+insight.connection+'\n\n'+insight.value+'\n\n'+insight.understanding+'\n\n'+insight.conditions+'\n\n'+[insight.dimension,insight.basis,insight.confidence,insight.exploration].filter(Boolean).join('\n\n')))
 }
 return parts.join('\n\n')+'\n'
}

const relationKinds=['推导得到','依赖','使用','等价','特殊情形','应用','结构类比']
function personalNodes(path,notes){
 return [
  ...path.steps.map((node,i)=>({id:'ai-'+i,label:'AI · '+node.goal})),
  ...(notes.own||[]).map((node,i)=>({id:node.id??'legacy-'+i,label:'用户 · '+(node.goal||'步骤 '+(i+1))}))
 ]
}
const nodeLabel=(nodes,id)=>nodes.find(n=>n.id===id)?.label??'已移除的步骤'

function PersonalRelations({path,notes,edit}){
 const nodes=personalNodes(path,notes)
 const initial={start:nodes[0].id,end:nodes[1].id,kind:'依赖',basis:'',conditions:''}
 const [draft,Draft]=useState(initial)
 const field=(key,value)=>Draft(old=>({...old,[key]:value}))
 const valid=nodes.some(n=>n.id===draft.start)&&nodes.some(n=>n.id===draft.end)&&
  draft.start!==draft.end&&draft.basis.trim()&&draft.conditions.trim()
 return <details><summary>添加个人推导关系</summary>
  {[['start','起点'],['end','终点']].map(([key,label])=><label key={key}>{label}
   <select value={draft[key]} onChange={e=>field(key,e.target.value)}>{nodes.map(node=>
    <option key={node.id} value={node.id}>{node.label}</option>)}</select></label>)}
  <label>关系<select value={draft.kind} onChange={e=>field('kind',e.target.value)}>
   {relationKinds.map(kind=><option key={kind}>{kind}</option>)}</select></label>
  <label>我的依据<textarea value={draft.basis} onChange={e=>field('basis',e.target.value)} maxLength={5000}/></label>
  <label>成立条件<textarea value={draft.conditions} onChange={e=>field('conditions',e.target.value)} maxLength={5000}/></label>
  <button disabled={!valid} onClick={()=>{
   edit({edges:[...(notes.edges||[]),{...draft,id:crypto.randomUUID(),origin:'user'}]})
   Draft(initial)
  }}>添加关系</button>
  {(notes.edges||[]).map(edge=><div key={edge.id}><h4>{nodeLabel(nodes,edge.start)} → {edge.kind} → {nodeLabel(nodes,edge.end)}</h4>
   <Rich>{edge.basis}</Rich><p className="note">用户关系 · {edge.conditions}</p>
   <button onClick={()=>edit({edges:notes.edges.filter(item=>item.id!==edge.id)})}>移除此关系</button>
  </div>)}
 </details>
}

function download(data,path,refs,notes){
 const url=URL.createObjectURL(new Blob([toMarkdown(data,path,refs,notes)],{type:'text/markdown;charset=utf-8'}))
 const link=document.createElement('a')
 link.href=url
 link.download=data.topic.replace(/[\\/:*?"<>|]/g,'_').slice(0,90)+'.md'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}

function Evidence({numbers,refs,docs,open}){
 if(!numbers.length)return null
 return <ul className="stepEvidence">{numbers.map(n=>{
  const ref=refs[n-1]
  if(!ref?.quote)return null
  const doc=currentSource(docs,ref)
  return <li key={n}>{doc?<button onClick={()=>open(doc,ref.page-1,ref.quote,quotePosition(ref))}>{doc.name} · {locate(doc,ref.page-1)}</button>:<span>讲义版本已更新或资料已移除</span>}
   <SourceQuote doc={doc} index={ref.page-1} quote={ref.quote} open={open} /></li>
 })}</ul>
}

function DerivationStep({step,index,refs,docs,open,ask,note,edit,model,focus}){
 const [expanded,Expand]=useState(false)
 return <div className={step.phase==="C"?"derivationStep conclusion":"derivationStep"} data-step={index} onClick={focus}>
  <h4><small>Step {index+1}</small><Rich compact>{step.goal}</Rich></h4>
  {step.formula&&<Rich>{'$$\n'+step.formula+'\n$$'}</Rich>}
  {step.formula&&step.citations.length>0&&<div className="stepLinks">{step.citations.map(n=>{
   const ref=refs[n-1],doc=ref?.quote&&currentSource(docs,ref)
   return doc&&<button key={n} onClick={()=>open(doc,ref.page-1,ref.quote,quotePosition(ref))}>{doc.name} · {locate(doc,ref.page-1)}</button>
  })}</div>}
  <Rich tutor>{step.operation}</Rich>
  {step.meaning!==step.operation&&<Rich>{step.meaning}</Rich>}
  {step.check?.status==='存在不一致'&&<p role="alert">{step.check.detail}</p>}
  <details className="reasoning">
   <summary>推导依据与条件{step.citations.length?' · 来源':''}{note?' · 已批注':''}</summary>
   <Rich>{step.basis}</Rich><Rich>{step.conditions}</Rich>
   <Evidence {...{refs,docs,open}} numbers={step.citations}/>
   {ask&&<button onClick={()=>ask(step)}>追问这一步</button>}
   <label>我的推导与解释<textarea aria-label={'第 '+(index+1)+' 步的个人解释'} value={note||''} onChange={e=>edit(e.target.value)} maxLength={5000}/></label>
  </details>
  {model&&model!=='none'&&<details onToggle={e=>Expand(e.currentTarget.open)}><summary>探索动态模型</summary>{expanded&&<ModelPlot model={model}/>}</details>}
 </div>
}

export default function Construction({recordId,data,refs,docs,open,ask,onFocus,question,networkPage=false,initialPath,initialStep}){
 const [pathIndex,Path]=useState(initialPath??data.recommended-1)
 function conclusion(p){
  const steps=data.paths[p].steps
  const i=steps.findLastIndex(s=>s.phase==='C'&&s.formula)
  return i<0?steps.length-1:i
 }
 const [stepIndex,Step]=useState(initialStep??conclusion(pathIndex))
 const root=React.useRef(null)
 React.useEffect(()=>{
  if(!window.ResizeObserver)return
  let wide
  const observer=new ResizeObserver(([entry])=>{
   const next=entry.contentRect.width>=960
   if(wide!==undefined&&next!==wide){Ideas(null);MapOpen(null)}
   wide=next
  })
  observer.observe(root.current)
  return ()=>observer.disconnect()
 },[])
 const [ideas,Ideas]=useState(null)
 const [map,MapOpen]=useState(null)
 function jump(p,i){
  select(p,i)
  requestAnimationFrame(()=>{
   const node=root.current?.querySelector('[data-step="'+i+'"]')
   if(node){node.querySelector('.reasoning').open=true;node.scrollIntoView?.({block:'nearest'})}
  })
 }
 React.useEffect(()=>{if(initialStep!=null&&networkPage)jump(pathIndex,initialStep)},[])
 const [draft,Draft]=useState({})

 const [status,Status]=useState('')
 const path=data.paths[pathIndex]
 const id=recordId+':'+pathIndex
 const notes=draft[id]??notebooks()[id]?.notes??{}
 function edit(values){Status('');Draft(old=>({...old,[id]:{...notes,...values}}))}
 function keep(){
  const items=notebooks()
  items[id]={id:recordId,question,data,refs,pathIndex,notes,updated:Date.now()}
  Status(save('derivation-notes',JSON.stringify(items))?'已保存到对话历史中的个人推导':'保存失败，可导出 Markdown 留存')
 }
 const evidence={refs,docs,open}
 const showEvidence=numbers=><Evidence {...evidence} numbers={numbers||[]}/>
 function locationOf(path,index){return {data,path,index,refs,recordId}}
 function select(p,i){Path(p);Step(i);onFocus?.(locationOf(p,i));Status('')}
 function editOwn(i,key,value){
  edit({own:notes.own.map((node,n)=>n===i?{...node,[key]:value}:node)})
 }
 const networkUrl=url('knowledge-network',{id:recordId,path:pathIndex,step:stepIndex})
 const insights=(data.insights||[]).slice(0,4)
 return <section ref={root} className="construction" aria-label="推导工作台">
  <div className="studyGrid" data-left={insights.length?ideas??'auto':false} data-right={map??'auto'}>
   <div className="studyHead">
    <h3>{data.topic}</h3>
    <Rich>{question||path.entry}</Rich>
    <div className="row wrap studyTools">
     {!!insights.length&&<button onClick={()=>Ideas(!root.current.querySelector('.ideas').getClientRects().length)}>灵感</button>}
     <button onClick={()=>MapOpen(!root.current.querySelector('.spectrum').getClientRects().length)}>公式与知识谱</button>
     {data.paths.length>1&&data.paths.map((candidate,i)=><button key={i} aria-pressed={pathIndex===i}
      onClick={()=>select(i,conclusion(i))}>{candidate.title}</button>)}
    </div>
   </div>
   {!!insights.length&&<div className="ideas studySide">
    <strong>可以进一步思考</strong>
    {insights.map((item,i)=><div className="idea" key={i}>
     <details><summary><Rich compact>{item.exploration||item.title}</Rich></summary>
      <Rich>{[item.basis,item.understanding,item.value,item.conditions].filter(Boolean).join('\n\n')}</Rich>
      {showEvidence(item.citations)}
      {ask&&<button onClick={()=>ask({question:item.exploration||item.title})}>问 Tutor</button>}
     </details>
     <small>{item.rigor}</small><Rich>{item.connection}</Rich>
    </div>)}
   </div>}
   <div className="spectrum studySide">
    <strong>公式与知识谱</strong>
    <Network data={data} path={pathIndex} index={stepIndex} select={jump} evidence={showEvidence}/>
    {!networkPage&&<a className="link" href={networkUrl} target="_blank" rel="noopener">单独打开 ↗</a>}
   </div>
   <div className="studyChain">
   {path.steps.map((step,i)=><DerivationStep key={pathIndex+':'+i} {...evidence} step={step} index={i} ask={ask?step=>ask(step,locationOf(pathIndex,i)):null} focus={()=>{Step(i);onFocus?.(locationOf(pathIndex,i))}} model={step.model||(i===path.steps.length-1?data.model:null)}
    note={notes.steps?.[i]} edit={text=>edit({steps:{...notes.steps,[i]:text}})}/>)}
   {data.paths.length>1&&<details><summary>比较推导路径</summary>
    <Rich>{path.entry+' · '+data.recommendation}</Rich>
    <PathComparison data={data} path={pathIndex} index={stepIndex} select={jump} evidence={showEvidence}/>
   </details>}
  <details><summary>整理为我的讲义</summary>
   <button onClick={()=>edit({own:[...(notes.own||[]),{id:crypto.randomUUID(),goal:'',operation:'',formula:'',basis:'',conditions:''}]})}>添加我的步骤</button>
   {(notes.own||[]).map((node,i)=><details key={i} open><summary>用户步骤 {i+1} · {node.goal||'未命名'}</summary>
    {[['goal','目标'],['operation','解释或推导'],['formula','LaTeX 公式'],['basis','依据'],['conditions','成立条件']].map(([key,label])=>
     <label key={key}>{label}<textarea value={node[key]} onChange={e=>editOwn(i,key,e.target.value)} maxLength={5000}/></label>)}
    {node.formula&&<Rich>{'$$\n'+node.formula+'\n$$'}</Rich>}
    <button onClick={()=>edit({own:notes.own.filter((_,n)=>n!==i)})}>移除此用户步骤</button>
   </details>)}
   <PersonalRelations key={id} path={path} notes={notes} edit={edit}/>
   {[['insights','我的灵感'],['links','我的知识关联'],['summary','我的理解'],['web','我补充的网络资料']].map(([key,label])=>
    <label key={key}>{label}<textarea value={notes[key]||''} onChange={e=>edit({[key]:e.target.value})} maxLength={5000}/></label>)}
  </details>
  <div className="row wrap"><button onClick={keep}>保存此路径</button>
   <button onClick={()=>download(data,path,refs,notes)}>导出个人讲义</button><span role="status">{status}</span></div>
   </div>
  </div>
 </section>
}
