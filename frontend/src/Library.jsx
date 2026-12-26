import Region from './Region'
import {auditText} from './recognition'
import {visionImage} from './PhysicsTools'
import {evidenceIndex} from './evidence'
import {classify,fields,automaticReview,reviewEnabled,chapterAt} from './classification'
import {clearUsage,readUsage,sorted,useEvent,savedSort,saveSort} from './usage'
import {ConfirmRemoval,SortMenu} from './Manage'
import {invalidateTasks,withOcrLock,needsOcr} from './batch.js'
import {documents,protect} from './backup'
import {BatchPanel,useBatch} from './Batch.jsx'
import {Links,saved} from './Context'
import {validReading} from './lecture'
import React,{useState,useEffect} from 'react'
import {get,update,values} from 'idb-keyval'
import {ArrowLeft,Upload,Search,Settings,Info,ChevronDown,X} from 'lucide-react'
import {courses,sampleDoc,types} from './data'
import {correctedPage,recognizePage,indexFile,locate,summary,pageInfo,labels} from './documents'
import {url,readLink,params,retrieve,documentVersion} from './search'
import Reader from './Reader'
import {Rich} from './Rich'

function useEvidence(docs){
 const [checks,Checks]=useState(new Map())
 const {index,expressions}=React.useMemo(()=>evidenceIndex(docs,checks),[docs,checks])
 useEffect(()=>{
  const controller=new AbortController()
  const {signal}=controller
  async function verify(){
   const next=new Map([...checks].filter(([key])=>expressions.has(key)))
   const pending=[...expressions].filter(key=>!next.has(key))
   if(location.protocol!=='file:'){
    while(pending.length){
     const batch=pending.splice(0,5)
     try{
      const response=await fetch('/api/material-check',{method:'POST',headers:{'Content-Type':'application/json','X-Physics-Client':'workspace'},
       body:JSON.stringify({expressions:batch}),signal:AbortSignal.any([signal,AbortSignal.timeout(9000)])})
      if(!response.ok)break
      for(const check of await response.json())if(batch.includes(check.expression))next.set(check.expression,check)
     }catch{break}
    }
   }
   if(!signal.aborted)Checks(next)
  }
  const timer=setTimeout(verify,250)
  return ()=>{clearTimeout(timer);controller.abort()}
 },[docs])
 return index
}

function Evidence({result,docs,choose,page}){
 if(!result)return null
 const {source,claims,status}=result
 return <details><summary>提取内容 · {status}</summary>
  <p>{source.kind} · {source.scope}（资料自述）</p>
  <p>{source.evidence.join(' · ')}</p>
  {page.ocrIssues?.length>0&&<p>{page.ocrIssues.join(' · ')}</p>}
  {Number.isFinite(page.ocrConfidence)&&<p>识别置信度 {Math.round(page.ocrConfidence*100)}%</p>}
  <p>只核对列出的关系。符号验证不证明物理假设或整页内容正确。</p>
  {claims.map(c=><div key={c.offset}>
   <strong>{c.status}</strong> · {c.quote}
   {c.check&&<p>{c.check.detail}</p>}
   {c.links.map(ref=>{
    const other=docs.find(d=>d.id===ref.docId&&documentVersion(d)===ref.revision)
    return other&&<button key={ref.fragmentId+':'+ref.offset} onClick={()=>choose(other,ref.page-1,ref.quote,ref.offset)}>
     {ref.clash?'冲突':ref.independent?'支持':'同文线索'} · {other.name} · {locate(other,ref.page-1)} · {ref.source.kind} · {ref.quote}
    </button>
   })}
  </div>)}
 </details>
}

export function useDocuments(){
 const [ready,Ready]=useState(typeof indexedDB==='undefined')
 const [docs,D]=useState([sampleDoc]),[status,U]=useState(''),[busy,B]=useState(false)
 const [generation,reload]=useState(0)
 const [db]=useState(()=>typeof indexedDB==='undefined'?null:documents)
 useEffect(()=>{
  let live=true
  const refresh=event=>{
   if(!db||event&&event.key!=='pc-docs')return
   values(db).then(items=>{
    if(live)D(old=>[sampleDoc,...items.map(item=>old.find(d=>d.id===item.id&&d.revision===item.revision&&d.classificationUpdated===item.classificationUpdated)||item),...old.filter(d=>d.temporary&&!items.some(item=>item.id===d.id))])
   }).catch(()=>U('本地缓存不可用，仅在本次会话保留')).finally(()=>{if(live)Ready(true)})
  }
  refresh()
  window.addEventListener('storage',refresh)

  return ()=>{live=false;window.removeEventListener('storage',refresh)}
 },[db,generation])
 function notify(){try{window.localStorage.setItem('pc-docs',String(Date.now()))}catch{}}
 async function add(file,course=0,chapter=0,type=types[0],reindex=false,paste=null){
  B(true);U('正在提取正文…')
  try{
   if(!/\.(pdf|docx|md|markdown|txt)$/i.test(file.name))throw Error('请选择 PDF、DOCX、TXT 或 Markdown')
   const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
   const id=[course,chapter,type,...new Uint8Array(hash)].join('-')
   const suffix='-'+[...new Uint8Array(hash)].join('-')
   let doc=docs.find(d=>d.id===id)||(!reindex?docs.find(d=>!d.src&&!!paste===(d.sourceType==="Pasted Text")&&d.id.endsWith(suffix)):null)
   if(!doc&&db)doc=await get(id,db).catch(()=>null)
   if(doc&&!reindex){D(old=>[...old.filter(d=>d.id!==doc.id),doc]);U('已复用本地索引');return doc}
   const existing=doc
   doc={id,file,course,chapter,type,name:file.name,...paste,createdAt:Date.now(),revision:crypto.randomUUID()}
   doc.pages=await indexFile(doc,(n,total)=>U("正在解析 "+n+" / "+total+" 页"),structure=>Object.assign(doc,structure))
   if(existing&&doc.pages.every(p=>p.status==='failed')){
    U('重新分析失败，已保留原有索引。'+summary(doc.pages))
    return
   }
   if(existing){
    const pages=doc.pages.map((page,i)=>existing.pages[i]?.corrected||existing.pages[i]?.ocr?existing.pages[i]:page)
    return await publishPages(existing,pages,'已重新分析')
   }
   doc.classification=classify(doc)
   doc.classificationUpdated=crypto.randomUUID()
   D(old=>[...old.filter(d=>d.id!==id),doc])
   U(doc.name+' · '+doc.classification.primary+' · 已建立索引'+(doc.pages.some(needsOcr)&&/\.pdf$/i.test(doc.name)&&location.protocol==='file:'?' · 扫描页需用本地服务识别':''))
   let duplicateImport=false
   try{
    if(!db)throw Error()
    let duplicate
    await update(id,current=>{
     duplicate=current
     return current??doc
    },db)
    if(duplicate){
     duplicateImport=true
     doc=duplicate
     D(old=>[...old.filter(d=>d.id!==id),duplicate]);U('已复用其他页面保存的版本')
    }else notify()
   }catch{doc.temporary=true;U(message=>message+' · 本地缓存不可用，仅在本次会话保留')}
   if(!duplicateImport&&location.protocol!=='file:'&&reviewEnabled()){
    requests.current.add(doc.id)
    try{sessionStorage.setItem('review:'+doc.id,String(doc.createdAt))}catch{}
   }
   return doc
  }catch(e){U('解析失败 · '+e.message)}
  finally{B(false)}
 }
 async function remove(selection){
  const targets=[...new Map(selection.map(doc=>[doc.id,doc])).values()]
  if(!targets.length||targets.some(doc=>doc.src||!docs.includes(doc)))return false
  const persisted=targets.filter(doc=>db&&!doc.temporary)
  const ids=targets.map(doc=>doc.id)
  B(true)
  let cleanupFailed=false
  try{
   if(persisted.length){
    const locked=persisted.map(doc=>doc.id).sort()
    async function commit(i){
     if(i<locked.length)return withOcrLock(locked[i],()=>commit(i+1))
     await protect('删除讲义前')
     await db('readwrite',store=>new Promise((resolve,reject)=>{
      const tx=store.transaction
      tx.oncomplete=resolve
      tx.onabort=()=>reject(Error('有讲义已变化，删除操作已取消'))
      for(const doc of persisted){
       const request=store.get(doc.id)
       request.onsuccess=()=>{
        if(!request.result||documentVersion(request.result)!==documentVersion(doc)){tx.abort();return}
        store.delete(doc.id)
       }
      }
     }))
     try{await invalidateTasks(locked)}catch{cleanupFailed=true}
    }
    await commit(0)
   }
   D(old=>old.filter(doc=>!ids.includes(doc.id)))
   clearUsage('documents',ids)
   try{if(ids.includes(saved('reading',null)?.attachment))window.localStorage.removeItem('pc-reading')}catch{cleanupFailed=true}
   notify()
   U('已删除 '+ids.length+' 份讲义。历史摘录保留，原文链接已失效。'+(cleanupFailed?' OCR 任务清理失败。':''))
   return true
  }catch(e){U('未删除 · '+e.message);return false}
  finally{B(false)}
 }
 async function correct(doc,index,text,recognized){
  const pages=doc.pages.slice()
  const before=pages[index]
  const log=[...(before.corrections||[])]
  if(before.corrected&&!log.length)log.push({text:before.text,revision:doc.revision})
  log.push({text:text.trim(),at:Date.now(),from:doc.revision,ocr:recognized??(before.ocr?before.text:undefined)})
  pages[index]={...correctedPage(before,text),ocrAttempts:before.ocrAttempts,ocrConfidence:before.ocrConfidence,ocrIssues:before.ocrIssues,corrections:log}
  return publishPages(doc,pages,'校对已应用')
 }
 async function publishPages(doc,pages,message,ocr=false){
  const next={...doc,pages,revision:crypto.randomUUID()}
  if(ocr)next.ocrAncestors=[...(doc.ocrAncestors||[]),documentVersion(doc)]
  else delete next.ocrAncestors
  if(doc.classification?.method==='local'&&['auto','pending'].includes(doc.classification.status)){
   next.classification=classify(next)
   next.classificationUpdated=crypto.randomUUID()
  }
  if(db&&!doc.temporary){
   await protect(message+'前')
   await update(doc.id,current=>{
    if(!current||documentVersion(current)!==documentVersion(doc)||current.classificationUpdated!==doc.classificationUpdated)throw Error('讲义已变更，请重新打开')
    return next
   },db)
   notify()
  }
  D(old=>old.map(d=>d.id===next.id?next:d))
  U(message+' · '+(next.classification?.primary||next.name)+(doc.temporary?' · 仅本次会话':''))
  return next
 }
 async function updateClassification(doc,classification,metadata={}){
  const updated=crypto.randomUUID()
  const next={...doc,...metadata,classification,classificationUpdated:updated}
  if(db&&!doc.temporary){
   await update(doc.id,current=>{
    if(!current||current.revision!==doc.revision||current.classificationUpdated!==doc.classificationUpdated)
     throw Error('讲义已变动，请重新打开后编辑')
    return {...current,...metadata,classification,classificationUpdated:updated}
   },db)
   notify()
  }
  D(old=>old.map(item=>item.id===doc.id?next:item))
  if(classification.method!=='ai')U('已保存讲义分类')
 }
 const requests=React.useRef(new Set())
 const batch=useBatch({docs,ready,busy,publishPages})
 useEffect(()=>{
  if(busy||!ready||location.protocol==='file:')return
  for(const doc of docs){
   if(doc.src||!doc.createdAt)continue
   let queued=requests.current.has(doc.id)
   try{queued||=sessionStorage.getItem('review:'+doc.id)===String(doc.createdAt)}catch{}
   if(!queued)continue
   const last=batch.saved.find(entry=>entry.doc===doc)?.job
   if(reviewEnabled()&&!doc.temporary&&navigator.locks&&/\.pdf$/i.test(doc.name)&&doc.pages.some(needsOcr)&&
      !['Failed','Cancelled'].includes(last?.status))continue
   requests.current.delete(doc.id)
   try{sessionStorage.removeItem('review:'+doc.id)}catch{}
   automaticReview(doc).then(result=>{
    if(result!==doc.classification&&reviewEnabled())return updateClassification(doc,result)
   }).catch(()=>{}) // An edit or removal wins over a late network response.
  }
 },[docs,ready,busy,batch.saved])
 const evidence=useEvidence(docs)
 return {docs,ready,add,remove,evidence,batch,updateClassification,status,busy,correct,publishPages,refresh:()=>reload(n=>n+1)}
}
export function UploadField({submit,busy}){
 return <label className="upload" title="导入 PDF、DOCX、TXT 或 Markdown"><Upload/>选择文件<input type="file" hidden disabled={busy} accept=".pdf,.docx,.md,.markdown,.txt" onChange={e=>{const f=e.target.files[0];if(f)submit(f);e.target.value=''}}/></label>
}

export function pastedMaterial(text,title='',source=''){
 if(!text.trim())throw Error('请输入正文')
 const documentTitle=(title.trim()||text.trim().split(/\r?\n/)[0].replace(/^#+\s*/,'')||'粘贴资料').slice(0,100)
 return {file:new File([text],documentTitle+'.md',{type:'text/markdown'}),metadata:{
  documentTitle,sourceType:'Pasted Text',sourceNote:source.trim().slice(0,240)}}
}
function PasteForm({submit,busy}){
 const [text,Text]=useState(''),[title,Title]=useState(null),[source,Source]=useState('')
 const suggested=text.trim().split(/\r?\n/)[0].replace(/^#+\s*/,'').slice(0,100)
 return <details className="paste"><summary>粘贴文本</summary>
  <textarea aria-label="资料正文" rows={7} placeholder="粘贴正文或 LaTeX" value={text} onChange={e=>Text(e.target.value)}/>
  <input aria-label="资料标题" placeholder="标题" maxLength={100} value={title??suggested} onChange={e=>Title(e.target.value)}/>
  <input aria-label="资料来源" placeholder="来源（可选）" maxLength={240} value={source} onChange={e=>Source(e.target.value)}/>
  <button disabled={busy||!text.trim()} onClick={()=>submit(pastedMaterial(text,title??suggested,source))}>保存资料</button>
 </details>
}
function PastedDetails({doc,save}){
 const [title,Title]=useState(doc.documentTitle)
 const [raw,Raw]=useState('')
 const [error,ErrorText]=useState('')
 return <details className="paste" onToggle={e=>{if(e.currentTarget.open)doc.file.text().then(Raw).catch(()=>ErrorText('原文读取失败'))}}>
  <summary>粘贴原文与标题</summary>
  <p>{doc.sourceNote||'用户粘贴资料'}</p>
  <input aria-label="编辑标题" maxLength={100} value={title} onChange={e=>Title(e.target.value)}/>
  <button disabled={!title.trim()||title.trim()===doc.documentTitle} onClick={()=>save(doc,doc.classification,{name:title.trim()+'.md',documentTitle:title.trim()}).catch(()=>ErrorText('资料已变更，请重新打开'))}>保存标题</button>
  {error}<pre>{raw}</pre>
 </details>
}

function PageEditor({doc,index,save,cancel}){
 const page=doc.pages[index]
 const [text,T]=useState(page.raw??page.text),[busy,B]=useState(false),[error,E]=useState('')
 const [recognized,OCR]=useState(null)
 const [draft,preview]=useState('')
 const [showRegion,toggleRegion]=useState(false)
 const [partial,setPartial]=useState(false)
 const editor=React.useRef(null)
 function stage(value,isPartial=false){
  setPartial(isPartial)
  preview(value)
  E('')
 }
 function applyDraft(){
  const {selectionStart:start,selectionEnd:end}=editor.current
  const updated=partial?text.slice(0,start)+draft+text.slice(end):draft
  if(updated.length>60000){E('校对文本超过 60000 字，请缩小范围');return}
  if(!partial)OCR(draft)
  T(updated)
  preview('')
  if(partial)requestAnimationFrame(()=>{
   editor.current?.focus()
   editor.current?.setSelectionRange(start,start+draft.length)
  })
 }
 const issues=auditText(draft||text,draft&&partial?'':page.raw??page.text)
 async function vision(){
  const result=await visionImage(()=>recognizePage(doc,index,controller.signal,true),controller.signal,'PDF 第 '+(index+1)+' 页')
  if(result)stage(result)
 }
 const [controller]=useState(()=>new AbortController())
 useEffect(()=>()=>controller.abort(),[controller])
 async function run(action){
  B(true);E('')
  try{await action()}catch(err){E(err.message)}finally{B(false)}
 }
 return <div className="pageEditor">
  <strong>校对第 {index+1} 页</strong>
  <p>本机识别只处理当前页。请对照原件核对公式、符号与阅读顺序。</p>
  <button disabled={busy} onClick={()=>run(async()=>{const result=await recognizePage(doc,index,controller.signal);stage(result)})}>本地 OCR 识别</button>
  <button disabled={busy} onClick={()=>run(vision)}>视觉转录本页 · 在线</button>
  <button disabled={busy} aria-expanded={showRegion} onClick={()=>toggleRegion(!showRegion)}>{showRegion?'收起原页':'框选公式与原页对照'}</button>
  {showRegion&&<Region doc={doc} index={index} run={run} busy={busy} onDraft={value=>stage(value,true)}/>}
  {issues.length>0&&<p className="note">建议核对 · {issues.join('，')}</p>}
  {draft&&<div className="visionDraft">
   <strong>识别草稿 · 请核对积分限与上下标</strong>
   <Rich>{draft}</Rich>
   <button disabled={busy} onMouseDown={e=>e.preventDefault()} onClick={applyDraft}>{partial?'替换选中文字或插入光标处':'替换编辑框内容'}</button>
   <button disabled={busy} onClick={()=>preview('')}>放弃草稿</button>
  </div>}
  <textarea ref={editor} aria-label="校对文本" maxLength={60000} disabled={busy} value={text} onChange={e=>T(e.target.value)}/>
  <details><summary>预览校对后的公式</summary><Rich>{text}</Rich></details>
  {(page.corrected||page.ocr)&&<details><summary>首次提取文本</summary><pre>{page.originalRaw||'无文字层'}</pre></details>}
  {!!page.corrections?.length&&<details><summary>校对记录 · {page.corrections.length}</summary>
   {page.corrections.map((r,i)=><details key={i}><summary>{r.at?new Date(r.at).toLocaleString():'旧版本'}</summary>
    {r.ocr&&<pre>OCR · {r.ocr}</pre>}<pre>{r.text}</pre></details>)}</details>}
  <div className="note">保存将更新检索与 Tutor 引用，旧版本引用会失效。原 PDF 保持不变。</div>
  <div role="status">{busy?'正在处理…':error}</div>
  <div className="row"><button className="selected" disabled={busy||!text.trim()||(!page.ocr&&text===page.raw)} onClick={()=>run(()=>save(text,recognized))}>确认更新索引</button>
  <button disabled={busy} onClick={cancel}>取消</button></div>
 </div>
}

function ClassificationCard({doc,save}){
 const info=doc.classification
 const [editing,Edit]=useState(false),[busy,Busy]=useState(false),[error,ErrorText]=useState('')
 const [primary,Primary]=useState(info?.primary??'其他'),[chapter,Chapter]=useState(info?.chapter??'')
 const [related,Related]=useState(info?.fields??[])
 async function apply(value){
  Busy(true);ErrorText('')
  try{await save(doc,value);Edit(false)}catch(error){ErrorText(error.message)}finally{Busy(false)}
 }
 const base=info??classify(doc)
 return <section aria-label="讲义分类">
  <strong>{doc.name}</strong>
  {info?<><p>主要课程 · {info.primary} · {{high:'高',medium:'中',low:'低'}[info.confidence]}置信度{info.status==='pending'?' · 待确认':''}</p>
   <p>相关领域 · {info.fields.filter(f=>f!==info.primary).join('、')||'暂无'}</p>
   <p>识别章节 · {info.chapter||info.headings.map(h=>h.title).slice(0,8).join('、')||'暂无'}</p>
   {!!info.terms.length&&<p>专业术语 · {info.terms.slice(0,10).join('、')}</p>}
   {!!info.ocrRemaining&&<p className="note">部分页面暂未提取到可用文本。</p>}
  </>:<p>已有分类 · {courses[doc.course].name} / {courses[doc.course].chapters[doc.chapter]}</p>}
  {!editing&&<div className="row wrap">
   {info&&info.status!=='confirmed'&&info.status!=='manual'&&<button disabled={busy} onClick={()=>apply({...info,status:'confirmed'})}>确认</button>}
   <button disabled={busy} onClick={()=>Edit(true)}>修改分类</button>
   <button disabled={busy||info?.status==='manual'||info?.status==='confirmed'} onClick={()=>apply(classify(doc))}>重新分类</button>
  </div>}
  {editing&&<div>
   <label>主要课程<select value={primary} onChange={e=>Primary(e.target.value)}>{fields.map(f=><option key={f}>{f}</option>)}</select></label>
   <label>章节<input value={chapter} maxLength={120} onChange={e=>Chapter(e.target.value)}/></label>
   <fieldset><legend>相关领域</legend>{fields.filter(f=>f!==primary&&f!=='其他').map(f=><label key={f}><input type="checkbox"
    checked={related.includes(f)} onChange={e=>Related(old=>e.target.checked?[...old,f]:old.filter(item=>item!==f))}/>{f}</label>)}</fieldset>
   <div className="row"><button disabled={busy} onClick={()=>apply({...base,primary,fields:[...new Set([primary,...related])].filter(f=>f!=='其他'),
    chapter:chapter.trim(),status:'manual',method:'manual'})}>保存分类</button><button onClick={()=>Edit(false)}>取消</button></div>
  </div>}
  {error&&<p role="alert">{error}</p>}
 </section>
}

export function Library({go,store,course,chapter,onReading,children}){
 const {docs,add,remove,status}=store
 const [query,Q]=useState(''),[filter,F]=useState(''),[type,T]=useState('')
 const [confirm,C]=useState(null)
 const [selected,Select]=useState([]),[sort,Sort]=useState(()=>savedSort('documents'))
 const [panel,L]=useState(''),[dismiss,D]=useState('')
 const [sel,A]=useState(()=>{
  const link=params(),last=saved('reading',null)
  const resume=validReading(docs,last)
  if(resume&&!link.doc)return {id:resume.id,i:last.page,fraction:last.fraction}
  return {id:link.doc||'sample',i:Math.max(0,Number(link.p||2)-1),term:link.term||'',pos:Number(link.at)||0,len:Number(link.len)||0,revision:link.revision,
   fraction:resume&&link.doc===resume.id&&Number(link.p)===last.page+1&&!link.term&&!link.len?last.fraction:0}
 })
 const [editing,Edit]=useState(null)
 const [page,P]=useState(sel.i)
 const visible=docs.filter(d=>(!filter||(filter.startsWith('domain:')?(d.classification?.primary===filter.slice(7)||d.classification?.fields.includes(filter.slice(7))):+filter===d.course))&&(!type||d.type===type))
 const results=React.useMemo(()=>retrieve(visible,query,{allChunks:true}),[docs,filter,type,query])
 const doc=docs.find(d=>d.id===sel.id)
 const stale=sel.revision&&doc&&sel.revision!==documentVersion(doc)&&!doc.ocrAncestors?.includes(sel.revision)
 const [shown,show]=useState(60)
 useEffect(()=>show(60),[query,filter,type])
 const startPage=doc?.pages[sel.i]
 const startRaw=startPage?.raw??startPage?.text??''
 const term=sel.term||(sel.len?startRaw.slice(sel.pos,sel.pos+sel.len):'')
 const p=stale?null:doc?.pages[page]
 const batch=store.batch
 const busy=store.busy||batch.job?.running&&batch.job.id===doc?.id

 useEffect(()=>{
  if(panel==='edit')return
  const close=e=>{if(e.key==='Escape'||e.type==='pointerdown'&&!e.target.closest('.deskBar'))L('')}
  window.addEventListener('keydown',close)
  window.addEventListener('pointerdown',close)
  return ()=>{window.removeEventListener('keydown',close);window.removeEventListener('pointerdown',close)}
 },[panel])
 function toggle(name){L(panel===name?'':name);Select([])}
 useEffect(()=>{
  if(doc&&!stale)useEvent('documents',doc.id,'open',doc.createdAt||doc.file?.lastModified)
 },[doc?.id,sel.serial,stale])
 function choose(d,i=0,term='',pos=0){
  if(term)useEvent('documents',d.id,'search',d.createdAt||d.file?.lastModified)
  P(i);A({id:d.id,i,term,pos,serial:Date.now()});C(null);L('')
  window.history.replaceState(window.history.state,'',readLink(d,i,term,pos))
 }
 function toolbar(controls){
  return <div className="deskBar">
   <nav>
   <button title="返回学习" onClick={()=>go('')}><ArrowLeft/></button>
   <button className="filename" title="切换或管理讲义" onClick={()=>toggle('files')}><b>{doc?.name||'选择讲义'}</b><ChevronDown/></button>
   {controls}
   <span className="grow"/>
   <button title="检索讲义" onClick={()=>toggle('search')}><Search/></button>
   {(batch.recoverable||batch.job?.running||p&&!doc.src&&/\.pdf$/i.test(doc.name))&&<button title="批量识别" onClick={()=>toggle('batch')}>OCR {batch.job?.running?batch.job.completed+'/'+batch.job.count:batch.recoverable?'· 可恢复':''}</button>}
   {p&&<button title="页面关联"  onClick={()=>toggle('info')}><Info/></button>}
   <button title="用户设置" onClick={()=>go('settings')}><Settings/></button>
   <button className="upload" aria-expanded={panel==='upload'} onClick={()=>toggle('upload')}><Upload/>导入讲义</button>
   </nav>
   {panel&&<div role="dialog" className={'deskPanel '+(panel==='upload'?'importPanel':panel)}>
   {panel!=='edit'&&<button className="dismiss" title="收起" onClick={()=>L('')}><X/></button>}
   {panel==='edit'&&editing&&<PageEditor doc={editing.doc} index={editing.index} cancel={()=>L('')} save={async (text,recognized)=>{
    const next=await store.correct(editing.doc,editing.index,text,recognized)
    D('');choose(next,editing.index)
   }}/>}
   {panel==='batch'&&<BatchPanel batch={batch} doc={p?doc:null} busy={busy} visit={index=>choose(doc,index)}/>}
   {panel==='files'&&<div id="materials"><strong>本地讲义</strong>
   <div className="row wrap">
    <SortMenu value={sort} onChange={value=>{Sort(value);saveSort("documents",value)}} label="讲义排序"/>
    <button disabled={busy||!selected.length} onClick={()=>C(docs.filter(d=>selected.includes(d.id)&&!d.src))}>删除所选{selected.length?' · '+selected.length:''}</button>
   </div>
   {sorted(docs.map(d=>({id:d.id,name:d.name,added:d.createdAt||d.file?.lastModified,doc:d})),readUsage().documents,sort)
     .map(({doc:d})=><div className="material" key={d.id}>
    <div className="row">
     {!d.src&&<input type="checkbox" aria-label={'选择 '+d.name} checked={selected.includes(d.id)} disabled={busy}
      onChange={e=>Select(old=>e.target.checked?[...old,d.id]:old.filter(id=>id!==d.id))}/>}
     <button className={d===doc?'selected':''} onClick={()=>choose(d)}>{d.name}</button>
    </div>
    <div className="note">{d.classification?.primary||courses[d.course].name} · {d.type} · {/\.pdf$/i.test(d.name)?d.pages.length+' 页':d.pages.length+' 段'}</div>
    {!d.src&&<div className="row">
     {d===doc&&<button disabled={busy} onClick={async()=>{D('');const next=await
      add(d.file,d.course,d.chapter,d.type,true);if(next)choose(next,Math.min(page,next.pages.length-1))}}>重新分析</button>}
     {d===doc&&<button disabled={busy} onClick={()=>L('classification')}>查看分类</button>}
     <button disabled={busy} aria-label={'删除 '+d.name} onClick={()=>C([d])}>删除</button>
    </div>}
   </div>)}
   </div>}
   {panel==='upload'&&<div className="importBar">
    <UploadField busy={busy} submit={async file=>{const d=await add(file);if(d){Q('');T('');F('');D('');choose(d)}}}/>
    <PasteForm busy={store.busy} submit={async({file,metadata})=>{
     const d=await add(file,course,chapter,'用户个人笔记',false,metadata)
     if(d){Q('');T('');F('');D('');choose(d)}
    }}/>
    <p className="note">PDF / DOCX / TXT / Markdown · 自动分析并保存</p>
   </div>}
   {panel==='classification'&&doc&&!doc.src&&<ClassificationCard key={doc.id+':'+doc.classificationUpdated} doc={doc} save={store.updateClassification}/>}
   {panel==='search'&&<>
   <input autoFocus type="search" placeholder="搜索概念、问题或公式…" value={query} onChange={e=>Q(e.target.value)}/>
   <div className="row wrap"> <select aria-label="课程筛选" value={filter} onChange={e=>F(e.target.value)}><option value="">全部课程</option>{courses.map((v,i)=><option key={i} value={i}>{v.name}</option>)}{fields.map(field=><option key={field} value={'domain:'+field}>{field}</option>)}</select>
 <select aria-label="类型筛选" value={type} onChange={e=>T(e.target.value)}><option value="">全部类型</option>{types.map(t=><option key={t}>{t}</option>)}</select>
</div>
   {query&&<article className="results"><h3>检索结果 · {results.length}</h3>
   {results.slice(0,shown).map(({d,i,term,pos,excerpt,adjacent,chunk,relevance,method})=><div className="resultRow" key={chunk?.fragmentId||d.id+':'+i}>
    <button onClick={()=>choose(d,i,term,pos)}><b>{d.name} · {locate(d,i)}{adjacent!=null&&" · 跨页命中"}</b>
    <small>{d.pages[i].corrected?'校对文本 · ':''}{store.evidence.get(d.id)?.[i]?.status==='识别存疑'?'识别存疑 · ':''}{chunk?.chapter||courses[d.course].chapters[d.chapter]} · {d.type} · {relevance} · {method||'关键词'}</small>{excerpt}</button>
    {chunk&&<a title="围绕命中片段提问" href={url('',{doc:d.id,revision:documentVersion(d),course:d.course,chapter:d.chapter,p:i+1,hit:chunk.fragmentId})} target="_blank" rel="noopener">提问</a>}
    <a title="新标签页打开" onClick={()=>useEvent("documents",d.id,"search",d.createdAt||d.file?.lastModified)} href={readLink(d,i,term,pos)} target="_blank" rel="noopener">↗</a>
   </div>)}
   {shown<results.length&&<button onClick={()=>show(shown+60)}>显示更多结果</button>}</article>}</>}
   {panel==='info'&&p&&<div className="related">
   {doc.sourceType==='Pasted Text'&&<PastedDetails key={doc.id} doc={doc} save={store.updateClassification}/>}
   <Evidence result={store.evidence.get(doc.id)?.[page]} docs={docs} choose={choose} page={p}/>
   <details><summary>提取文本与修正</summary><div className="note">{labels[pageInfo(p).status]} · {pageInfo(p).chars} 字 ·  {p.ocr?'自动识别':pageInfo(p).quality}</div>
   {!doc.src&&/\.pdf$/i.test(doc.name)&&<button disabled={busy} title="校对本页" onClick={()=>{Edit({doc,index:page});L('edit')}}>识别与校对本页</button>}
   {(p.corrected||p.ocr)&&<details><summary>当前文本</summary><div style={{whiteSpace:'pre-wrap'}}>{p.text}</div></details>}
   </details>
   <h3>{p.title}</h3>
   <div className="note">{chapterAt(doc,page)||courses[doc.course].chapters[doc.chapter]} · {locate(doc,page)}</div>
   {(p.formulas||(p.formula?[p.formula]:[])).map(formula=><div key={formula}><Rich>{'$$'+formula+'$$'}</Rich><code>{formula}</code></div>)}
   {[p.meaning,p.condition,p.steps,p.exercise].map((v,i)=>v&&<p key={i}>{v}</p>)}
   <Links doc={doc} i={page} docs={docs}/>
   </div>}
   </div>}
   {status&&(store.busy||dismiss!==status)&&<div className="note importBar row" role="status">{status}{!busy&&<button title="关闭提示" onClick={()=>D(status)}><X/></button>}</div>}
  </div>
 }
 return <section className="library">
 {confirm?.length>0&&<ConfirmRemoval title="删除讲义" names={confirm.map(d=>d.name)}
  detail="会删除所选原件、识别文本及索引。已有对话和个人推导保留，相关原文链接将标记失效。"
  busy={busy} onClose={()=>C(null)} onConfirm={async()=>{
   const targets=confirm
   if(await remove(targets)){
    const ids=targets.map(d=>d.id)
    Select(old=>old.filter(id=>!ids.includes(id)));C(null);D('')
    if(ids.includes(sel.id))choose(sampleDoc)
   }else {C(null);D('')}
  }}/>}

 {p?<Reader key={sel.id+':'+sel.serial+':'+doc.revision} doc={doc} start={page} term={term} position={sel.pos} initialFraction={sel.fraction} onPage={P} onReading={loc=>{
   onReading?.(loc)
   if(params().doc===doc.id&&Number(params().p)!==loc.page+1)window.history.replaceState(window.history.state,'',readLink(doc,loc.page))
  }} toolbar={toolbar} search={panel==='search'?query:term}>
   {!panel&&children?.(doc,page)}
  </Reader>:<>{toolbar()}<article>引用失效或资料尚未载入，请核对文档版本和页码。</article></>}
 </section>
}
