import React,{useEffect,useRef,useState} from 'react'
import {get} from 'idb-keyval'
import {documents} from './backup'
import {batchTask,needsOcr,checkpoint,checkpoints,recoverable,withOcrLock} from './batch.js'

export function useBatch(store,doc,page,choose){
 const active=useRef(),view=useRef()
 view.current={doc,page,choose}
 const [job,J]=useState(),[saved,S]=useState([]),[generation,reload]=useState(0)
 useEffect(()=>()=>active.current?.interrupt(),[])
 useEffect(()=>{
  let live=true
  const load=()=>checkpoints(store.docs).then(list=>{if(live)S(list)}).catch(()=>{if(live)S([])})
  load()
  window.addEventListener('focus',load)
  return ()=>{live=false;window.removeEventListener('focus',load)}
 },[store.docs,generation])
 async function start(retry,target=doc){
  if(active.current||store.busy||!target)return
  let interrupted=false
  active.current={interrupt(){interrupted=true}}
  let message
  try{
   await withOcrLock(target.id,async()=>{
    const current=await get(target.id,documents)
    if(!current||current.revision!==target.revision)throw Error('讲义已变动，请重新打开')
    if(interrupted)return
    const journal=await checkpoint(target,retry)
    const task=batchTask(target,state=>J({...state,id:target.id,name:target.name,running:true}),
      retry,undefined,undefined,journal)
    active.current=task
    if(interrupted)return
    const result=await task.run()
    if(result.interrupted){message='已中断，可恢复';return}
    let next=target
    if(result.completed){
     next=await store.publishPages(target,result.pages,'批量识别已保存')
     const currentView=view.current
     if(currentView.doc===target)currentView.choose(next,currentView.page)
    }
    const status=result.cancelled?'Cancelled':result.failures.length?'Failed':'Completed'
    // After publishing the OCR text lives in the document. Retain only page numbers.
    await journal.save({revision:next.revision,status,done:result.done,failures:result.failures,pending:result.pending})
    message=result.cancelled?'已取消，保留已完成页':result.failures.length?'已结束，部分页面失败':'已完成'
   })
  }catch(error){message='OCR · '+error.message}
  finally{
   active.current=null
   J(old=>({...old,running:false,message}))
   reload(n=>n+1)
  }
 }
 const pending=saved.filter(({job,doc})=>recoverable(job,doc))
 return {job,start,task:active.current,pending,recoverable:pending.length>0&&!job?.running,
   last:saved.find(entry=>entry.doc.id===doc?.id)?.job}
}

export function BatchPanel({batch,doc,busy,visit}){
 const {job,start,task,pending,last}=batch
 const available=doc&&!doc.src&&/\.pdf$/i.test(doc.name)
 const disabled=busy||location.protocol==='file:'
 const count=available?doc.pages.filter(needsOcr).length-(pending.find(t=>t.doc.id===doc.id)?.job.done.length||0):0
 return <>
  <strong>整份讲义 OCR</strong>
  <div role="status">{!job?.running&&job?.message}</div>
  {!job?.running&&pending.map(({doc:target,job:state})=><div key={target.id}>
   <p>{target.name} · 上次任务未结束 · 已保存 {state.done.length} 页 · 剩余 {state.pending.length} 页 · 失败 {state.failures.length} 页</p>
   <button className="resumeBatch selected" disabled={disabled} onClick={()=>start(null,target)}>恢复识别</button>
  </div>)}
  {!job?.running&&last&&!batch.recoverable&&<div>
   上次任务 · {{Completed:'成功',Cancelled:'已取消',Failed:'有失败页'}[last.status]} · 已完成 {last.done.length} 页
   {!!last.failures.length&&<>
    <details><summary>失败 {last.failures.length} 页</summary>{last.failures.map(({i,reason})=><div key={i}>第 {i+1} 页 · {reason}</div>)}</details>
    <button disabled={disabled} onClick={()=>start(last.failures.map(f=>f.i))}>重试失败页</button>
   </>}
  </div>}
  {job?.running&&<div>
   <p>{job.name} · {job.running?(job.paused?'本页完成后暂停':'处理中 '+(job.current+1||1)+' 页'):job.message}</p>
   <progress max={job.count||1} value={job.completed+job.failures.length}/>
   <div>共 {job.total} 页 · 排队 {job.count} · 已完成 {job.completed} · 待校对 {job.review} · 失败 {job.failures.length}</div>
   {job.running&&<div className="row">
    <button onClick={job.paused?task.resume:task.pause}>{job.paused?'继续':'暂停'}</button>
    <button onClick={task.cancel}>取消</button>
   </div>}
   {!!job.failures.length&&<>
    <details><summary>失败页与原因</summary>{job.failures.map(({i,reason})=><div key={i}>第 {i+1} 页 · {reason}</div>)}</details>

   </>}
  </div>}
  {!job?.running&&available&&<>
   <p>{doc.name} · 共 {doc.pages.length} 页，需识别 {count} 页</p>
   <div className="note">跳过空白页、可靠文本和已校对页。每页完成后保存进度，关闭标签页后可恢复。完成后更新索引，旧版本引用将失效。</div>
   {location.protocol==='file:'&&<p>请通过 start-ai.cmd 使用本地 OCR。</p>}
   {!pending.some(entry=>entry.doc.id===doc.id)&&<button className="selected" disabled={disabled||!count||doc.temporary} onClick={()=>start()}>开始批量识别</button>}
   {doc.pages.some(p=>p.ocr)&&<details><summary>待校对页</summary><div className="row wrap">{doc.pages.map((p,i)=>p.ocr&&<button key={i} onClick={()=>visit(i)}>第 {i+1} 页</button>)}</div></details>}
  </>}
 </>
}
