import {Links} from './Context'
import React,{useState,useEffect} from 'react'
import {get,set,del,values,createStore} from 'idb-keyval'
import {PanelLeft,Upload} from 'lucide-react'
import {courses,sampleDoc,types} from './data'
import {indexFile,locate} from './documents'
import {readLink,params,retrieve} from './search'
import Reader from './Reader'
import {Rich} from './Rich'

export function useDocuments(){
 const [docs,D]=useState([sampleDoc]),[status,U]=useState(''),[busy,B]=useState(false)
 const [db]=useState(()=>typeof indexedDB==='undefined'?null:createStore('physics-companion','documents'))
 useEffect(()=>{
  let live=true
  const refresh=event=>{
   if(!db||event&&event.key!=='pc-docs')return
   values(db).then(items=>{
    if(live)D(old=>[sampleDoc,...items.map(item=>old.find(d=>d.id===item.id&&d.revision===item.revision)||item),...old.filter(d=>d.temporary&&!items.some(item=>item.id===d.id))])
   }).catch(()=>U('本地缓存不可用，仅在本次会话保留'))
  }
  refresh()
  window.addEventListener('storage',refresh)

  return ()=>{live=false;window.removeEventListener('storage',refresh)}
 },[db])
 function notify(){try{window.localStorage.setItem('pc-docs',String(Date.now()))}catch{}}
 async function add(file,course,chapter,type,reindex=false){
  B(true);U('正在提取正文…')
  try{
   if(!/\.(pdf|docx|md|markdown|txt)$/i.test(file.name))throw Error('请选择 PDF、DOCX、TXT 或 Markdown')
   const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
   const id=[course,chapter,type,...new Uint8Array(hash)].join('-')
   let doc=docs.find(d=>d.id===id)
   if(!doc&&db)doc=await get(id,db).catch(()=>null)
   if(doc&&!reindex){D(old=>[...old.filter(d=>d.id!==id),doc]);U('已复用本地索引');return doc}
   doc={id,file,course,chapter,type,name:file.name,revision:crypto.randomUUID()}
   doc.pages=await indexFile(doc)
   D(old=>[...old.filter(d=>d.id!==id),doc])
   U('已建立本地索引')
   try{if(!db)throw Error();await set(id,doc,db);notify()}catch{doc.temporary=true;U('本地缓存不可用，仅在本次会话保留')}
   return doc
  }catch(e){U('解析失败 · '+e.message)}
  finally{B(false)}
 }
 async function remove(doc){
  try{if(db)await del(doc.id,db);D(old=>old.filter(d=>d.id!==doc.id));notify();U('已移除材料')}
  catch{U('无法删除本地缓存')}
 }
 return {docs,add,remove,status,busy}
}
export function UploadField({submit,busy}){
 return <label className="upload" title="导入 PDF、DOCX、TXT 或 Markdown"><Upload/>选择文件<input type="file" hidden disabled={busy} accept=".pdf,.docx,.md,.markdown,.txt" onChange={e=>{const f=e.target.files[0];if(f)submit(f);e.target.value=''}}/></label>
}

export function Library({store,course,chapter}){
 const {docs,add,remove,status,busy}=store
 const [query,Q]=useState(''),[filter,F]=useState(''),[type,T]=useState(''),[kind,K]=useState(types[0])
 const [side,L]=useState(innerWidth>760),[target,H]=useState([course,chapter]),[confirm,C]=useState(false)
 const [upload,U]=useState(false),[right,B]=useState(innerWidth>1050)
 const [sel,A]=useState(()=>({id:params().doc||'sample',i:Math.max(0,Number(params().p||2)-1),term:params().term||''}))
 const [page,P]=useState(sel.i)
 const [c,h]=target
 const visible=docs.filter(d=>(!filter||+filter===d.course)&&(!type||d.type===type))
 const results=React.useMemo(()=>retrieve(visible,query),[docs,filter,type,query])
 const doc=docs.find(d=>d.id===sel.id),p=doc?.pages[page]
 useEffect(()=>{document.querySelector('.currentFile')?.scrollIntoView?.({block:'nearest'})},[doc,side])
 function choose(d,i=0){
  P(i);A({id:d.id,i,term:'',serial:Date.now()});C(false)
  H([d.course,d.chapter])
  if(innerWidth<=760)L(false)
 }
 return <section className="library">
 <nav><button title="切换索引" onClick={()=>L(!side)}><PanelLeft/></button>
 <input type="search" placeholder="搜索概念、问题或公式…" value={query} onChange={e=>Q(e.target.value)}/>
 <select aria-label="课程筛选" value={filter} onChange={e=>F(e.target.value)}><option value="">全部课程</option>{courses.map((v,i)=><option key={i} value={i}>{v.name}</option>)}</select>
 <select aria-label="类型筛选" value={type} onChange={e=>T(e.target.value)}><option value="">全部类型</option>{types.map(t=><option key={t}>{t}</option>)}</select>
 <button className="upload" aria-expanded={upload} onClick={()=>U(!upload)}><Upload/>导入资料</button>
 <button onClick={()=>B(!right)}>关联</button></nav>
 {upload&&<div className="row wrap importBar"><select aria-label="导入至章节" value={c+'-'+h} onChange={e=>H(e.target.value.split('-').map(Number))}>{courses.flatMap((v,j)=>v.chapters.map((t,k)=><option key={j+'-'+k} value={j+'-'+k}>{v.name} · {t}</option>))}</select>
 <select aria-label="新材料类型" value={kind} onChange={e=>K(e.target.value)}>{types.map(t=><option key={t}>{t}</option>)}</select>
 <UploadField busy={busy} submit={async file=>{const d=await add(file,c,h,kind);if(d){Q('');T('');F('');L(true);choose(d)}}}/>
 <span className="note">PDF / TXT / DOCX / Markdown · 本地索引</span></div>}
 {status&&<div className="note importBar" role="status">{status}</div>}
 <main>
 {query&&<article className="results"><button onClick={()=>Q('')}>关闭检索 ×</button><h3>检索结果 · {results.length}</h3>
 {results.map(({d,i,term,excerpt})=><a key={d.id+i} href={readLink(d,i,term)} target="_blank" rel="noopener"><b>{d.name} · {locate(d,i)} ↗</b><br/>{courses[d.course].name} / {courses[d.course].chapters[d.chapter]} · {d.type}<p>{excerpt}</p></a>)}</article>}
 {side&&<aside id="materials">
 {courses.map((v,j)=>(!filter||+filter===j)&&<details key={j} open={j===doc?.course||!!filter}><summary>{v.name}</summary>
 {v.chapters.map((title,k)=>{
 const group=visible.filter(d=>d.course===j&&d.chapter===k)
 return !!group.length&&<details key={k} open={doc?.course===j&&doc.chapter===k}><summary>第 {k+1} 章　{title}</summary>
 {group.map(d=><div className="material" key={d.id}><button className={d===doc?'currentFile selected':''} title={d.name} onClick={()=>choose(d)}>{d.name}</button>
 <span>{d.type} · {d.pages.some(a=>a.text.trim())?'已索引':'无文本层'} · {d.pages.length} {d.name.toLowerCase().endsWith('.pdf')?'页':'段'}</span>
 {d===doc&&<><details><summary>文档目录</summary>{d.pages.map((a,i)=><button className={i===page?'selected':''} key={i} onClick={()=>choose(d,i)}>{i+1}　{a.title}</button>)}</details>
 {!d.src&&<div className="row"><button disabled={busy} onClick={()=>add(d.file,d.course,d.chapter,d.type,true)}>重新分析</button>
 <button disabled={busy} onClick={()=>{if(confirm){remove(d);choose(sampleDoc)}else C(true)}}>{confirm?'确认删除':'删除'}</button>{confirm&&<button onClick={()=>C(false)}>取消</button>}</div>}</>}
 </div>)}</details>})}</details>)}
 </aside>}
 {p?<Reader key={sel.id+':'+sel.serial} doc={doc} start={sel.i} term={sel.term} onPage={P}/>:<article>当前资料或页码不可用，请从目录重新选择。</article>}
 {right&&p&&<aside className="related"><h3>{p.title}</h3>
 <div className="note">{courses[doc.course].chapters[doc.chapter]} · {locate(doc,page)}</div>
 {p.formula&&<><Rich>{'$$'+p.formula+'$$'}</Rich><code>{p.formula}</code></>}
 {[p.meaning,p.condition,p.steps,p.exercise].map((v,i)=>v&&<p key={i}>{v}</p>)}
 <Links doc={doc} i={page} docs={docs}/>
 </aside>}
 </main></section>
}
