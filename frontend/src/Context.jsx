import {SourceQuote} from './SourceQuote'
import React,{useEffect,useState} from 'react'
import {courses,question,sampleDoc} from './data'
import {Rich,formulas} from './Rich'
import {url,readLink,concepts,knowledgeLinks,prerequisites,retrieve,documentVersion} from './search'
import {locate} from './documents'

export function saved(key,otherwise){
 try{return JSON.parse(window.localStorage.getItem('pc-'+key))??otherwise}catch{return otherwise}
}
export function save(key,v){
 try{window.localStorage.setItem('pc-'+key,JSON.stringify(v));return true}catch{return false}
}
export function remember(m){
 const list=saved('questions',[])
 const sources=m.references.map(ref=>({docId:ref.docId,i:ref.page-1,revision:ref.revision}))
 save('questions',[{id:m.id,q:m.q,sources},...list].slice(0,60))
}
export function Source({d,i,term}){
 if(!d?.pages[i])return null
 return <a className="source" target="_blank" rel="noopener" href={readLink(d,i,term)}>{d.name} · {locate(d,i)} ↗</a>
}
export function Links({doc,i,docs}){
 const [questions,Q]=useState(()=>saved('questions',[]))
 useEffect(()=>{
  const update=()=>Q(saved('questions',[]))
  window.addEventListener('storage',update)
  return ()=>window.removeEventListener('storage',update)
 },[])
 const p=doc.pages[i],content=[p.text,p.title,...(p.formulas||[p.formula])].join(' ')
 const relation=knowledgeLinks(content)
 const topics=[...new Set([...concepts(content),...relation.names,...(doc.classification?.terms||[]).filter(term=>content.toLowerCase().includes(term.toLowerCase())).slice(0,4)])]
 const others=retrieve(docs.filter(d=>d!==doc),topics.join(' ')||p.title).slice(0,4)
 const tutor=(id='')=>url('',{doc:doc.id,p:i+1,course:doc.course,chapter:doc.chapter,revision:documentVersion(doc),id})
 return <>
 {prerequisites(topics.join(' ')).length>0&&<p>前置知识 · {prerequisites(topics.join(' ')).slice(0,5).join('、')}</p>}
 {relation.next.length>0&&<p>后续知识 · {relation.next.slice(0,5).join('、')}</p>}
 {topics.length>0&&<h3>{topics.join(' · ')}</h3>}
 {others.length>0&&<><h4>其他资料</h4>{others.map(a=><Source key={a.d.id+a.i} {...a}/>)}</>}
 <h4>AI Tutor</h4>
 <a className="source" href={tutor()} target="_blank" rel="noopener">围绕本页提问 ↗</a>
 {[...questions,{docId:'sample',i:1,q:question,id:'sample'}].filter(m=>(m.sources||[m]).some(ref=>ref.docId===doc.id&&ref.i===i&&(!ref.revision||ref.revision===documentVersion(doc)))).slice(0,6).map(m=><a className="source" key={m.id} href={tutor(m.id)} target="_blank" rel="noopener">{m.q} ↗</a>)}
 </>
}
export function Context({chat,docs,open,close,ask}){
 const answer=chat.messages.at(-1)
 const topics=knowledgeLinks([answer.q,answer.content].join(' '))
 const refs=answer.references.flatMap(ref=>{
  const doc=docs.find(d=>d.id===ref.docId&&documentVersion(d)===ref.revision)
  if(!doc?.pages[ref.page-1]||!ref.quote)return []
  return [{doc,ref,page:doc.pages[ref.page-1]}]
 })
 const matched=retrieve(docs,topics.parents.slice(0,3).join(' ')).filter(h=>h.score>1&&!refs.some(r=>r.doc===h.d&&r.ref.page===h.i+1)).slice(0,3)
 const math=formulas(answer.content).slice(0,3)
 return <aside className="rail reveal" aria-label="学习辅助">
  <div className="row"><strong>学习辅助</strong><span className="grow"/><button onClick={close}>关闭</button></div>
  {!!math.length&&<><h4>回答中的公式</h4>{math.map((formula,i)=>{
   const note=answer.formulaNotes?.find(n=>n.formula===formula)
   const origins=refs.filter(({page,ref})=>[...(page.formulas||[]),page.formula].includes(formula)&&ref.excerpt.includes(formula))
   return <details key={i}>
   <summary><Rich>{'$$'+formula+'$$'}</Rich></summary>
   {note?.symbols&&<p>{note.symbols}</p>}
   {note?.conditions&&<p>{note.conditions}</p>}
   {origins.map(({doc,ref},n)=><button key={n} onClick={()=>open(doc,ref.page-1,formula)}>{doc.name} · {locate(doc,ref.page-1)}</button>)}
   {ask&&<button onClick={()=>ask(formula)}>追问公式</button>}
   <button onClick={()=>document.getElementById('reply-'+(chat.messages.length-1))?.scrollIntoView()}>查看本次推导</button>
  </details>})}</>}
  {!!refs.length&&<><h4>讲义引文</h4>{refs.slice(0,5).map(({doc,ref,page},i)=><details key={i}>
   <summary>{doc.name} · {locate(doc,ref.page-1)}</summary>
   <p>{ref.chapter||page.title}</p>
   <SourceQuote doc={doc} index={ref.page-1} quote={ref.quote} open={open}/>
   {page.condition&&<p>{page.condition}</p>}
   <button onClick={()=>open(doc,ref.page-1,ref.quote)}>打开原页</button>
  </details>)}</>}
  {!!topics.parents.length&&<><h4>前置知识</h4><p>{topics.parents.slice(0,5).join('、')}</p></>}
  {matched.map(hit=><Source key={hit.d.id+':'+hit.i} {...hit}/>)}
  {!math.length&&!refs.length&&!topics.parents.length&&<p>当前回答暂无可展开的公式或资料。</p>}
 </aside>
}
