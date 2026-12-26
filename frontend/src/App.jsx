import {relevantGap,teachingHint} from './obstacles'
import {PromptRow,PhysicsReview,focusInstruction,visionImage} from './PhysicsTools'
import {bookmark,lectureAt,studyContext,validReading} from './lecture'
import {learningPlan,recordTurn,studyIndex} from './adaptive'
import LearningRecords from './LearningRecords'
import {questionContext} from './contextBuilder'
import {allowed,bindService,choose,consent} from './access'
import {ConfirmRemoval,SortMenu} from './Manage'
import {clearUsage,readUsage,sorted,useEvent,savedSort,saveSort} from './usage'
import {SourceQuote} from './SourceQuote'
import Construction,{notebooks} from './Construction'
import {Backups,useSchedule} from './Backups'
import React,{useEffect,useRef,useState} from 'react'
import {Library as Books,ArrowUp,Settings,Paperclip,Sigma,History,SquarePen,ArrowLeft,X} from 'lucide-react'
import 'katex/dist/katex.min.css'
import './style.css'
import license from '../../LICENSE?raw'
import notices from '../../THIRD_PARTY_NOTICES.txt?raw'
import {courses,modes,levels,question} from './data'
import {Editor,PromptSettings,preferences} from './Prompts'
import {quotePosition,currentSource,resolveCitations,buildInstruction,localAnswer,requestAI} from './tutor'
import {Context,remember,saved,save} from './Context'
import {url,params,documentVersion} from './search'
import {locate,recognizeAttachment} from './documents'
import {Library,useDocuments} from './Library'
import Reader,{Citation} from './Reader'
import {Rich,formulas} from './Rich'

function NetworkPage({params,history,docs,open,ask}){
 const records=new Map(Object.values(notebooks()).map(record=>[record.id,record]))
 for(const chat of Object.values(history)){
  for(const item of chat.messages){
   if(item.construction)records.set(item.id,{id:item.id,question:item.q,data:item.construction,refs:item.references})
  }
 }
 const record=records.get(params.id)
 if(!record)return <article className="networkPage"><div className="inner">
  <h1>知识谱</h1>
  {params.id&&<p>当前浏览器找不到这个专题。</p>}
  {records.size?[...records.values()].reverse().map(item=><p key={item.id}>
   <a className="link" href={url('knowledge-network',{id:item.id})}>{item.data.topic}</a></p>):
   <p>在 Tutor 中使用「显化推导」，生成的专题会显示在这里。</p>}
 </div></article>
 const {data,refs}=record
 const rawPath=Number(params.path),rawStep=Number(params.step)
 const path=Number.isInteger(rawPath)&&data.paths[rawPath]?rawPath:data.recommended-1
 const step=Number.isInteger(rawStep)&&data.paths[path].steps[rawStep]?rawStep:undefined
 return <article className="networkPage"><div className="inner">
  <a className="link" href={url("knowledge-network")}>所有专题</a>
  <Construction ask={ask} recordId={params.id} question={record.question} data={data} refs={refs} docs={docs} open={open} networkPage initialPath={path} initialStep={step}/>
 </div></article>
}

function route(){
 const loc=globalThis.location
 const path=loc?.protocol==='file:'?loc.hash.slice(1).split("?")[0]:loc?.pathname
 return ['/knowledge','/settings','/knowledge-network'].includes(path)?path.slice(1):''
}
const defaults={normal:'',advanced:'deepseek-flash',level:1,style:0,dark:false}
function Preferences({prefs,update,store,warning,network,grant}){
 const [checking,check]=useState(false)
 const [result,show]=useState('')
 async function diagnose(){
  check(true)
  try{
   const res=await fetch('/api/check-connection',{method:'POST',headers:{...consent('check'),'X-Physics-Client':'workspace'},signal:AbortSignal.timeout(30000)})
   const data=await res.json()
   show(data.connected?'连接成功 · 后端默认模型已响应':data.detail||'请检查模型配置')
  }catch{show('连接失败或超时，请检查本地服务与网络')}
  finally{check(false)}
 }
 return <article><div className="inner preferences">
 <h1>用户设置</h1>
 <h2>在线服务</h2>
 {network.configured?<p>DeepSeek · {network.host} · {network.model}（后端默认）</p>:
 <p role="status">{network.loading?'正在检查本机配置':network.detail}</p>}
 {location.protocol!=='file:'&&<details open={!network.configured&&!network.loading}><summary>配置自己的 API Key</summary>
 <p>在安装目录用文本编辑器打开 .env（没有时复制 .env.example），填写 DEEPSEEK_API_KEY，保存后重启本地服务并刷新。请勿把密钥发到对话中。无需密钥也能导入、检索和备份。</p></details>}
 <p className="note">以下两项分别授权，保存在此浏览器。请先核对上方接收地址。模型服务可能收费，已发送的请求无法撤回。</p>
 <label>在线 Tutor<input type="checkbox" checked={prefs.live} disabled={!network.configured} onChange={e=>grant('tutor',e.target.checked)}/></label>
 <p className="note">发送问题、近期对话、学习线索、偏好、选中内容、相关推导、讲义片段及图片识别文本。选段分析和讲解会参考同一讲义的关联片段和一条匹配的跨会话误区。提示词优化、推理与引用复核也可能产生费用。</p>
 <label>AI 辅助分类与复核<input type="checkbox" checked={allowed('classify')} disabled={!network.configured} onChange={e=>grant('classify',e.target.checked)}/></label>
 <p className="note">导入时发送标题、最多 20 个章节标题及 12 段各至多 420 字符的摘录。短材料可能覆盖全文。不会发送文件或页面图片。关闭后仅本地分类。</p>
 {network.configured&&<details><summary>模型与连接诊断</summary>
 <p>模型选择仅在当前标签页生效。普通回答关闭思考模式，深度分析开启。地址和密钥仅由后端配置。</p>
 {Object.entries({normal:'普通模型',advanced:'深度分析模型'}).map(([key,label])=><label key={key}>{label}<input placeholder={network.model} value={prefs[key]} onChange={e=>update(key,e.target.value)}/></label>)}
 <p>单次测试会向上述服务发送固定短句“Reply OK”，可能计费，不含个人资料。</p>
 <button disabled={checking} onClick={diagnose}>{checking?'测试中…':'发送测试请求'}</button> <span role="status">{result}</span></details>}
 <details><summary>可选视觉转录 · 每次单独确认</summary><p>在 .env 填写 VISION_BASE_URL（HTTPS，含所需的 /v1）、VISION_MODEL、VISION_API_KEY，重启服务。在知识库校对 PDF 或添加图片后使用。仅发送当前页或所选图片，接收方须支持 Chat Completions 图片输入。</p></details>
 <hr/><h2>学习偏好</h2>
 <label>学习强度<Choices options={levels} value={prefs.level} set={n=>update('level',n)}/></label>
 <label>教学方式<Choices options={modes} value={prefs.style} set={n=>update('style',n)}/></label>
 <label>外观<Choices options={['浅色','深色']} value={Number(prefs.dark)} set={n=>update('dark',!!n)}/></label>
 <hr/><PromptSettings/><Backups refresh={store.refresh} warning={warning}/><hr/><h2>用量统计</h2>
 <table><thead><tr>{['模型名称','输入 Token','输出 Token','调用次数','估算费用'].map(t=><th key={t}>{t}</th>)}</tr></thead>
 <tbody>{[...new Set([prefs.normal,prefs.advanced])].map(m=><tr key={m}><td>{m||'未设置'}</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>)}</tbody></table>
 <details><summary>Physics Companion 0.11.0 · 开源许可与第三方声明</summary>
 <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{license+'\n'+notices}</pre></details>
 </div></article>
}
function Choices({options,value,set,label}){
 return <select aria-label={label} value={value} onChange={e=>set(+e.target.value)}>{options.map((v,i)=><option value={i} key={v}>{v}</option>)}</select>
}
export default function App(){
 const [analysisCache]=useState(()=>new Map())
 const backupWarning=useSchedule()
 const [rail,toggleRail]=useState(false)
 const [page,P]=useState(route),[reader,R]=useState(null),[choices,V]=useState(()=>({...defaults,dark:saved('appearance',null)==='dark'}))
 const [initial]=useState(params)
 const c=courses[+initial.course]?+initial.course:0
 const h=courses[c].chapters[+initial.chapter]?+initial.chapter:c?0:4
 const [notebook,Notebook]=useState(null)
 const [network,N]=useState({loading:true})
 const [,refresh]=useState(0)
 const prefs={...choices,live:!!network.configured&&allowed('tutor')}
 useEffect(()=>{if(!prefs.live)analysisCache.clear()},[prefs.live])
 const [first,First]=useState(()=>{try{return !window.localStorage.getItem('pc-welcome-v1')}catch{return false}})
 function welcome(settings){
  First(false)
  try{window.localStorage.setItem('pc-welcome-v1','seen')}catch{}
  if(settings)go('settings')
 }
 function grant(purpose,on){
  try{choose(purpose,on);refresh(v=>v+1)}
  catch{window.alert('浏览器未能保存设置，请检查站点存储权限。')}
 }
 useEffect(()=>{
  function sync(){refresh(v=>v+1)}
  window.addEventListener('storage',sync)
  return ()=>window.removeEventListener('storage',sync)
 },[])
 const [editTurn,EditTurn]=useState(false)
 const [image,Image]=useState(null)
 async function transcribe(file,online=false){
  const previous=online?image:{name:file.name,file,text:''}
  const set=patch=>Image(current=>current?.file===file?{...previous,...patch,busy:false}:current)
  Image({...previous,busy:true,online})
  E('')
  try{
   const text=online?await visionImage(()=>recognizeAttachment(file,true),AbortSignal.timeout(120000),'所选图片'):await recognizeAttachment(file)
   set(text?{text,online,notice:''}:{})
  }catch(e){set({notice:e.message})}
 }
 const [draftQuestion,DraftQuestion]=useState('')
 const abort=useRef(null)
 useEffect(()=>{
  if(location.protocol==='file:'){N({detail:'离线文件 · 在线功能请用 Windows 本地版'});return}
  const controller=new AbortController()
  fetch('/api/status',{signal:controller.signal}).then(r=>{
   if(!r.ok)throw Error()
   return r.json()
  }).then(data=>{if(!controller.signal.aborted){bindService(data);N(data)}}).catch(()=>{if(!controller.signal.aborted)N({detail:'本地服务未连接，请启动 start-ai.cmd'})})
  return ()=>controller.abort()
 },[])
 const [conversation,Conversation]=useState(()=>c+'-'+h+':'+crypto.randomUUID())
 const [editing,J]=useState(false)
 const [preview,Preview]=useState('')
 const [pending,W]=useState(''),[error,E]=useState('')
 const [course,C]=useState(c),[chapter,H]=useState(h),[history,S]=useState(()=>{
  const previous=saved('conversations',{})
  if(!initial.doc||page==='knowledge')return previous
  const prior=saved('questions',[]).find(v=>v.id===initial.id)
  return {...previous,[conversation]:{lesson:false,draft:prior?.q||(initial.id==='sample'?question:''),messages:[],attachment:initial.doc,revision:initial.revision,page:Number(initial.p)-1,
   hit:initial.hit,pinned:initial.pages?.split(',').slice(0,8).map(n=>Number(n)-1),
   selection:initial.length?{offset:Number(initial.start),length:Number(initial.length)}:null}}
 }),[past,Past]=useState(()=>saved('past',[])),[show,Y]=useState(false)
 const [chatSort,ChatSort]=useState(()=>savedSort('conversations')),[marked,Mark]=useState([]),[removal,Removal]=useState(null),[historyStatus,HistoryStatus]=useState('')
 const reading=useRef(),focus=useRef(),scroll=useRef(),input=useRef(),attachment=useRef(),store=useDocuments()
 const [recentPage,RecentPage]=useState(()=>saved('reading',null))
 const [view,View]=useState(null)
 const launch=useRef(null)
 function track(loc){
  const point=bookmark(loc)
  save('reading',point)
  RecentPage(point)
  View({...loc,key})
  reading.current={...loc,key}
 }
 const key=conversation
 const chat=history[key]??{messages:[],draft:''}
 const home=!chat.messages.length&&!pending
 const latest=chat.messages.at(-1)
 const committed=useRef(saved('conversations',{}))
 useEffect(()=>{
  const changes=Object.fromEntries(Object.entries(history).filter(([id,value])=>committed.current[id]!==value))
  if(!Object.keys(changes).length)return
  const persisted=saved('conversations',{})
  for(const id of Object.keys(changes)){
   if(Object.hasOwn(committed.current,id)&&!Object.hasOwn(persisted,id))delete changes[id]
  }
  const ok=save('conversations',{...persisted,...changes})
  if(ok)committed.current=history
  else E('浏览器存储空间不足，本次对话仍可在当前页面查看')
 },[history])
 const attached=store.docs.find(d=>d.id===chat.attachment)
 const selectedPage=attached?.pages[chat.page]
 const {level,style}=prefs
 const format=chat.attachment?3:level===2?1:0
 function update(k,v){
  if(k==='dark')save('appearance',v?'dark':'light')
  V({...choices,[k]:v})
 }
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
 function select(c,h,id=c+'-'+h){if(abort.current)return;useEvent('conversations',id,'open');Conversation(id);C(c);H(h);Image(null);EditTurn(false);E('');go('')}
 function open(doc,i,term="",position=0){useEvent('documents',doc.id,'open',doc.createdAt||doc.file?.lastModified);R(previous=>({doc,start:i,term,position,request:(previous?.request??0)+1}))}
 function reset(replacement={lesson:false,messages:[],draft:'',once:null,attachment:null,hit:null,revision:null,page:null,pinned:null,selection:null}){
  J(false)
  Image(null);E('');toggleRail(false);EditTurn(false)
  const next=course+'-'+chapter+':'+crypto.randomUUID()
  S(old=>({...old,[next]:replacement}))
  Conversation(next);Y(false)
 }
 const entries=[
  ...Object.entries(history).filter(([,value])=>value.messages.length).map(([id,value])=>{
   const [c,h]=id.split(':')[0].split('-').map(Number)
   return {id,name:value.messages.at(-1).q,chat:value,course:c,chapter:h,added:value.createdAt}
  }),
  ...past.map((value,i)=>({...value,id:'past:'+i,name:value.chat.messages.at(-1)?.q||value.chat.draft||'旧对话',legacy:i}))
 ]
 useEffect(()=>{
  function sync(e){
   if(e.key==='pc-reading')RecentPage(saved('reading',null))
   else if(e.key==='pc-conversations'){
    const current=saved('conversations',{})
    committed.current=current
    S(current)
    if(!current[key]&&history[key]){
     abort.current?.abort()
     Conversation(course+'-'+chapter+':'+crypto.randomUUID())
     Image(null);EditTurn(false);J(false)
    }
   }else if(e.key==='pc-past')Past(saved('past',[]))
  }
  window.addEventListener('storage',sync)
  return ()=>window.removeEventListener('storage',sync)
 },[key,history,course,chapter])
 function deleteConversations(){
  if(!removal||pending)return
  if(removal.all&&removal.stage===1){Removal({...removal,stage:2});return}
  const ids=new Set(removal.items.filter(item=>item.legacy==null).map(item=>item.id))
  const removedLegacy=new Set(removal.items.filter(item=>item.legacy!=null).map(item=>item.legacy))
  const previous=saved('conversations',{}),previousPast=saved('past',[])
  const next={...previous}
  if(removedLegacy.size&&JSON.stringify(previousPast)!==JSON.stringify(past)){
   Past(previousPast);Removal(null);Mark([]);HistoryStatus('旧历史已变动，请重新选择');return
  }
  const remainingPast=previousPast.filter((_,index)=>!removedLegacy.has(index))
  const removedTurns=new Set(removal.items.flatMap(item=>item.chat.messages.map(turn=>turn.id)))
  ids.forEach(id=>delete next[id])
  for(const retained of [...Object.values(next),...remainingPast.map(item=>item.chat)]){
   for(const turn of retained.messages)removedTurns.delete(turn.id)
  }
  if(!save('conversations',next)||!save('past',remainingPast)){
   save('conversations',previous);save('past',previousPast)
   HistoryStatus('删除失败，浏览器存储不可用');Removal(null);return
  }
  save('questions',saved('questions',[]).filter(item=>!removedTurns.has(item.id)))
  clearUsage('conversations',removal.items.map(item=>item.id))
  committed.current=next
  S(next);Past(remainingPast)
  if(ids.has(key)){
   Conversation(course+'-'+chapter+':'+crypto.randomUUID())
   Image(null);EditTurn(false);J(false);E('')
  }
  Mark([]);Removal(null);HistoryStatus('已删除所选对话，个人推导已保留。')
 }
 const readerLoc=view?.key===key&&view.attachment===reader?.doc.id?view:null
 const activePage=validReading(store.docs,recentPage)
 const resume=home&&activePage&&(!initial.course||activePage.course===course&&activePage.chapter===chapter)?recentPage:null
 const currentRead=reading.current?.key===key?reading.current:null
 const locator=chat.attachment?{...chat,page:chat.page??0}:currentRead||latest?.location||resume
 const allowSuggestions=store.ready&&!pending&&!image&&!editing&&!editTurn&&!chat.draft&&!chat.once&&!error&&
  !reader&&!page&&!latest?.construction&&(!latest?.learning||latest.learning.done)
 const promptRow=loc=><PromptRow cache={analysisCache} model={prefs.normal} docs={store.docs} locator={loc} history={history} course={course} chapter={chapter}
  latest={loc&&loc!==latest?.location?null:latest} live={prefs.live} ask={askSuggestion}/>
 const last=latest?.q||''
 function askStep(step,position){
  Notebook(null)
  if(page)go('')
  send(false,step.question||'为什么这一步可以这样处理？'+step.goal,false,false,position)
 }
 function reviewGap(item){
  const c=courses[item.course]?item.course:course
  const h=courses[c].chapters[item.chapter]?item.chapter:0
  const next=c+'-'+h+':'+crypto.randomUUID()
  const q='针对「'+item.gap+'」出一道新的纠错题，先让我判断并说明理由。'
  launch.current={key:next,q,review:item}
  S(old=>({...old,[next]:{draft:q,messages:[]}}))
  select(c,h,next)
 }
 function askSuggestion(q,lecture){
  if(abort.current||!store.ready)return
  if(lecture&&!validReading(store.docs,lecture.target))return
  if(page==='knowledge'||reader||lecture&&home&&(lecture.course!==course||lecture.courseChapter!==chapter)){
   // An explicit click is the only trigger. Never auto-submit a persisted draft or a URL.
   const next=lecture.course+'-'+lecture.courseChapter+':'+crypto.randomUUID()
   launch.current={key:next,q}
   S(old=>({...old,[next]:{draft:q,messages:[],...lecture.target}}))
   select(lecture.course,lecture.courseChapter,next)
   return
  }
  send(false,q,false,false,null,lecture?.target)
 }
 useEffect(()=>{
  if(launch.current?.key!==key)return
  const {q,review}=launch.current
  launch.current=null
  send(false,q,false,false,null,null,review)
 },[key])
 async function send(deep=false,explicit='',retry=false,construction=false,position,suggested,review){
  const q=explicit||chat.draft.trim()||(deep?last:'')
  if(!store.ready){E("正在载入本地讲义，请稍后发送");return}
  if(!q||abort.current||editing||image?.busy)return
  if(image&&!image.text.trim()){E('请先填写图片转录、使用视觉识别或移除图片');return}
  if(construction&&!prefs.live){E('构建专题需要连接在线 AI');return}
  const docs=store.docs
  const turns=retry||editTurn&&!explicit?chat.messages.slice(0,-1):chat.messages
  const previous=turns.at(-1)
  const active=position?{...position,explicit:true}:focus.current?.key===key&&turns.some(t=>t.id===focus.current.recordId&&t.construction===focus.current.data)?focus.current:null
  const turnId=crypto.randomUUID()
  const location=suggested||(retry&&!chat.attachment?latest?.location:null)
  const pinned=location||chat.attachment&&chat
  const selectedLecture=lectureAt(docs,pinned)
  const plan=prefs.live&&!construction&&!position&&!(deep&&!chat.draft.trim())?
   learningPlan(q,turns,history,selectedLecture?.course??course,style,turnId,selectedLecture,review):null
  const learningGoal=plan&&[plan.continuing&&plan.goal,plan.focus,plan.question].filter(Boolean).join(' ')
  const reuse=plan?.continuing||!!(plan&&/这一章|本章|这道题|这段|这一段|这个公式|当前|这份讲义/.test(q))||!!(construction&&previous?.q===q)
  const context=questionContext(docs,{...chat,...location,reading:plan?.reviewOf&&!selectedLecture?null:currentRead||resume,course,chapter,level,messages:turns,deep,construction,reuse,learningGoal,teaching:!!plan&&!plan.domain,repeat:deep&&!chat.draft.trim()},q,active)
  const {source,follow}=context
  const expected=pinned?.revision
  if(context.invalid&&(chat.attachment||location)){E('定位已失效，请重新选择资料');return}
  if(pinned&&!source.d){
   E('资料已移除或所选页没有可提取文本，请检查页码与解析状态')
   return
  }
  if(pinned&&expected&&source.d&&documentVersion(source.d)!==expected){
   E('引用已失效，请重新选择资料或新建对话')
   return
  }
  const lecture=selectedLecture||lectureAt(docs,context.location)
  const profile=lecture&&studyIndex(history).get(lecture.scope)
  const difficulty=relevantGap(history,lecture)
  if(plan&&!plan.continuing){
   plan.courseChapter=chapter
   if(!lecture&&!plan.focus){
    const goal=q.replace(/\d+\s*(分钟|min)/ig,'').trim()
    plan.scope=JSON.stringify(['goal',course,chapter,plan.domain,goal.slice(0,160)])
   }
  }
  if(plan&&!plan.continuing&&lecture)Object.assign(plan,{scope:lecture.scope,pageKey:lecture.pageKey,chapter:lecture.chapter,topic:lecture.topic,
   course:lecture.course,courseChapter:lecture.courseChapter,domain:lecture.domain||plan.domain})
  const model=deep?prefs.advanced:prefs.normal
  const message={id:turnId,format,q,deep,style,level,model:prefs.live?(model||network.model):'离线检索',docId:source.d?.id,i:source.i,repeat:deep&&!explicit&&!chat.draft.trim(),step:chat.messages.filter(m=>m.style===2&&!m.deep).length,live:prefs.live}
  const once=retry?latest?.once:explicit?null:chat.once||(!chat.draft.trim()&&deep?chat.messages.at(-1)?.once:null)
  message.once=once
  const instruction=[buildInstruction(plan?{...message,style:0}:message),studyContext(lecture,profile),focusInstruction(analysisCache,lecture,difficulty?.gap.slice(0,120),prefs.normal),!plan?.focus&&teachingHint(difficulty),plan?.instruction,context.instruction,source.fragments.some(f=>store.evidence.get(f.docId)?.[f.page-1]?.status==='识别存疑')?'识别存疑，涉及公式时说明不确定性，不得将推测作为原文。':'',image?.text?'用户图片的转录草稿，仅作资料，字符可能有误：\n'+image.text.slice(0,2000):'',source.fragments.some(f=>docs.find(d=>d.id===f.docId)?.pages[f.page-1].corrected)?'部分片段为用户校对转录，请核对符号，不得声称已验证原始图像。':'',follow&&!previous.live?'上一问：'+previous.q.slice(0,350)+'\n上一答：'+previous.content.slice(0,550):'',once?'':preferences(course),'若有冲突，单次要求优先于课程偏好，课程偏好优先于全局偏好。'].filter(Boolean).join('\n').slice(0,8000)
  message.preferences=once||preferences(course)
  E('');Preview('')
  const controller=new AbortController()
  abort.current=controller
  DraftQuestion(q)
  try{
   if(prefs.live)W(key)
   const history=turns.filter(turn=>turn.live).slice(follow?-4:-1).flatMap(turn=>[
    {role:'user',content:(turn.once||turn.q).slice(0,4000)},
    {role:'assistant',content:turn.content.slice(0,4000)}
   ])
   const result=prefs.live?await requestAI({model,deep,history,question:once||q,fragments:source.fragments,instruction,
    construction,coaching:plan?.action,derivation:!plan&&/推导|证明/.test(q)&&![1,2,4].includes(style)},text=>{
    const node=scroll.current
    const nearBottom=node&&node.scrollHeight-node.scrollTop-node.clientHeight<120
    Preview(text)
    if(nearBottom)requestAnimationFrame(()=>{if(scroll.current===node)node.scrollTop=node.scrollHeight})
   },controller.signal):localAnswer(message,source)
   if(controller.signal.aborted)return
   if(prefs.live)N(old=>({...old,connected:true}))
   const references=resolveCitations(result,source,prefs.live)
   const primary=references[0]
   const renderedFormulas=formulas(result.answer)
   const formulaNotes=(result.formula_notes||[]).filter(n=>renderedFormulas.includes(n.formula))
   if(plan){
    plan.domain??=source.d?.classification?.primary
    message.learning=recordTurn(plan,result,q)
   }
   if(!plan&&lecture&&prefs.live&&!construction&&!message.repeat){
    message.learning={session:turnId,action:'study',mode:'问答',goal:q.slice(0,350),course:lecture.course,
     courseChapter:lecture.courseChapter,domain:lecture.domain,topic:lecture.topic,chapter:lecture.chapter,
     scope:lecture.scope,pageKey:lecture.pageKey,at:Date.now(),remaining:0,done:true}
   }
   Object.assign(message,{location:context.location,stepLocation:context.stepLocation,construction:result.construction,constructionNotice:result.construction_notice,citationReview:result.citation_review?.map(item=>({...item,docName:docs.find(doc=>doc.id===item.docId)?.name})),formulaNotes,content:result.answer,suggestions:plan?[]:result.suggestions,checks:result.checks,basis:prefs.live&&!references.some(r=>r.quote)?'无讲义依据 · 模型知识':result.basis,retried:result.retried,references,
    covered:new Set(references.filter(ref=>ref.quote).map(ref=>ref.docId)).size,docId:primary?.docId,i:primary?primary.page-1:undefined,revision:primary?.revision})
   if(message.construction||!follow&&!position)focus.current=null
   reading.current=null
   remember(message)
   useEvent('conversations',key,'turn',chat.createdAt)
   for(const id of new Set(references.filter(ref=>ref.quote).map(ref=>ref.docId))){
    useEvent('documents',id,'cite',docs.find(doc=>doc.id===id)?.createdAt)
   }
   patch({createdAt:chat.createdAt||Date.now(),draft:'',once:null,attachment:null,hit:null,revision:null,page:null,pinned:null,selection:null,messages:[...turns,message]})
   Image(null);EditTurn(false)
   requestAnimationFrame(()=>{if(message.construction)Array.from(scroll.current?.querySelectorAll('.construction')||[]).at(-1)?.scrollIntoView?.({block:'start'})
    else if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight})
  }catch(e){
   if(!controller.signal.aborted&&prefs.live&&/无法连接|连接中断|密钥|认证|本地 AI 服务/.test(e.message))N(old=>({...old,connected:false,detail:e.message}))
   E(controller.signal.aborted?'已停止生成':e.message)
  }finally{abort.current=null;W('');Preview('');DraftQuestion('')}
 }
 function formula(){
  const node=input.current,from=node.selectionStart,to=node.selectionEnd
  patch({once:null,draft:chat.draft.slice(0,from)+'$'+chat.draft.slice(from,to)+'$'+chat.draft.slice(to)})
  node.focus();requestAnimationFrame(()=>node.setSelectionRange(from+1,to+1))
 }
 return <div className={'app'+(prefs.dark?' dark':'')}>
 {page!=='knowledge'&&<header><button className="brand" onClick={()=>go('')}><WaveMark className="logo"/><strong>Physics Companion</strong></button>
 <span className="grow"/>
 {!page&&!home&&<button title="学习辅助" aria-expanded={rail} onClick={()=>toggleRail(!rail)}>学习辅助</button>}
 {page?<button onClick={()=>go('')}><ArrowLeft/>返回学习</button>:<><button title="对话历史" onClick={()=>{if(!show){const latestSaved=saved('conversations',{});S(old=>({...old,...latestSaved,[key]:old[key]??latestSaved[key]??chat}))}Y(!show)}}><History/></button><button disabled={!!pending||home&&!chat.draft} title="新对话" onClick={()=>reset()}><SquarePen/></button></>}
 {page!=='knowledge'&&<a className="link libraryLink" target="_blank" rel="noopener" href={url('knowledge',{course,chapter})}><Books/>知识库</a>}
 <button title="用户设置" onClick={()=>go(page==='settings'?'':'settings')}><Settings/></button></header>}
 <main className={rail?'withContext':''}>
 {removal&&<ConfirmRemoval key={removal.stage} title={removal.all?(removal.stage===2?'再次确认清空历史':'清空历史'):'删除对话'}
  names={removal.items.map(item=>item.name)} detail="仅删除选中的对话和问题记录。已经保存的个人推导可从历史入口继续打开。"
  confirmLabel={removal.all?(removal.stage===1?'继续确认':'确认清空'):'确认删除'}
  onClose={()=>Removal(null)} onConfirm={deleteConversations} busy={!!pending}/>}
 {show&&<aside className="history"><h3>对话历史</h3>
 <LearningRecords review={prefs.live&&!editing?reviewGap:null} history={history} change={S} busy={!!pending}/>
 <a className="link" href={url("knowledge-network")} target="_blank" rel="noopener">知识谱 ↗</a>
 {Object.entries(notebooks()).map(([id,record])=><button key={id} onClick={()=>{Notebook(record);Y(false)}}>
  我的推导 · {record.data.topic} · {record.data.paths[record.pathIndex].title}</button>)}<div className="row wrap">
  <SortMenu value={chatSort} onChange={value=>{ChatSort(value);saveSort("conversations",value)}} label="对话排序"/>
  <button disabled={!!pending||!marked.length} onClick={()=>Removal({items:entries.filter(item=>marked.includes(item.id)),stage:1})}>删除所选</button>
  <button disabled={!!pending||!entries.length} onClick={()=>Removal({items:entries,all:true,stage:1})}>清空历史</button>
 </div>
 <p role="status">{historyStatus}</p>
 {sorted(entries,readUsage().conversations,chatSort).map(item=><div className="historyRow" key={item.id}>
  <input type="checkbox" aria-label={'选择 '+item.name} checked={marked.includes(item.id)}
   onChange={e=>Mark(old=>e.target.checked?[...old,item.id]:old.filter(id=>id!==item.id))}/>
  <button disabled={!!pending} onClick={()=>{
   if(item.legacy!=null){
    const id=item.course+'-'+item.chapter+':past-'+item.legacy
    if(!history[id])S(old=>({...old,[id]:item.chat}))
    select(item.course,item.chapter,id)
   }else select(item.course,item.chapter,item.id)
  }}>{item.name}</button>
  <button disabled={!!pending} aria-label={'删除对话 '+item.name} onClick={()=>Removal({items:[item],stage:1})}>删除</button>
 </div>)}</aside>}
 {page==='settings'&&<Preferences network={network} grant={grant} store={store} warning={backupWarning} prefs={prefs} update={update}/>}
 {page==='knowledge-network'&&<NetworkPage ask={pending?null:askStep} params={params()} history={history} docs={store.docs} open={open}/>}
 {page==='knowledge'&&store.ready&&<Library go={go} course={course} chapter={chapter} store={store} onReading={track}>
  {(doc,i)=>!pending&&view?.key===key&&view.attachment===doc.id&&view.page===i&&promptRow(view)}
 </Library>}
 <section className={home?"workspace home":"workspace conversation"} hidden={!!page}>
 <article ref={scroll} hidden={home}><div className="inner">
 {chat.messages.map((m,i)=>{
 return <React.Fragment key={i}>{!m.construction&&!m.repeat&&<div className="bubble"><Rich>{m.q}</Rich></div>}
 {!m.construction&&<>
 <h3 id={'reply-'+i}><WaveMark className="avatar"/>{m.deep?(m.live?'✦ 深度分析':'本地深入阅读'):'AI Tutor'}<span className="note">{m.live?'在线':'本地'} · {m.model||'未配置'} · {levels[m.level]}{!m.learning&&!m.deep&&m.style?' · '+modes[m.style]:''}</span></h3>
 <div className="note">{m.basis}{m.covered>0?' · 已核对 '+m.covered+' 份资料的引文':''}{m.retried?' · 已重新核对':''}</div>
 {m.once&&<details className="note"><summary>本次提示词</summary>{m.once}</details>}
 <div className="tutorAnswer"><Rich tutor sources={m.references.map(ref=>{
  const doc=ref.quote&&currentSource(store.docs,ref)
  return {anchor:ref.anchor,label:doc&&doc.name+' · '+locate(doc,ref.page-1)}
 })} onSource={n=>{
  const ref=m.references[n],doc=currentSource(store.docs,ref)
  if(doc)open(doc,ref.page-1,ref.quote,quotePosition(ref))
 }}>{m.content}</Rich></div></>}
 {!!m.citationReview?.length&&<details className="note citationReview">
  <summary>{m.citationReview.some(item=>item.status==='已移除')?'部分论述缺乏可核对出处 · 已移除未通过引文':'引文已自动复核修复'}</summary>
  {m.citationReview.map(item=>{
   const doc=store.docs.find(d=>d.id===item.docId&&documentVersion(d)===item.revision)
   return <div className="row wrap" key={item.index}>
    <span>引文 {item.index} · {item.status} · {item.reason}{item.page?' · 第 '+item.page+' 页':''}</span>
    {doc?<button onClick={()=>open(doc,item.page-1)}>{doc.name} ↗</button>:item.docId?<span>{item.docName||'对应资料'}已失效</span>:null}
   </div>
  })}
 </details>}
 {m.constructionNotice&&<p className="note" role="status">{m.constructionNotice}</p>}
 {m.construction&&<Construction key={m.id} question={m.q} recordId={m.id} data={m.construction} refs={m.references}
  docs={store.docs} open={open} onFocus={position=>{reading.current=null;focus.current={...position,key}}} ask={pending?null:askStep}/>}
 {m.live&&prefs.live&&m.content&&<PhysicsReview key={"review-"+m.id} message={m} docs={store.docs} model={prefs.advanced||prefs.normal}/>}
 {m.checks?.length>0&&<details className="note mathChecks">
  <summary>数学检查 · {m.checks.some(c=>c.status==='存在不一致')?'存在不一致':m.checks.every(c=>c.status==='无法自动验证')?'无法自动验证':m.checks.length+' 项'}</summary>
  {m.checks.map((check,n)=><p key={n}><strong>{check.kind} · {check.status}</strong><br/><code>{check.expression}</code><br/>{check.detail}</p>)}
  只针对所列式子和已知条件，不保证整个物理论证成立。
 </details>}
 {m.construction&&<details className="note"><summary>回答摘要</summary><Rich tutor>{m.content}</Rich></details>}
 {!!m.references.length&&<details className="note"><summary>查看来源 · {m.references.length}</summary>
 {m.references.map((ref,index)=>{
  const doc=currentSource(store.docs,ref)
  if(!doc)return <p className="note" key={index}>引用已失效 · 文档已更新或删除</p>
  return <div key={index} className="evidence">
   {ref.quote?<SourceQuote doc={doc} index={ref.page-1} quote={ref.quote} open={open}/>:<div className="note">相关检索结果 · 未逐字引用</div>}
   <Citation doc={doc} i={ref.page-1} open={open} term={ref.quote} position={quotePosition(ref)}/>
   <details className="note"><summary>核对原始片段</summary>
    <div className="sourceQuoteText">{ref.excerpt}</div></details>
  </div>
 })}
 </details>}
 </React.Fragment>})}
 {pending===key&&<div className="bubble"><Rich>{draftQuestion}</Rich></div>}
 {pending===key&&preview&&<div className="streamPreview"><p className="note">AI Tutor · 正在生成，待核对</p><Rich streaming>{preview}</Rich></div>}
 </div></article>
 <footer className="inner">
 {home&&<div className="welcome"><WaveMark aria-hidden="true"/><h1>Physics Companion</h1><p>今天想弄懂哪个物理问题？</p>
 {first&&<div className="firstUse"><p>先到知识库打开示例或导入讲义。资料保存在此浏览器，换设备前请导出 ZIP。</p>
 <button onClick={()=>welcome(false)}>开始使用</button>
 {location.protocol!=='file:'&&<button onClick={()=>welcome(true)}>配置在线 AI</button>}</div>}</div>}
 {!home&&!pending&&latest&&<div className="turnActions">
 <button onClick={()=>{EditTurn(true);patch({draft:last,once:null});input.current.focus()}}>修改上一问</button>
 <button onClick={()=>send(latest.deep,last,true,!!latest.construction)}>重新回答</button>
 {!latest.construction&&prefs.live&&<button onClick={()=>send(false,last,false,true)}>显化推导</button>}
 <button onClick={async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(latest.content);b.textContent='已复制'}catch{b.textContent='复制失败'}}}>复制回答</button>
 </div>}
 {allowSuggestions&&promptRow(locator)}
 <div className="composer">
 {image&&<div className="note visionDraft">
  {image.name} · {image.busy?(image.online?'在线转录中':'本机识别中'):image.notice||'请核对图片转录'}
  <button disabled={image.busy||pending} onClick={()=>Image(null)}>移除图片</button>
  {!image.busy&&<>
   <button disabled={!!pending} onClick={()=>transcribe(image.file,true)}>视觉转录图片 · 在线</button>
   <textarea disabled={!!pending} aria-label="图片转录" value={image.text} onChange={e=>Image({...image,text:e.target.value})}/>
   {image.text.length>2000&&<p>仅取前 2000 字，请保留需要提问的部分。</p>}
   <details><summary>公式预览</summary><Rich>{image.text}</Rich></details>
  </>}
 </div>}
 {chat.attachment&&<button onClick={()=>patch({attachment:null,hit:null,revision:null,page:null,pinned:null,selection:null})}>{attached?.name||'材料已移除'}{chat.pinned?.length>1?' · 第 '+chat.pinned.map(n=>n+1).join('、')+' 页':Number.isInteger(chat.page)&&selectedPage?' · '+locate(attached,chat.page):''}<X/></button>}
 {chat.selection&&selectedPage&&documentVersion(attached)===chat.revision&&<details open><summary>已选片段</summary><div className="chosenText">{(selectedPage.raw??selectedPage.text).slice(chat.selection.offset,chat.selection.offset+chat.selection.length)}</div></details>}
 {(store.busy||chat.attachment||store.status.startsWith('解析失败'))&&<div className="note">{store.status}</div>}
 {error&&<div role="alert">{error}</div>}
 {pending&&<div role="status">正在等待模型回答…</div>}
 {editing&&<Editor question={chat.draft.trim()||last} course={course} prefs={prefs} close={()=>J(false)} apply={once=>{patch({once,draft:chat.draft.trim()||last});J(false)}}/>}
{editTurn&&<button onClick={()=>{EditTurn(false);patch({draft:""})}}>取消修改上一问</button>}
 {chat.once&&!editing&&<button className="note" title={chat.once} onClick={()=>patch({once:null})}>已应用单次要求 · 修改问题将重置 <X/></button>}
 <textarea disabled={!!pending||editing} ref={input} rows="2" value={chat.draft} onChange={e=>patch({draft:e.target.value,once:null})} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}} aria-label="物理问题" placeholder={home?"输入物理问题，或粘贴 LaTeX…":"继续提问…"}/>
 <div className="actions">
 <button title="添加图片或文件" disabled={store.busy||!!pending||image?.busy} onClick={()=>attachment.current.click()}><Paperclip/></button>
 <input ref={attachment} type="file" hidden accept=".pdf,.docx,.md,.markdown,.txt,image/png,image/jpeg,image/webp" onChange={async e=>{const file=e.target.files[0];e.target.value='';if(file?.type.startsWith('image/')){
   await transcribe(file)
   return
  }if(file){Image(null);const doc=await store.add(file,course,chapter,'用户个人笔记');if(doc)patch({attachment:doc.id,revision:doc.revision,page:null,pinned:null,selection:null})}}}/>
 <button disabled={editing||!!pending} title="插入 LaTeX 公式" onClick={formula}><Sigma/></button>
 {!home&&<div className="levels">{levels.map((v,n)=><button key={v} aria-pressed={n===level} title={['基础概念与分步解释','沿讲义顺序完整推导','严谨论证、条件与理论联系'][n]} onClick={()=>update('level',n)}>{v}</button>)}</div>}
 <span className="grow"/>
 {!home&&<button className="revise" disabled={!!pending||(!last&&!chat.draft.trim())} onClick={()=>J(!editing)}>提示词修正</button>}
 {home&&prefs.live&&<button disabled={!chat.draft.trim()} title="按定义、数学步骤和结论展开" onClick={()=>send(false,'',false,true)}>显化推导</button>}
 {!home&&<button className="deep"  disabled={editing||!!pending||!last&&!chat.draft.trim()} title={prefs.live?'使用 '+prefs.advanced+' 分析输入或上一问':'展开本地资料'} onClick={()=>send(true)}>{prefs.live?'✦ 深度分析':'展开资料'}</button>}
 {pending?<button onClick={()=>abort.current?.abort()}>停止生成</button>:<button className="send" disabled={editing||!!pending} aria-label="发送问题" title="发送" onClick={()=>send()}><ArrowUp/></button>}</div></div>
 <small className="connection">{prefs.live?(network.loading?'正在检查本地服务':network.configured?(network.connected?'DeepSeek 在线':'DeepSeek 已配置')+' · 发送时使用匹配摘录':network.detail):network.detail&&location.protocol==='file:'?network.detail:allowed('classify')?'本地检索 · 在线分类已开启':'离线检索'} · Shift + Enter 换行</small></footer>
 </section>
 {!page&&rail&&latest&&!reader&&<Context ask={pending?null:formula=>{toggleRail(false);send(false,'上面公式 $'+formula+'$ 的来源和适用条件是什么？')}} chat={chat} docs={store.docs} open={open} close={()=>toggleRail(false)}/>}
 {notebook&&!page&&<aside className="constructionNotebook">
  <button onClick={()=>Notebook(null)}>关闭个人推导</button>
  <Construction key={notebook.id+':'+notebook.pathIndex} recordId={notebook.id} question={notebook.question}
   data={{...notebook.data,recommended:notebook.pathIndex+1}} refs={notebook.refs} docs={store.docs} open={open}
   ask={pending?null:askStep}/>
 </aside>}
 {reader&&!store.docs.includes(reader.doc)&&<aside><button onClick={()=>R(null)}>关闭</button>引用已失效 · 文档已更新或删除</aside>}
 {reader&&store.docs.includes(reader.doc)&&<Reader key={reader.doc.id+':'+reader.request} {...reader} onReading={track} close={()=>R(null)}>
  {!pending&&readerLoc&&promptRow(readerLoc)}
 </Reader>}
 </main></div>
}

function WaveMark(props){
 return <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.45" strokeLinecap="round" {...props}><path d="M3 25C10 25 12 6 23 6Q29 6 33 11M3 32C13 32 15 12 25 12Q32 12 37 19M7 38C17 38 19 18 28 18C35 18 37 26 45 26M14 42C23 41 25 25 30 25C35 25 37 33 43 33M23 43C27 41 29 33 32 33Q34 33 38 39"/></svg>
}
