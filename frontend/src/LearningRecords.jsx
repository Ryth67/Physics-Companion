import React,{useState} from 'react'
import {obstacles} from './obstacles'
import {ConfirmRemoval} from './Manage'
import {studyIndex,updateRecords} from './adaptive'

export default function LearningRecords({history,change,busy,review}){
 const [confirm,setConfirm]=useState(false)
 const rows=Object.values(history).flatMap(c=>c.messages.filter(m=>m.learning))
  .sort((a,b)=>b.learning.at-a.learning.at)
 if(!rows.length)return null
 const groups=studyIndex(history)
 const queue=obstacles(history)
 return <details className="learningRecords">
  <summary>学习记录</summary>
  <p>仅保存在本地对话中。导师判断可修改，复习易错点时会参考同课程的记录。</p>
  {queue.length>0&&<section className="reviewQueue">
   <strong>跨会话复习</strong>
   {queue.map(item=><div key={item.id}>
    <b>{item.tag||item.topic||item.domain||'复习'} · {item.status}</b>
    <p>{item.gap}</p>
    <span>{item.sessions.size} 次训练 · {item.misses} 次记录 · {item.ready?'今天复习':new Date(item.due).toLocaleDateString()+' 复习'}</span>
    {review&&<button disabled={busy} onClick={()=>review(item)}>换一道题</button>}
   </div>)}
  </section>}
  <button disabled={busy} onClick={()=>setConfirm(true)}>清除学习记录</button>
  {confirm&&<ConfirmRemoval names={[]} title="清除学习记录" detail="清除全部训练进度和学习标注，保留对话原文、讲义及个人推导。" busy={busy} confirmLabel="确认清除"
   onClose={()=>setConfirm(false)} onConfirm={()=>{change(old=>updateRecords(old));setConfirm(false)}}/>}
  {rows.map(({id,q,learning:l})=><details key={id}>
   <summary>{l.mode} · {(l.asked||l.goal).slice(0,60)}</summary>
   <p>{[l.domain,l.chapter,l.topic].filter(Boolean).join(' · ')}　{groups.get(l.scope||l.session)?.status}</p>
   <p>{l.goal}</p>
   {l.question&&groups.get(l.scope||l.session)?.last===l&&<p>待回答 · {l.question}</p>}
   {l.asked&&<><p>{l.asked}</p><p>我的作答 · {q}</p></>}
   {l.evidence&&<p>依据 · {l.evidence}</p>}
   <form onSubmit={e=>{
    e.preventDefault()
    const fields=Object.fromEntries(new FormData(e.currentTarget))
    change(old=>updateRecords(old,id,fields))
    e.currentTarget.closest('details').open=false
   }}>
    {Object.entries({skill:'已表现',gap:'待巩固',next:'复习建议'}).map(([name,label])=>
     <label key={name}>{label}<textarea name={name} rows={2} maxLength={160} defaultValue={l[name]||''}/></label>)}
    <button disabled={busy}>{l.edited?'更新个人标注':'保存个人标注'}</button>
   </form>
  </details>)}
 </details>
}
