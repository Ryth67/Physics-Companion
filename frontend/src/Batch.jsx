import React,{useEffect,useRef,useState} from 'react'
import {batchTask,needsOcr} from './batch.js'

export function useBatch(store,doc,page,choose){
 const active=useRef(),view=useRef()
 view.current={doc,page,choose}
 const [job,J]=useState()
 useEffect(()=>()=>active.current?.cancel(),[])
 async function start(retry){
  if(active.current||store.busy)return
  const task=batchTask(doc,state=>J({...state,id:doc.id,name:doc.name,running:true}),retry)
  active.current=task
  let message
  try{
   const result=await task.run()
   if(result.completed){
    const next=await store.publishPages(doc,result.pages,'批量识别已保存')
    const current=view.current
    if(current.doc===doc)current.choose(next,current.page)
   }
   message=result.cancelled?'已取消，保留已完成页':'已完成'
  }catch(error){message='未更新索引 · '+error.message}
  finally{
   active.current=null
   J(old=>({...old,running:false,message}))
  }
 }
 return {job,start,task:active.current}
}

export function BatchPanel({batch,doc,busy,visit}){
 const {job,start,task}=batch
 const available=doc&&!doc.src&&/\.pdf$/i.test(doc.name)
 const disabled=busy||location.protocol==='file:'
 const count=available?doc.pages.filter(needsOcr).length:0
 return <>
  <strong>整份讲义 OCR</strong>
  {job&&<div>
   <p>{job.name} · {job.running?(job.paused?'本页完成后暂停':'处理中 '+(job.current+1||1)+' 页'):job.message}</p>
   <progress max={job.count||1} value={job.completed+job.failures.length}/>
   <div>共 {job.total} 页 · 排队 {job.count} · 已完成 {job.completed} · 待校对 {job.review} · 失败 {job.failures.length}</div>
   {job.running&&<div className="row">
    <button onClick={job.paused?task.resume:task.pause}>{job.paused?'继续':'暂停'}</button>
    <button onClick={task.cancel}>取消</button>
   </div>}
   {!!job.failures.length&&<>
    <details><summary>失败页与原因</summary>{job.failures.map(({i,reason})=><div key={i}>第 {i+1} 页 · {reason}</div>)}</details>
    {!job.running&&available&&job.id===doc.id&&<button disabled={disabled} onClick={()=>start(job.failures.map(f=>f.i))}>重试失败页</button>}
   </>}
  </div>}
  {!job?.running&&available&&<>
   <p>{doc.name} · 共 {doc.pages.length} 页，需识别 {count} 页</p>
   <div className="note">跳过空白页、可靠文本和已校对页。本机逐页处理，请保持此标签页打开。完成后更新索引，旧版本引用将失效。</div>
   {location.protocol==='file:'&&<p>请通过 start-ai.cmd 使用本地 OCR。</p>}
   <button className="selected" disabled={disabled||!count} onClick={()=>start()}>开始批量识别</button>
   {doc.pages.some(p=>p.ocr)&&<details><summary>待校对页</summary><div className="row wrap">{doc.pages.map((p,i)=>p.ocr&&<button key={i} onClick={()=>visit(i)}>第 {i+1} 页</button>)}</div></details>}
  </>}
 </>
}
