import React,{useEffect,useState} from 'react'
import {backup,config,configure,recent,restore,savedZip,snapshot} from './backup'
import {inspectArchive} from './archive'

export function useSchedule(){
 const [alert,A]=useState('')
 useEffect(()=>{
  if(typeof indexedDB==='undefined')return
  async function tick(){
   try{
    const run=()=>backup('定期备份','scheduled')
    const saved=navigator.locks?await navigator.locks.request('pc-scheduled',{ifAvailable:true},l=>l&&run()):await run()
    if(saved)A(saved.item.warning||'')
   }catch(e){A('自动备份失败 · '+e.message)}
  }
  tick()
  const timer=setInterval(tick,60000)
  return ()=>clearInterval(timer)
 },[])
 return alert
}

function download(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob)
 a.download=name
 a.hidden=true
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function Backups({refresh,warning}){
 const [settings,S]=useState({before:true,interval:0}),[items,I]=useState([])
 const [busy,B]=useState(false),[message,M]=useState(''),[plan,P]=useState(null)
 const [full,F]=useState(false),[confirm,C]=useState('')
 async function run(action){
  B(true);M('处理中…')
  try{
   const notice=await action()
   M(notice||'')
   I(await recent())
  }catch(e){M('操作未完成 · '+e.message)}
  finally{B(false)}
 }
 useEffect(()=>{
  if(typeof indexedDB==='undefined'){M('当前环境不可使用持久存储');return}
  run(async()=>S(await config()))
 },[])
 function change(patch){
  const next={...settings,...patch}
  return configure(next).then(()=>{S(next);return '备份设置已保存'})
 }
 function preview(blob){
  P(null);F(false);C('')
  run(async()=>{
   const data=await inspectArchive(blob)
   const {docs}=await snapshot()
   const ids=new Set(docs.map(d=>d.id))
   const duplicates=data.docs.filter(d=>ids.has(d.id)).length
   P({blob,docs,count:data.docs.length,duplicates,questions:data.learning['pc-questions']?.length||0})
   return '完整性和版本检查通过'
  })
 }
 return <div className="backups">
  <h2>知识库备份与恢复</h2>
  <p className="note">ZIP 包含原件、索引、校对、问题记录和长期偏好，未加密，请妥善保管。仅备份已提交的数据，不含未完成 OCR 任务。单包上限 256 MiB。</p>
  <fieldset disabled={busy}>
   <div className="row wrap">
    <button className="exportZip" onClick={()=>run(async()=>{
     const {item,blob}=await backup('手动备份')
     download(blob,item.name)
     return item.warning||'已校验并请求下载'
    })}>导出 ZIP</button>
    <label className="upload">检查与恢复<input type="file" hidden accept=".zip" onChange={e=>{
     const file=e.target.files[0];e.target.value='';if(file)preview(file)
    }}/></label>
   </div>
   <p role="status">{message}</p>
   {warning&&<p role="alert">{warning}</p>}
   {plan&&<div className="restorePlan">
    <p>备份含 {plan.count} 份资料、{plan.questions} 条提问，已有 {plan.duplicates} 份相同 ID。</p>
    <select aria-label="恢复方式" value={full?'full':'merge'} onChange={e=>{F(e.target.value==='full');C('')}}>
     <option value="merge">合并 · 保留当前资料与偏好</option>
     <option value="full">完整恢复 · 替换当前库</option>
    </select>
    {full&&<><p>将替换当前 {plan.docs.length} 份资料、问题记录与长期偏好。请先关闭其他工作页，输入“完整恢复”确认。</p>
     <input aria-label="确认完整恢复" value={confirm} onChange={e=>C(e.target.value)}/></>}
    <div className="row"><button className="commitRestore" disabled={full&&confirm!=='完整恢复'} onClick={()=>run(async()=>{
     const result=await restore(plan.blob,full,plan.docs)
     refresh();P(null)
     return '恢复成功 · 写入 '+result.inserted+' 份，跳过 '+result.skipped+' 份。重新打开设置以查看偏好。'
    })}>确认恢复</button><button onClick={()=>P(null)}>取消</button></div>
   </div>}
   <label>重要操作前保存恢复点<input type="checkbox" checked={settings.before} onChange={e=>run(()=>change({before:e.target.checked}))}/></label>
   <label>打开应用期间定期备份<select value={settings.interval} onChange={e=>run(()=>change({interval:+e.target.value}))}>
    <option value="0">关闭</option><option value="24">每天</option><option value="168">每周</option>
   </select></label>
   <p className="note">浏览器保留最近 4 份。清除站点数据会同时删除这些副本，请另存到独立目录。</p>
   <div className="row wrap">
   {globalThis.window?.showDirectoryPicker&&<button onClick={()=>run(async()=>change({directory:await window.showDirectoryPicker({mode:'readwrite'})}))}>选择备份目录</button>}
   {settings.directory&&<><span>{settings.directory.name}</span><button onClick={()=>run(()=>change({directory:null}))}>停止写入目录</button></>}
   </div>
   {items.map(item=><div className="row wrap note" key={item.id}>
    <span>{new Date(item.time).toLocaleString()} · {item.reason} · {item.count} 份 · {item.external?'双份':'浏览器'}</span>
    <button onClick={()=>run(async()=>{
     const handle=window.showSaveFilePicker?await window.showSaveFilePicker({suggestedName:item.name,types:[{description:'知识库 ZIP',accept:{'application/zip':['.zip']}}]}):null
     const blob=await savedZip(item.id)
     await inspectArchive(blob)
     if(!handle){download(blob,item.name);return '副本已校验并请求下载'}
     const file=await handle.createWritable()
     await file.write(blob)
     await file.close()
     await inspectArchive(await handle.getFile())
     return '已另存并校验'
    })}>另存为</button>
    <button className="previewSaved" onClick={()=>savedZip(item.id).then(preview).catch(e=>M(e.message))}>检查与恢复</button>
    {item.warning&&<span>{item.warning}</span>}
   </div>)}
  </fieldset>
 </div>
}
