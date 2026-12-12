import React,{useState} from 'react'
import {saved,save} from './Context'
import {courses} from './data'
import {requestAI} from './tutor'
const options=['直接回答，避免重复','优先参考已导入讲义','写出完整推导，不跳过中间步骤','公式使用 LaTeX','仅给前置知识，暂不作答','检查量纲与积分边界']
export function preferences(course){
 return [saved('global',''),saved('course'+course,'')].filter(Boolean).join('\n')
}
export function PromptSettings({course}){
 const [scope,S]=useState('global'),[text,T]=useState(()=>saved('global','')),[notice,N]=useState('')
 function change(v){T(v);N('尚未保存')}
 return <><h2>长期提示词</h2>
 <p className="note">由低到高依次采用全局、课程和单次要求。仅保存在本浏览器。</p>
 <select aria-label="偏好范围" value={scope} onChange={e=>{const k=e.target.value;S(k);T(saved(k,''));N('')}}>
 <option value="global">全局偏好</option>{courses.map((v,i)=><option key={i} value={'course'+i}>{v.name}</option>)}</select>
 <div className="row wrap presets">{options.map(v=><button key={v} onClick={()=>change([text,v].filter(Boolean).join('\n'))}>{v}</button>)}</div>
 <textarea aria-label="长期偏好" maxLength={1600} value={text} onChange={e=>change(e.target.value)}/>
 <div className="row"><button className="selected" onClick={()=>N(save(scope,text.trim())?'已保存':'浏览器存储不可用')}>保存偏好</button>{notice}</div><hr/></>
}
export function Editor({question,course,prefs,close,apply}){
 const [wish,W]=useState(''),[preview,P]=useState(''),[busy,B]=useState(false),[error,E]=useState('')
 const original=[question,preferences(course)].filter(Boolean).join('\n')
 async function revise(){
  B(true);E('')
  try{
   const text=prefs.live?(await requestAI({question:original,instruction:wish,model:prefs.normal,optimize:true})).answer:original+'\n本次要求：'+wish.trim()
   P(text)
  }catch(e){E(e.message)}finally{B(false)}
 }
 return <div className="editor">
 <b>提示词修正 · {prefs.live?'在线优化':'本地组合预览'}</b>
 <p className="note">原始提问与偏好</p><div className="original">{original}</div>
 <textarea aria-label="修改要求" maxLength={1500} disabled={busy} value={wish} placeholder="例如，直接从麦克斯韦方程组开始推导" onChange={e=>{W(e.target.value);P('')}}/>
 {preview!==''&&<><p className="note">修改后的提示词 · 可编辑</p><textarea aria-label="修改后的提示词" value={preview} onChange={e=>P(e.target.value||' ')}/></>}
 <div role="alert">{error}</div>
 <div className="row wrap"><button disabled={!wish.trim()||busy} onClick={revise}>{busy?'优化中…':'生成预览'}</button>
 <button disabled={!preview.trim()||busy} className="selected" onClick={()=>apply(preview.trim())}>确认用于本次</button>
 <button onClick={close}>取消</button></div></div>
}
