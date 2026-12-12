import React,{useEffect,useState} from 'react'
import {courses,question,sampleDoc} from './data'
import {Rich} from './Rich'
import {url,readLink,concepts,prerequisites,retrieve,documentVersion} from './search'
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
 const p=doc.pages[i],topics=concepts(p.text+' '+p.title+' '+(p.formula||''))
 const others=retrieve(docs.filter(d=>d!==doc),topics.join(' ')||p.title).slice(0,4)
 const tutor=(id='')=>url('',{doc:doc.id,p:i+1,course:doc.course,chapter:doc.chapter,revision:documentVersion(doc),id})
 return <>
 {prerequisites(topics.join(' ')).length>0&&<p>前置知识 · {prerequisites(topics.join(' ')).slice(0,5).join('、')}</p>}
 {topics.length>0&&<h3>{topics.join(' · ')}</h3>}
 {others.length>0&&<><h4>其他资料</h4>{others.map(a=><Source key={a.d.id+a.i} {...a}/>)}</>}
 <h4>AI Tutor</h4>
 <a className="source" href={tutor()} target="_blank" rel="noopener">围绕本页提问 ↗</a>
 {[...questions,{docId:'sample',i:1,q:question,id:'sample'}].filter(m=>(m.sources||[m]).some(ref=>ref.docId===doc.id&&ref.i===i&&(!ref.revision||ref.revision===documentVersion(doc)))).slice(0,6).map(m=><a className="source" key={m.id} href={tutor(m.id)} target="_blank" rel="noopener">{m.q} ↗</a>)}
 </>
}
export function Outline({course,chapter,select,history,chat,docs,format}){
 const current=courses[course]
 return <aside className="rail leftRail">
 <details open={format!==2}><summary>{current.name}</summary>
 {current.chapters.map((name,j)=><button key={j} className={j===chapter?'selected':''} onClick={()=>select(course,j)}>{j+1}　{name}</button>)}</details>
 <div className="note">本章已提问 {chat.messages.filter(m=>!m.repeat).length} 次</div>
 <h4>{format===3?'本章原件':'相关讲义'}</h4>
 {docs.filter(d=>d.course===course&&d.chapter===chapter).map(d=><Source d={d} i={0} key={d.id}/>)}
 <h4>{format===2?'习题记录':'历史问题'}</h4>
 {chat.lesson&&<button onClick={()=>document.querySelector('.workspace article').scrollTop=0}>{question}</button>}
 {chat.messages.map((m,j)=><button key={j} onClick={()=>document.getElementById('reply-'+j)?.scrollIntoView({block:'start'})}>{m.q}</button>)}
 </aside>
}
export function Context({chat,docs,format,course}){
 const m=chat.messages.at(-1)
 const q=m?.q||(chat.lesson?question:'')
 const d=docs.find(d=>(!m?.revision||m.revision===documentVersion(d))&&d.id===(m?m.docId:chat.lesson?'sample':chat.attachment))
 const i=m?m.i:chat.lesson?1:chat.page||0
 const p=d?.pages[i]
 const topics=concepts([q,m?.content,p?.text].join(' '))
 const math=m?.content.match(/\$\$([^$]+)\$\$/)?.[1]||p?.formula
 const related=React.useMemo(()=>retrieve(docs.filter(a=>a.course===course),topics.join(' ')).filter(a=>a.d!==d||a.i!==i).slice(0,3),[docs,course,q,m,i])
 return <aside className="rail">
 <h3>{['知识关联','原理与条件','解题依据','讲义定位'][format]}</h3>
 {topics.length?topics.join(' · '):<p className="note">根据当前问题匹配知识点</p>}
 {math&&<Rich>{'$$'+math+'$$'}</Rich>}
 {d===sampleDoc&&<p>m　物块质量<br/>k　劲度系数<br/>x　相对平衡位置的位移<br/>a　加速度</p>}
 {topics.includes('电磁波')&&<><h4>补充知识 · 真空平面波</h4><Rich>{'$$c=1/\\sqrt{\\mu_0\\varepsilon_0}$$'}</Rich><p>c　真空光速<br/>μ₀　真空磁导率<br/>ε₀　真空介电常数</p></>}
 {format===1&&<p>{p?.condition}</p>}
 {format===2&&<p>{p?.steps||'先列已知量、目标和单位，再选择物理定律。'}</p>}
 {p&&<><h4>{d.type} · {courses[d.course].chapters[d.chapter]}</h4><Source d={d} i={i}/></>}
 {related.map(a=><Source key={a.d.id+a.i} {...a}/>)}
 </aside>
}
