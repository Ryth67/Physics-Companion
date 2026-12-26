import {neighborhood} from './focus'
import {concepts,retrieve,prerequisites,documentVersion,norm} from './search'
import {chunksFor} from './chunks'
import {courses} from './data'

const fingerprint=text=>text.normalize('NFC').replace(/\s+/g,'')
const weight=hit=>hit.score*(hit.p.corrected?1.25:hit.p.quality==='识别存疑'?0.4:hit.p.ocr?0.8:1)

export function sourceFor(docs,chat,q){
 const empty={fragments:[]}
 const pinned=docs.find(d=>d.id===chat.attachment)
 if(chat.attachment&&(!pinned||chat.revision&&chat.revision!==documentVersion(pinned)))return empty
 const selected=chat.pinned?.length?chat.pinned:Number.isInteger(chat.page)?[chat.page]:[]
 const complex=chat.deep||chat.construction||chat.cross||selected.length>1||q.length>60||/推导|证明|比较|联系|边界|联立|跨页|对比|derive|prove|compare/i.test(q)
 const limit=complex?8:4
 const strategy=chat.deep?'deep':chat.level===0?'basic':chat.level===2?'rigor':'lecture'
 const eligible=docs.filter(d=>!d.src||d===pinned||!pinned)
 const priority=h=>weight(h)*(h.d===pinned?1.25:h.d.course===chat.course&&!chat.cross?(h.d.chapter===chat.chapter?1.16:1.08):1)
 function rank(text){
  const all=retrieve(eligible,text,{allChunks:true}).filter(h=>h.score>1&&h.p.text.trim())
  return (all.some(h=>!h.d.src)?all.filter(h=>!h.d.src||h.d===pinned):all).sort((a,b)=>Number(b.exact)-Number(a.exact)||priority(b)-priority(a))
 }
 const ranked=rank(q)
 // Collect each explicit technical phrase separately so the most frequent term
 // cannot consume the entire context budget.
 const phrases=complex?(q.match(/[A-Za-z]+(?:[ ’'-]+[A-Za-z]+){1,4}/g)||[]).slice(0,3):[]
 const technical=phrases.flatMap(phrase=>rank(phrase).filter(h=>h.exact&&h.score>20).slice(0,10))
 const strength=h=>weight(h)+Math.min(40,(h.chunk?.excerpt.match(/[∇∂=⇒]/g)||[]).length*5)
 technical.sort((a,b)=>strength(b)-strength(a))
 const chosen=[],seen=new Set()
 function include(d,chunk,reason){
  if(!chunk||chosen.length>=limit)return
  const key=fingerprint(chunk.excerpt)
  if(!key||seen.has(key)||chosen.some(c=>fingerprint(c.fragment.excerpt).includes(key)))return
  seen.add(key)
  const p=d.pages[chunk.i]
  chosen.push({d,chunk,fragment:{
   docId:d.id,revision:documentVersion(d),page:chunk.i+1,offset:chunk.offset,fragmentId:chunk.fragmentId,
   excerpt:chunk.excerpt,chapter:String(chunk.chapter||courses[d.course]?.chapters[d.chapter]||'').slice(0,160),
   kind:d.type||'',reason,origin:p.corrected?'校对文本':p.ocr?'OCR 待核对':'原文'
  }})
 }
 function pageChunk(d,i){
  if(d===pinned&&chat.hit&&i===chat.page){
   const hit=chunksFor(d).find(c=>c.fragmentId===chat.hit&&c.i===i)
   if(hit)return hit
  }
  return ranked.find(h=>h.d===d&&h.i===i)?.chunk||chunksFor(d).find(c=>c.i===i)
 }
 if(pinned){
  const indices=selected.length?selected:[ranked.find(h=>h.d===pinned)?.i??pinned.pages.findIndex(p=>p.text.trim())]
  if(indices.length>8)return empty
  for(const i of indices){
   const p=pinned.pages[i]
   if(!p?.text.trim())return empty
   if(chat.selection&&i===indices[0]){
    const {offset,length}=chat.selection,raw=p.raw??p.text
    if(!Number.isInteger(offset)||offset<0||!Number.isInteger(length)||length<1||length>550||offset+length>raw.length)return empty
    include(pinned,{i,offset,excerpt:raw.slice(offset,offset+length),
     fragmentId:[pinned.id,documentVersion(pinned),i+1,offset,length,'selection'].join(':')},'选段')
   }else include(pinned,pageChunk(pinned,i),'指定页')
  }
  if(!chosen.length)return empty
  if(chat.selection){
   const i=indices[0],{offset,length}=chat.selection
   const page=pinned.pages[i]
   const {before,after}=neighborhood(page.raw??page.text,chat.selection)
   for(const [excerpt,start,reason] of [[before,offset-before.length,'选段前文'],[after,offset+length,'选段后文']]){
    include(pinned,{i,offset:start,excerpt,fragmentId:[pinned.id,documentVersion(pinned),i+1,start,excerpt.length,'near'].join(':')},reason)
   }
  }
 }
 function add(hit,why){
  if(!hit||chosen.length>=limit)return
  const {d,i,chunk,adjacent}=hit
  if(chat.selection&&d===pinned&&i===selected[0]&&chunk&&chunk.offset<=chat.selection.offset&&chunk.offset+chunk.excerpt.length>chat.selection.offset)return
  include(d,chunk||pageChunk(d,i),why)
  if(adjacent!=null)include(d,pageChunk(d,adjacent),'跨页续文')
 }
 // Keep the teaching sequence local. Preserve the explicit fragment as S1.
 if(pinned&&chosen.length&&!chat.cross){
  const chunks=chunksFor(pinned)
  const anchor=chosen[0].chunk
  const n=chunks.findIndex(c=>c.i===anchor.i&&c.offset<=anchor.offset&&c.offset+c.excerpt.length>anchor.offset)
  if(n>=0){
   const window=chunks.slice(Math.max(0,n-3),n+3).filter(c=>Math.abs(c.i-anchor.i)<=1&&c!==chunks[n]&&
    !/^(参考文献|目录|references|contents)/i.test(c.excerpt.trim()))
   const before=window.filter(c=>c.ordinal<chunks[n].ordinal)
   const definition=before.findLast(c=>/定义|记为|设|称为|表示|令|define/i.test(c.excerpt))
   const condition=window.find(c=>/条件|假设|近似|当且仅当|忽略|限制|成立|provided/i.test(c.excerpt))
   if(strategy==='basic')include(pinned,definition,'讲义定义')
   if(strategy==='rigor'||strategy==='deep')include(pinned,condition,'讲义条件')
   if(complex||chat.continuation||chat.selection){
    include(pinned,before.at(-1),'讲义前文')
    if(strategy!=='basic'&&chosen.length<limit-1)include(pinned,window.find(c=>c.ordinal>chunks[n].ordinal),'讲义后续')
   }
  }
 }
 const candidates=ranked.filter(h=>weight(h)>=Math.min(16,weight(ranked[0])*.4))
 add(technical[0]||candidates[0],'直接匹配')
 for(const phrase of phrases){
  const key=norm(phrase)
  if(!chosen.some(c=>norm(c.fragment.excerpt).includes(key)))add(technical.find(h=>norm(h.term)===key),'问题子项')
 }
 if(!chosen.length)return empty
 for(const hit of [...technical,...candidates]){
  if(!chosen.some(a=>a.d===hit.d))add(hit,'联合资料')
  if(chosen.length>=Math.ceil(limit/2))break
 }
 if(complex){
  for(const d of new Set(chosen.map(c=>c.d))){
   if(chosen.length>=5)break
   const related=technical.find(h=>h.d===d&&!chosen.some(c=>c.d===d&&c.chunk.i===h.i))
   if(related)add(related,'相关定理')
  }
  for(const term of prerequisites(q).slice(0,2)){
   const other=rank(term).find(h=>!chosen.some(c=>c.fragment.fragmentId===h.chunk?.fragmentId))
   if(other)add(other,'前置知识')
  }
 }
 const seeds=chosen.slice(0,2)
 for(const hit of candidates){
  if(chosen.length>=limit-(complex?2:1))break
  add(hit,'相关片段')
 }
 for(const {d,chunk} of seeds){
  const chunks=chunksFor(d)
  const n=chunks.findIndex(c=>c.i===chunk.i&&c.offset<=chunk.offset&&c.offset+c.excerpt.length>chunk.offset)
  if(n<0)continue
  for(const k of [n+1,n-1]){
   const c=chunks[k]
   if(!c||Math.abs(c.i-chunk.i)>1)continue
   if(c.i!==chunk.i&&(/^(recommended books|references|bibliography|contents|参考文献|目录)/i.test(c.excerpt.trim())))continue
   if(complex||c.i===chunk.i||/[,，：:＝=]$/.test(chunk.excerpt.trim()))include(d,c,'相邻上下文')
  }
 }
 for(const hit of candidates){
  if(chosen.length>=limit)break
  add(hit,'相关片段')
 }
 const fragments=chosen.map(c=>c.fragment)
 const {d,chunk:{i}}=chosen[0]
 return {d,i,p:d.pages[i],fragments,excerpt:fragments[0].excerpt}
}

const intents=[
 [/跨学科|跨课程|所有课程|全部课程|联系|共同点|关联/,'跨领域联系'],[/比较|区别|异同|对比/,'知识比较'],
 [/适用|成立条件|什么时候|近似条件/,'公式适用条件'],[/公式.*(来源|从哪|怎么来)|出处/,'公式来源'],
 [/计算|求出|数值|求解/,'计算题'],[/推导|证明|推演/,'数学推导'],[/为什么|原理|机制/,'物理原理']
]
function bind(context,ref){
 Object.assign(context,{attachment:ref.docId,page:ref.page-1,revision:ref.revision})
 if(ref.fragmentId?.endsWith(':selection'))context.selection={offset:ref.offset,length:ref.excerpt.length}
 else context.hit=ref.fragmentId
}
export function questionContext(docs,chat,q,focus){
 const previous=chat.messages?.at(-1)
 const intent=intents.find(([re])=>re.test(q))?.[1]||'概念解释'
 const cross=['跨领域联系','知识比较'].includes(intent)
 const relative=!cross&&/这一章|本章|这段|这一段|这一页|本页|沿用|接着|按讲义|老师|下一个|为何能|换一种|归一化方式|这里|这一步|这个|这条|这项|此式|该步骤|上式|前一步|这种|它的|上述|上面|刚才|这样|该式|此处|^(那|它|继续|再解释|为什么[？?]?$)/.test(q)
 const reading=!chat.attachment&&!focus?.explicit&&relative&&!/这一步|第\s*\d+\s*步/.test(q)&&chat.reading
 const follow=!chat.attachment&&!!previous&&(relative||chat.repeat||chat.reuse||focus?.explicit||/第\s*\d+\s*步/.test(q))
 const cursor=previous?.stepLocation
 const record=cursor&&chat.messages.find(t=>t.id===cursor.recordId&&t.construction)
 if(!focus&&record&&follow)focus={...cursor,data:record.construction,refs:record.references}
 const plan=focus?.data||previous?.construction
 const p=focus?.path??(plan?.recommended-1)
 const path=plan?.paths?.[p]
 const number=q.match(/第\s*(\d+)\s*步/)
 const i=number?Number(number[1])-1:focus?.index??(path?.steps.length-1)
 const step=!reading&&!chat.attachment&&(relative||number||chat.learningGoal&&cursor||focus?.explicit||focus&&/^(为何|为什么|怎么|如何|依据|适用条件)/.test(q)&&q.length<18&&!cross&&!concepts(q).length)&&path?.steps[i]
 const context={...chat,cross,continuation:follow}
 let detail='',query=[chat.learningGoal,q].filter(Boolean).join(' ')
 if(reading){
  Object.assign(context,{attachment:reading.attachment,revision:reading.revision,page:reading.page,fraction:reading.fraction,selection:reading.selection})
 }else if(step){
  const adjacent=(path.relations||[]).filter(r=>r.start===i+1||r.end===i+1).slice(0,3)
  detail=JSON.stringify({专题:plan.topic,路径:path.title,步骤:i+1,目标:step.goal,公式:step.formula,
   操作:step.operation,依据:step.basis,条件:step.conditions,上一步:path.steps[i-1]?.formula,结论:path.steps.at(-1).formula,
   关联:adjacent.map(r=>[path.steps[r.start-1]?.formula,r.kind,path.steps[r.end-1]?.formula,r.basis])}).slice(0,1900)
  query=[plan.topic,step.goal,step.formula,q].join(' ')
  const ref=(focus?.refs||previous?.references)?.[step.citations?.[0]-1]
  if(ref)bind(context,ref)
  else if(previous?.location&&(!focus||focus.recordId===previous.id||focus.recordId===cursor?.recordId))Object.assign(context,previous.location)
 }else if(follow){
  if(!chat.learningGoal)query=previous.q.slice(0,180)+' '+q
  if(previous.location)Object.assign(context,previous.location)
  else if(previous.references?.[0])bind(context,previous.references[0])
  else if(previous.docId)Object.assign(context,{attachment:previous.docId,page:previous.i,revision:previous.revision})
 }
 const invalid=!!context.attachment&&!docs.some(d=>d.id===context.attachment&&(!context.revision||documentVersion(d)===context.revision)&&
  (!context.hit||chunksFor(d).some(c=>c.i===context.page&&c.fragmentId===context.hit)))
 const source=invalid||number&&plan&&!step?{fragments:[]}:sourceFor(docs,context,query)
 const location=source.d&&context.attachment?{attachment:source.d.id,revision:documentVersion(source.d),page:context.page,
  selection:context.selection,fraction:context.fraction,pinned:context.pinned,hit:context.hit}:undefined
 const stepLocation=step?{recordId:focus?.recordId||previous?.id,path:p,index:i}:undefined
 const subject=courses[chat.course]
 const chapter=chat.chapter
 const topics=concepts(q).slice(0,3)
 const domain=source.d?.classification?.primary
 const section=source.d?.classification?.headings?.findLast(h=>h.page<=source.i+1)?.title||source.d?.classification?.chapter
 const className=domain&&domain!=='其他'?[domain,section].filter(Boolean).join(' / '):
  section||(context.attachment&&!source.d?.src?source.p?.title:'')||subject?.name+' / '+subject?.chapters[chapter]
 const instruction=[step?'当前步骤追问':intent,subject&&!cross&&(chat.teaching||chat.attachment||follow||step||source.d?.course===chat.course&&source.d?.chapter===chapter)?'课程背景（仅供参考）：'+className:'',domain&&'资料领域：'+domain,topics.length?'相关术语（不代表等价）：'+topics.join('、'):'',
  detail&&'推导背景（不是讲义证据）：'+detail,invalid?'之前的定位失效，不得假设原页内容。':'',
  number&&plan&&!step?'指定步骤不存在，请澄清。':''].filter(Boolean).join('\n')
 return {source,follow,invalid,location,stepLocation,intent:step?'当前步骤追问':intent,instruction}
}
