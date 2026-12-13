import {withOcrLock,invalidateTasks} from './batch.js'
import {createStore,get,set,values,update} from 'idb-keyval'
import {archive,keys,inspectArchive} from './archive'
import {documentVersion} from './chunks'

export const documents=createStore('physics-companion','documents')
const vault=createStore('pc-local-protection','snapshots')
export const config=async()=>await get('settings',vault)??{interval:0,before:true}
export const configure=options=>set('settings',options,vault)
export const recent=async()=>await get('recent',vault)??[]
export const savedZip=id=>get(id,vault)
export function localLearning(){
 const result={}
 for(const key of keys){
  const value=window.localStorage.getItem(key)
  if(value!==null)result[key]=JSON.parse(value)
 }
 return result
}
function putLearning(data){
 for(const key of keys){
  if(Object.hasOwn(data,key))window.localStorage.setItem(key,JSON.stringify(data[key]))
  else window.localStorage.removeItem(key)
 }
}
const stamp=items=>JSON.stringify(items.map(d=>[d.id,documentVersion(d)]).sort())
export async function snapshot(){
 return {docs:await values(documents),learning:localLearning()}
}

export async function backup(reason,mode='manual',source){
 const settings=await config()
 if(mode==='before'&&!settings.before)return
 if(mode==='scheduled'){
  if(!settings.interval)return
  const last=(await recent()).find(item=>item.mode==='scheduled')
  if(last&&Date.now()-last.time<settings.interval*3600000)return
 }
 const current=source??await snapshot()
 if(mode==='scheduled'&&!current.docs.length&&!Object.keys(current.learning).length)return
 const blob=await archive(current)
 await inspectArchive(blob)
 const time=Date.now(),id=crypto.randomUUID()
 const name='physics-companion-'+new Date(time).toISOString().replace(/[:.]/g,'-')+'-'+id.slice(0,8)+'.zip'
 const item={time,id,name,reason,mode,count:current.docs.length,size:blob.size}
 // One transaction commits both the file and its entry; rotate only our own snapshots.
 await vault('readwrite',store=>new Promise((resolve,reject)=>{
  const tx=store.transaction
  tx.oncomplete=resolve
  tx.onabort=()=>reject(tx.error||Error('恢复点保存失败'))
  const request=store.get('recent')
  request.onsuccess=()=>{
   const items=[item,...(request.result||[])]
   store.put(blob,id)
   store.put(items.slice(0,4),'recent')
   for(const old of items.slice(4))store.delete(old.id)
  }
 }))
 if(settings.directory){
  try{
   const dir=settings.directory
   if(await dir.queryPermission({mode:'readwrite'})!=='granted')throw Error('请在设置中重新授权目录')
   const file=await dir.getFileHandle(name,{create:true})
   const stream=await file.createWritable()
   await stream.write(blob)
   await stream.close()
   await inspectArchive(await file.getFile())
   item.external=true
  }catch(e){item.warning='目录未写入或未验证，请重新授权 · '+e.message}
  await update('recent',list=>list.map(r=>r.id===id?item:r),vault)
 }
 return {item,blob}
}

export function protect(reason){
 if(typeof indexedDB==='undefined')return
 return backup(reason,'before')
}

export function mergeLearning(old,added){
 const history=new Map()
 for(const item of [...old['pc-questions']||[],...added['pc-questions']||[]]){
  if(!history.has(item.id))history.set(item.id,item)
 }
 const result={...added,...old}
 if(old['pc-usage']||added['pc-usage']){
  result['pc-usage']={version:1,sort:{...added['pc-usage']?.sort,...old['pc-usage']?.sort}}
  if(!Object.keys(result['pc-usage'].sort).length)delete result['pc-usage'].sort
  for(const type of ['documents','conversations']){
   result['pc-usage'][type]={...added['pc-usage']?.[type],...old['pc-usage']?.[type]}
  }
 }
 if(old['pc-conversations']||added['pc-conversations']){
  result['pc-conversations']={...added['pc-conversations'],...old['pc-conversations']}
 }
 if(history.size)result['pc-questions']=[...history.values()]
 if(old['pc-derivation-notes']||added['pc-derivation-notes']){
  result['pc-derivation-notes']=JSON.stringify({...JSON.parse(added['pc-derivation-notes']||'{}'),...JSON.parse(old['pc-derivation-notes']||'{}')})
 }
 return result
}

// Recheck versions inside the write transaction. Stage local preferences only
// after every document request succeeds and compensate if the transaction aborts.
export async function restore(blob,full,expected){
 const incoming=await inspectArchive(blob)
 const current=await snapshot()
 if(expected&&stamp(current.docs)!==stamp(expected))throw Error('文档已变化，请重新检查备份')
 const ids=new Set(current.docs.map(d=>d.id))
 const insert=incoming.docs.filter(d=>full||!ids.has(d.id))
 const learning=full?incoming.learning:mergeLearning(current.learning,incoming.learning)
 await backup('恢复前保护','restore',current)
 const affected=[...new Set([...(full?current.docs:[]),...insert].map(d=>d.id))].sort()
 async function commit(n){
  if(n<affected.length)return withOcrLock(affected[n],()=>commit(n+1))
  await documents('readwrite',store=>new Promise((resolve,reject)=>{
   const tx=store.transaction
   let staged=false,problem
   tx.oncomplete=resolve
   tx.onabort=()=>{
    try{if(staged)putLearning(current.learning)}
    catch{reject(Error('偏好回滚失败，请使用恢复前保护副本'));return}
    reject(problem||tx.error||Error('恢复未提交'))
   }
   function attempt(fn){
    try{fn()}catch(e){problem=e;tx.abort()}
   }
   const check=store.getAll()
   check.onsuccess=()=>attempt(()=>{
    if(stamp(check.result)!==stamp(current.docs))throw Error('资料已被其他页面更新')
    if(full)store.clear()
    for(const doc of insert)store.add(doc,doc.id)
    store.count().onsuccess=()=>attempt(()=>{
     if(JSON.stringify(localLearning())!==JSON.stringify(current.learning))throw Error('学习记录已变化，请重试')
     staged=true
     putLearning(learning)
    })
   })
  }))
  await invalidateTasks(affected).catch(()=>{})
 }
 await commit(0)
 try{window.localStorage.setItem('pc-docs',crypto.randomUUID())}catch{}
 return {inserted:insert.length,skipped:incoming.docs.length-insert.length}
}
