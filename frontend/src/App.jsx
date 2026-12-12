import React,{useEffect,useRef,useState} from 'react'
import {Atom,Library as Books,ArrowUp,Settings,Paperclip,Sigma,History,SquarePen,ChevronRight,ArrowLeft,X} from 'lucide-react'
import 'katex/dist/katex.min.css'
import './style.css'
import {courses,modes,levels,question,demo,sampleDoc} from './data'
import {Editor,PromptSettings,preferences} from './Prompts'
import {currentSource,resolveCitations,sourceFor,buildInstruction,localAnswer,requestAI} from './tutor'
import {Context,Outline,remember,saved} from './Context'
import {url,params,documentVersion} from './search'
import {locate} from './documents'
import {Library,useDocuments} from './Library'
import Reader,{Citation} from './Reader'
import {Rich} from './Rich'

function Diagram(){
 return <figure>
 <svg viewBox="0 0 460 106" role="img" aria-label="弹簧向右拉伸，回复力向左">
 <g fill="none" stroke="currentColor" strokeWidth="1.5">
 <path d="M40 20V76H420l-6 -4m6 4 -6 4"/>
 {Array.from({length:7},(_,i)=><path key={i} d={'M40 '+(20+i*8)+'l-7 7'}/>)}
 <path strokeDasharray="4 4" opacity=".5" d="M210 11V84M329 75V84"/>
 <path strokeWidth="2" strokeLinejoin="round" d={'M40 54H60'+'l6 -10 12 20 6 -10'.repeat(9)+'H305'}/>
 <rect x="305" y="33" width="48" height="42" rx="5" fill="var(--tint)" stroke="var(--blue)"/>
 <path stroke="var(--blue)" strokeWidth="2.5" d="M329 26H242l8 -5m-8 5 8 5"/>
 </g>
 <g fontFamily="Georgia" fontSize="17" fontStyle="italic" fill="currentColor" textAnchor="middle"><text x="329" y="59">m</text><text x="147" y="35">k</text><text x="210" y="99">O</text><text x="329" y="99">x</text><text x="432" y="81">x</text><text x="283" y="19" fill="var(--blue)">F</text></g>
 </svg></figure>
}

function Lesson({open}){
 return <>
 <div className="bubble">{question}</div>
 <h3><Atom className="avatar"/>AI Tutor</h3>
 <p>关键在于<b>回复力总是指向平衡位置</b>。用一个水平弹簧振子来理解这个关系。</p>
 <Rich>以平衡位置 $O$ 为原点，向右为正方向。物块向右偏移时，弹簧对它施加向左的力。</Rich>
 <Diagram/>
 <Rich>{'忽略摩擦，在弹性限度内，由胡克定律 $F=-kx$ 和牛顿第二定律 $F=ma$ 可得\n\n$$'+sampleDoc.pages[1].formula+'$$'}</Rich>
 <Rich>{'由于 $k$ 和 $m$ 都是正数，**加速度与非零位移的方向相反**。在平衡位置，两者都为零。'}</Rich>
 <Citation doc={sampleDoc} i={1} open={open}/>
 </>
}
function route(){
 const loc=globalThis.location
 const path=loc?.protocol==='file:'?loc.hash.slice(1).split("?")[0]:loc?.pathname
 return ['/knowledge','/settings'].includes(path)?path.slice(1):''
}
const defaults={provider:'DeepSeek',url:'https://api.deepseek.com',normal:'',advanced:'deepseek-reasoner',level:1,style:0,dark:false}
function Preferences({prefs,update}){
 return <article><div className="inner preferences">
 <h1>用户设置</h1><p className="note">配置仅在当前标签页生效。默认本地模式，不产生费用。</p>
 <h2>AI 配置</h2>
 {Object.entries({provider:'API Provider',url:'API Base URL',normal:'Default Model',advanced:'Advanced Model'}).map(([key,label])=><label key={key}>{label}<input placeholder={key==='normal'?'后端默认模型':undefined} value={prefs[key]} onChange={e=>update(key,e.target.value)}/></label>)}
 <p>API Key 和实际 Base URL 仅由后端环境变量提供。服务商和地址字段仅作预览。</p>
 <label>启用在线 AI<input type="checkbox" checked={!!prefs.live} disabled={globalThis.location?.protocol==='file:'} onChange={e=>update('live',e.target.checked)}/></label>
 <p className="note">通过 start-ai.cmd 启动后使用。开启后，发送问题会将问题、本会话最近六轮在线问答、偏好和匹配片段与章节信息（常规最多 2200 字符，复杂问题最多 4400 字符）发至后端配置的模型服务。复核可能再调用一次，优化提示词也会调用模型，均可能产生费用。统计暂未接入。</p>
 <hr/><h2>学习偏好</h2>
 <label>学习强度<Choices options={levels} value={prefs.level} set={n=>update('level',n)}/></label>
 <label>教学方式<Choices options={modes} value={prefs.style} set={n=>update('style',n)}/></label>
 <label>外观<Choices options={['浅色','深色']} value={Number(prefs.dark)} set={n=>update('dark',!!n)}/></label>
 <hr/><PromptSettings/><h2>用量统计</h2>
 <table><thead><tr>{['模型名称','输入 Token','输出 Token','调用次数','估算费用'].map(t=><th key={t}>{t}</th>)}</tr></thead>
 <tbody>{[...new Set([prefs.normal,prefs.advanced])].map(m=><tr key={m}><td>{m||'未设置'}</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>)}</tbody></table>
 </div></article>
}
function Choices({options,value,set,label}){
 return <select aria-label={label} value={value} onChange={e=>set(+e.target.value)}>{options.map((v,i)=><option value={i} key={v}>{v}</option>)}</select>
}
export default function App(){
 const [rail,toggleRail]=useState(false)
 const [page,P]=useState(route),[reader,R]=useState(null),[prefs,V]=useState(defaults)
 const [initial]=useState(params)
 const c=courses[+initial.course]?+initial.course:0
 const h=courses[c].chapters[+initial.chapter]?+initial.chapter:c?0:4
 const [editing,J]=useState(false)
 const [preview,Preview]=useState('')
 const [pending,W]=useState(''),[error,E]=useState('')
 const [course,C]=useState(c),[chapter,H]=useState(h),[history,S]=useState(()=>{
  if(!initial.doc||page==='knowledge')return {}
  const prior=saved('questions',[]).find(v=>v.id===initial.id)
  return {[c+'-'+h]:{lesson:false,draft:prior?.q||(initial.id==='sample'?question:''),messages:[],attachment:initial.doc,revision:initial.revision,page:Number(initial.p)-1,
   pinned:initial.pages?.split(',').slice(0,8).map(n=>Number(n)-1),
   selection:initial.length?{offset:Number(initial.start),length:Number(initial.length)}:null}}
 }),[past,B]=useState([]),[show,Y]=useState(false)
 const lastChapter=useRef([4,0]),scroll=useRef(),input=useRef(),attachment=useRef(),store=useDocuments()
 const current=courses[course],title=current.chapters[chapter],key=course+'-'+chapter
 const chat=history[key]??{lesson:key==='0-4',messages:[],draft:''}
 const attached=store.docs.find(d=>d.id===chat.attachment)
 const selectedPage=attached?.pages[chat.page]
 const {level,style}=prefs
 const format=chat.attachment?3:level===2?1:0
 function update(k,v){V({...prefs,[k]:v})}
 function patch(data){S(old=>({...old,[key]:{...(old[key]??chat),...data}}))}
 useEffect(()=>{
  function change(){P(route());R(null);Y(false)}
  function esc(e){if(e.key==='Escape'){J(false);R(null);Y(false)}}
  window.addEventListener('popstate',change);window.addEventListener('keydown',esc)
  return ()=>{window.removeEventListener('popstate',change);window.removeEventListener('keydown',esc)}
 },[])
 function go(to){
  J(false)
  if(to!==page)window.history.pushState(null,'',(location.protocol==='file:'?'#':'')+'/'+to)
  P(to);R(null);Y(false)
 }
 function select(c,h){lastChapter.current[c]=h;C(c);H(h);go('')}
 function open(doc,i,term=""){R(previous=>({doc,start:i,term,request:(previous?.request??0)+1}))}
 function reset(replacement={lesson:false,messages:[],draft:'',once:null,attachment:null,revision:null,page:null,pinned:null,selection:null}){
  J(false)
  if(chat.lesson||chat.messages.length||chat.draft)B(old=>[{course,chapter,chat},...old])
  patch(replacement);Y(false)
 }
 const last=chat.messages.at(-1)?.q||(chat.lesson?question:'')
 async function send(deep=false){
  const q=chat.draft.trim()||(deep?last:'')
  if(!q||pending||editing)return
  const docs=store.docs.filter(d=>d.course===course)
  const previous=chat.messages.at(-1)
  const follow=previous?.docId&&!chat.attachment&&((deep&&!chat.draft.trim())||/^(那|这里|这一步|继续|再解释|上面)/.test(q))
  const source=sourceFor(docs,follow?{...chat,deep,attachment:previous.docId,page:previous.i}:{...chat,deep},q)
  const expected=follow?previous.revision:chat.attachment?chat.revision:null
  if((follow||chat.attachment)&&!source.d){
   E('资料已移除或所选页没有可提取文本，请检查页码与解析状态')
   return
  }
  if(expected&&documentVersion(source.d)!==expected){
   E('引用已失效，请重新选择资料或新建对话')
   return
  }
  const model=deep?prefs.advanced:prefs.normal
  const message={id:crypto.randomUUID(),format,q,deep,style,level,model:model||(prefs.live?'后端默认':'deepseek-chat'),docId:source.d?.id,i:source.i,repeat:deep&&!chat.draft.trim(),step:chat.messages.filter(m=>m.style===2&&!m.deep).length,live:prefs.live}
  const once=chat.once||(!chat.draft.trim()&&deep?chat.messages.at(-1)?.once:null)
  message.once=once
  const instruction=[buildInstruction(message),source.fragments.some(f=>docs.find(d=>d.id===f.docId)?.pages[f.page-1].corrected)?'部分片段为用户校对转录，请核对符号，不得声称已验证原始图像。':'',follow?'上一问：'+previous.q.slice(0,350)+'\n上一答：'+previous.content.slice(0,550):'',once?'':preferences(course),'若有冲突，单次要求优先于课程偏好，课程偏好优先于全局偏好。'].filter(Boolean).join('\n')
  message.preferences=once||preferences(course)
  E('');Preview('')
  try{
   if(prefs.live)W(key)
   const history=chat.messages.filter(turn=>turn.live).slice(-6).flatMap(turn=>[
    {role:'user',content:(turn.once||turn.q).slice(0,4000)},
    {role:'assistant',content:turn.content.slice(0,4000)}
   ])
   const result=prefs.live?await requestAI({model,history,question:once||q,fragments:source.fragments,instruction,
    derivation:/推导|证明/.test(q)&&![1,2,4].includes(style)},text=>{
    const node=scroll.current
    const nearBottom=node&&node.scrollHeight-node.scrollTop-node.clientHeight<120
    Preview(text)
    if(nearBottom)requestAnimationFrame(()=>{if(scroll.current===node)node.scrollTop=node.scrollHeight})
   }):localAnswer(message,source)
   const references=resolveCitations(result,source,prefs.live)
   const primary=references[0]
   Object.assign(message,{content:result.answer,basis:result.basis,retried:result.retried,references,
    covered:new Set(references.filter(ref=>ref.quote).map(ref=>ref.docId)).size,docId:primary?.docId,i:primary?primary.page-1:undefined,revision:primary?.revision})
   remember(message)
   patch({draft:'',once:null,attachment:null,revision:null,page:null,pinned:null,selection:null,messages:[...chat.messages,message]})
   requestAnimationFrame(()=>{if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight})
  }catch(e){E(e.message)}finally{W('');Preview('')}
 }
 function formula(){
  const node=input.current,from=node.selectionStart,to=node.selectionEnd
  patch({once:null,draft:chat.draft.slice(0,from)+'$'+chat.draft.slice(from,to)+'$'+chat.draft.slice(to)})
  node.focus();requestAnimationFrame(()=>node.setSelectionRange(from+1,to+1))
 }
 return <div className={'app'+(prefs.dark?' dark':'')}>
 {page!=='knowledge'&&<header><button className="brand" onClick={()=>go('')}><Atom className="logo"/><strong>Physics Companion</strong></button>
 {!page&&<div className="crumb"><Choices label="当前课程" options={courses.map(c=>c.name)} value={course} set={i=>select(i,lastChapter.current[i])}/><ChevronRight/><Choices label="当前章节" options={current.chapters.map((t,i)=>'第 '+(i+1)+' 章 · '+t)} value={chapter} set={i=>select(course,i)}/></div>}
 <span className="grow"/>
 {!page&&<button className="railToggle" onClick={()=>toggleRail(!rail)}>关联</button>}
 {page?<button onClick={()=>go('')}><ArrowLeft/>返回学习</button>:<><button title="对话历史" onClick={()=>Y(!show)}><History/></button><button disabled={!!pending} title="新对话" onClick={()=>reset()}><SquarePen/></button></>}
 {page!=='knowledge'&&<a className="link libraryLink" target="_blank" rel="noopener" href={url('knowledge',{course,chapter})}><Books/>知识库</a>}
 <button title="用户设置" onClick={()=>go(page==='settings'?'':'settings')}><Settings/></button></header>}
 <main className={rail?'withContext':''}>
 {show&&<aside className="history"><h3>对话历史</h3>{past.map((a,i)=><button key={i} onClick={()=>{
 const k=a.course+'-'+a.chapter,old=history[k]??{lesson:k==='0-4',draft:'',messages:[]}
 B([{course:a.course,chapter:a.chapter,chat:old},...past.filter((_,n)=>n!==i)])
 S({...history,[k]:a.chat});select(a.course,a.chapter)
 }}>{courses[a.course].chapters[a.chapter]} · {a.chat.messages.at(-1)?.q||a.chat.draft||question}</button>)}
 {Object.keys({'0-4':true,...history}).map(k=>{const [c,h]=k.split('-').map(Number);return <button key={k} onClick={()=>select(c,h)}>{courses[c].name} · {courses[c].chapters[h]}</button>})}</aside>}
 {page==='settings'&&<Preferences prefs={prefs} update={update}/>}
 {page==='knowledge'&&<Library go={go} course={course} chapter={chapter} store={store} open={open} study={select}/>}
 {!page&&<Outline {...{course,chapter,select,history,chat,docs:store.docs,format}}/>}
 <section className="workspace" hidden={!!page}>
 <article ref={scroll}><div className="inner">
 {chat.lesson?<Lesson open={open}/>:<h3><Atom className="avatar"/>AI Tutor · {title}</h3>}
 {chat.messages.map((m,i)=>{
 return <React.Fragment key={i}>{!m.repeat&&<div className="bubble"><Rich>{m.q}</Rich></div>}
 <h3 id={'reply-'+i}><Atom className="avatar"/>{m.deep?'✦ 深度分析':'AI Tutor'}<span className="note">{m.live?'在线':'本地模拟'} · {m.model||'未配置'} · {levels[m.level]}{!m.deep&&m.style?' · '+modes[m.style]:''}</span></h3>
 <div className="note">{m.basis}{m.covered>0?' · 已核对 '+m.covered+' 份资料的引文':''}{m.retried?' · 已重新核对':''}</div>
 {m.once&&<details className="note"><summary>本次提示词</summary>{m.once}</details>}
 <Rich>{m.content}</Rich>
 {m.references.map((ref,index)=>{
  const doc=currentSource(store.docs,ref)
  if(!doc)return <p className="note" key={index}>引用已失效 · 文档已更新或删除</p>
  return <div key={index} className="evidence">
   {ref.quote?<blockquote><b>{doc.pages[ref.page-1].corrected?'校对文本':doc.pages[ref.page-1].ocr?'OCR 转录 · 待核对':'讲义原文'}</b>　{ref.quote}</blockquote>:<div className="note">相关检索结果 · 未逐字引用</div>}
   <Citation doc={doc} i={ref.page-1} open={open} term={ref.quote}/>
   <details className="note"><summary>核对原始片段</summary>
    <p>{ref.excerpt}</p><code>版本 {ref.revision} · 片段 {ref.fragmentId}</code>
   </details>
  </div>
 })}
 </React.Fragment>})}
 {pending===key&&preview&&<div className="streamPreview"><p className="note">AI Tutor · 正在生成，待核对</p><Rich>{preview}</Rich></div>}
 </div></article>
 <footer className="inner"><div className="composer">
 {chat.attachment&&<button onClick={()=>patch({attachment:null,revision:null,page:null,pinned:null,selection:null})}>{attached?.name||'材料已移除'}{chat.pinned?.length>1?' · 第 '+chat.pinned.map(n=>n+1).join('、')+' 页':Number.isInteger(chat.page)&&selectedPage?' · '+locate(attached,chat.page):''}<X/></button>}
 {chat.selection&&selectedPage&&documentVersion(attached)===chat.revision&&<details open><summary>已选片段</summary><div className="chosenText">{(selectedPage.raw??selectedPage.text).slice(chat.selection.offset,chat.selection.offset+chat.selection.length)}</div></details>}
 {(store.busy||chat.attachment||store.status.startsWith('解析失败'))&&<div className="note">{store.status}</div>}
 {error&&<div role="alert">{error}</div>}
 {pending&&<div role="status">正在等待模型回答…</div>}
 {editing&&<Editor question={chat.draft.trim()||last} course={course} prefs={prefs} close={()=>J(false)} apply={once=>{patch({once,draft:chat.draft.trim()||last});J(false)}}/>}
 {chat.once&&!editing&&<button className="note" title={chat.once} onClick={()=>patch({once:null})}>已应用单次要求 · 修改问题将重置 <X/></button>}
 <textarea disabled={!!pending||editing} ref={input} rows="2" value={chat.draft} onChange={e=>patch({draft:e.target.value,once:null})} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}} placeholder="继续提问，或输入你的推导…"/>
 <div className="actions">
 <button title="添加附件至本章个人笔记" disabled={store.busy} onClick={()=>attachment.current.click()}><Paperclip/></button>
 <input ref={attachment} type="file" hidden accept=".pdf,.docx,.md,.markdown,.txt" onChange={async e=>{const file=e.target.files[0];e.target.value='';if(file){const doc=await store.add(file,course,chapter,'用户个人笔记');if(doc)patch({attachment:doc.id,revision:doc.revision,page:null,pinned:null,selection:null})}}}/>
 <button disabled={editing||!!pending} title="插入 LaTeX 公式" onClick={formula}><Sigma/></button>
 <div className="levels">{levels.map((v,n)=><button key={v} aria-pressed={n===level} title={['基础概念与分步解释','简明回答与关键推导','完整推导、条件与极限'][n]} onClick={()=>update('level',n)}>{v}</button>)}</div>
 <span className="grow"/>
 <button className="revise" disabled={!!pending||(!last&&!chat.draft.trim())} onClick={()=>J(!editing)}>提示词修正</button>
 <button className="deep" disabled={editing||!!pending||!last&&!chat.draft.trim()} title={'使用 '+prefs.advanced+' 分析输入或上一问'} onClick={()=>send(true)}>✦ 深度分析</button>
 <button className="send" disabled={editing||!!pending} title="发送" onClick={()=>send()}><ArrowUp/></button></div></div>
 <small>{prefs.live?'在线 AI · 可能发送匹配摘录':'本地检索 · 未连接 AI'} · {modes[style]} · Shift + Enter 换行</small></footer>
 </section>
 {!page&&<Context {...{chat,docs:store.docs,format,course}}/>}
 {reader&&!store.docs.includes(reader.doc)&&<aside><button onClick={()=>R(null)}>关闭</button>引用已失效 · 文档已更新或删除</aside>}
 {reader&&store.docs.includes(reader.doc)&&<Reader key={reader.doc.id+':'+reader.request} {...reader} close={()=>R(null)}/>}
 </main></div>
}
