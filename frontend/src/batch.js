import {correctedPage,pageInfo,pdf,recognizeImage} from './documents'
import {createStore,delMany,get,getMany,set,update} from 'idb-keyval'

const db=typeof indexedDB==='undefined'?null:createStore('physics-ocr','tasks')
export function invalidateTasks(ids){
 if(!db||!ids.length)return Promise.resolve()
 return delMany(ids,db)
}
export function recoverable(job,doc){
 return job?.schema===1&&job.id===doc.id&&job.revision===doc.revision&&job.total===doc.pages.length&&
  ['Pending','Processing','Paused'].includes(job.status)
}
export async function checkpoints(docs){
 if(!db)return []
 const eligible=docs.filter(d=>!d.src&&!d.temporary&&/\.pdf$/i.test(d.name))
 const jobs=await getMany(eligible.map(d=>d.id),db)
 return eligible.flatMap((doc,i)=>{
  const job=jobs[i]
  if(job?.schema!==1||job.revision!==doc.revision||job.total!==doc.pages.length)return []
  return [{job,doc}]
 })
}
export function withOcrLock(id,callback){
 if(!globalThis.navigator?.locks)throw Error('浏览器不支持跨标签页任务锁，请使用本地 Edge 或 Chrome')
 return navigator.locks.request('physics-ocr:'+id,{ifAvailable:true},lock=>{
  if(!lock)throw Error('另一标签页正在处理该文档')
  return callback()
 })
}
export async function checkpoint(doc,retry){
 const token=crypto.randomUUID()
 if(!db||doc.temporary)throw Error('请先将文档保存到本地数据库后再批量识别')
 const previous=await get(doc.id,db)
 // The caller holds an exclusive Web Lock through publishing. A token also
 // prevents an invalidated task from reappearing after a restore or deletion.
 const saved=recoverable(previous,doc)?previous:null
 await set(doc.id,{...saved,schema:1,id:doc.id,revision:doc.revision,total:doc.pages.length,
   token,status:'Pending',pending:saved?.pending??retry??doc.pages.flatMap((p,i)=>needsOcr(p)?[i]:[]),
   done:saved?.done??[],failures:saved?.failures??[]},db)
 function save(state){
  return update(doc.id,old=>{
   if(old?.token!==token)throw Error('任务已失效，请重新打开当前文档')
   return {...old,...state,updated:Date.now()}
  },db)
 }
 return {saved,save}
}

export function needsOcr(page){
 const {status,quality}=pageInfo(page)
 return !page.corrected&&!page.ocr&&status!=='blank'&&
  (page.ocrCandidate||quality==='疑似乱码'||status!=='text')
}

function transcript(page,text){
 return {...correctedPage(page,text),ocr:true,corrected:false,quality:'OCR 待校对'}
}

// Every completed page and the remaining queue are checkpointed together.
// The last checkpoint remains resumable until the document transaction commits.
export function batchTask(doc,report,retry,open=pdf,read=recognizeImage,store={}){
 const controller=new AbortController(),signal=controller.signal
 const pages=doc.pages.slice()
 const prior=recoverable(store.saved,doc)?store.saved:null
 const allowed=i=>Number.isInteger(i)&&!!pages[i]&&needsOcr(pages[i])
 const done=[]
 for(const item of prior?.done||[]){
  if(!allowed(item.i))continue
  pages[item.i]=transcript(pages[item.i],item.text)
  done.push(item)
 }
 const failures=(prior?.failures||[]).filter(f=>allowed(f.i))
 const requested=prior?.pending??retry??pages.map((_,i)=>i)
 const pending=[...new Set(requested)].filter(allowed)
 const count=pending.length+done.length+failures.length
 const review=doc.pages.filter(p=>p.ocr).length
 let paused=false,resume,current,interrupted=false,started=false
 function progress(){
  report({paused,completed:done.length,review:review+done.length,current,count,total:pages.length,failures:[...failures]})
 }
 function save(status){
  return store.save?.({status,done:[...done],pending:[...pending],failures:[...failures],count})
 }
 async function run(){
  started=true
  progress()
  await save(paused?'Paused':'Pending')
  const source=pending.length&&!signal.aborted?await open(doc):null
  try{
   if(!signal.aborted)await save(paused?'Paused':'Processing')
   while(pending.length&&!signal.aborted){
    if(paused)await new Promise(resolve=>{resume=resolve})
    if(signal.aborted)break
    current=pending[0]
    progress()
    try{
     const text=await read(source,current,signal)
     if(signal.aborted)break
     pages[current]=transcript(pages[current],text)
     done.push({i:current,text})
    }catch(error){
     if(signal.aborted)break
     failures.push({i:current,reason:error.message||'识别失败'})
    }
    pending.shift()
    await save(paused?'Paused':'Processing')
    progress()
    await new Promise(resolve=>setTimeout(resolve,0))
   }
  }finally{await source?.destroy()}
  return {pages,completed:done.length,cancelled:signal.aborted,interrupted,failures,done:done.map(({i})=>({i})),pending}
 }
 function control(value){
  paused=value
  if(!value){resume?.();resume=null}
  if(started)store.save?.({status:value?'Paused':'Processing'}).catch(()=>{interrupted=true;stop()})
  progress()
 }
 function stop(){
  controller.abort()
  paused=false
  resume?.()
 }
 return {run,pause(){control(true)},resume(){control(false)},cancel:stop,interrupt(){interrupted=true;stop()}}
}
