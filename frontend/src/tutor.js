import {retrieve,concepts,documentVersion} from './search'
import {demo,levels,modes} from './data'
export const formats=['简洁解答','深入理解','习题推导','讲义学习']
const rules=['给出原理、关键推导和结论，避免扩展。','说明原理、数学依据、适用条件及概念联系。','区分已知量、求解目标、定律、推导和结果检查。','优先解释指定资料的原文和推论，说明缺少的依据。']
export function resolveCitations(result,source,live){
 const references=result.citations??[]
 if(!Array.isArray(references))throw Error('引用格式错误')
 const checked=references.map(({fragmentId,quote})=>{
  const fragment=source.fragments.find(f=>f.fragmentId===fragmentId)
  if(!fragment||typeof quote!=='string'||!quote.trim()||!fragment.excerpt.includes(quote))
   throw Error('引用与本次提供的片段不符')
  return {...fragment,quote}
 })
 if(checked.length)return checked
 if(live&&result.basis==='依据资料推导')throw Error('缺少可核对的原文引用')
 const first=source.fragments[0]
 if(!first)return []
 if(!live&&result.quote&&first.excerpt.includes(result.quote))return [{...first,quote:result.quote}]
 return [{...first,related:true}]
}

export function currentSource(docs,ref){
 const doc=docs.find(d=>d.id===ref.docId)
 const page=doc?.pages[ref.page-1]
 if(!page||documentVersion(doc)!==ref.revision)return null
 const raw=page.raw??page.text
 if(raw.slice(ref.offset,ref.offset+ref.excerpt.length)!==ref.excerpt)return null
 return doc
}

function fragmentFor(hit,budget){
 const {d,i,pos=0}=hit
 const page=d.pages[i]
 const raw=page.raw??page.text
 const start=Math.max(0,Math.min(raw.length-budget,pos-Math.floor(budget/3)))
 const excerpt=raw.slice(start,start+budget)
 const revision=documentVersion(d)
 return {docId:d.id,revision,page:i+1,offset:start,excerpt,
  fragmentId:[d.id,revision,i+1,start,excerpt.length].join(':')}
}

export function sourceFor(docs,chat,q){
 const empty={fragments:[]}
 const pinned=docs.find(d=>d.id===chat.attachment)
 if(chat.attachment&&!pinned)return empty
 const matches=retrieve(docs,q).filter(({score,p})=>score>1&&p.text.trim())
 const ranked=matches.some(hit=>!hit.d.src)?matches.filter(hit=>!hit.d.src):matches
 const chosen=[]
 function include(hit){
  if(!hit||chosen.length>=4||chosen.some(a=>a.d===hit.d&&a.i===hit.i))return
  chosen.push(hit)
  if(hit.adjacent!=null)include(ranked.find(a=>a.d===hit.d&&a.i===hit.adjacent))
 }
 if(pinned){
  const i=Number.isInteger(chat.page)?chat.page:ranked.find(a=>a.d===pinned)?.i??pinned.pages.findIndex(p=>p.text.trim())
  const page=pinned.pages[i]
  if(!page?.text.trim())return empty
  include(matches.find(a=>a.d===pinned&&a.i===i)||{d:pinned,i,p:page})
 }
 include(ranked[0])
 if(!chosen.length)return empty
 const {d,i,p}=chosen[0]
 const candidates=ranked.filter(hit=>hit.score>=Math.min(12,ranked[0].score*0.45))
 for(const hit of candidates)if(!chosen.some(a=>a.d===hit.d))include(hit)
 for(const hit of candidates)include(hit)
 let remaining=2200
 const fragments=chosen.map((hit,n)=>{
  const fragment=fragmentFor(hit,Math.floor(remaining/(chosen.length-n)))
  remaining-=fragment.excerpt.length
  return fragment
 })
 return {d,i,p,fragments,excerpt:fragments[0].excerpt}
}

export function buildInstruction({format,style,level,deep}){
 return [formats[format],rules[format],modes[style],levels[level],
 ['由直观图像出发，解释符号，拆小步骤。','直答且简短。','给出完整推导、极限和特殊情形。'][level],
 deep?'深入复核条件、推导和其他方法。':'',
 ['','只提引导性问题，不揭示答案。','只提供下一层提示。','完整作答。','先给训练题，等待用户作答。'][style]].join(' ')
}
export async function requestAI(payload, onPreview){
 let res
 try {
  res=await fetch('/api/tutor',{
   method:'POST',
   headers:{'Content-Type':'application/json','X-Physics-Client':'workspace'},
   body:JSON.stringify({...payload,model:payload.model?.trim()||undefined,stream:!!onPreview})
  })
 } catch {
  throw Error('无法连接本地 AI 服务，请确认 FastAPI 已启动')
 }
 const type=res.headers.get('content-type')||''
 if(type.includes('application/json')){
  const data=await res.json()
  if(!res.ok)throw Error(typeof data.detail==='string'?data.detail:'问题过长或模型配置无效')
  return data
 }
 if(!res.ok||!type.includes('application/x-ndjson')||!res.body)
  throw Error('请启动 start-ai.cmd 并使用本地 AI 服务地址')
 const reader=res.body.getReader()
 const decoder=new TextDecoder()
 let pending=''
 try{
  while(true){
   let packet
   try{packet=await reader.read()}catch{throw Error('连接中断，请重试')}
   if(packet.done)break
   pending+=decoder.decode(packet.value,{stream:true})
   const lines=pending.split('\n')
   pending=lines.pop()
   for(const line of lines){
    if(!line)continue
    const data=JSON.parse(line)
    if(data.type==='preview')onPreview?.(data.answer)
    if(data.type==='error')throw Error(data.detail)
    if(data.type==='result')return data
   }
  }
  throw Error('模型输出提前结束，请重试')
 }finally{
  await reader.cancel().catch(()=>{})
  reader.releaseLock()
 }
}
export function localAnswer({q,format,style,level,deep,step,preferences=''},src){
 const {d,p,excerpt,i}=src
 if(!d)return {answer:'没有找到可核对的原文。请补充题目条件、指定讲义或在设置中连接 AI。',basis:'本地检索'}
 if(/仅给前置|不要直接|暂不作答|只给提示/.test(preferences))return {answer:'先检查前置知识：'+(concepts(q+' '+p.text).join('、')||p.title)+'。列出已知量与未知量，再确定适用条件。',basis:'本地提示'}
 if(/完整推导|增加推导|中间步骤/.test(preferences))format=2
 if(/优先参考|讲义为主/.test(preferences)&&format===0)format=3
 if(!d.src){
  const notes=[p.formula?'相关公式 $'+p.formula+'$':'请根据原文核对已知条件。',p.meaning||p.condition,p.steps,p.condition][format]
  return {answer:notes||'当前只能定位原文。请连接 AI 进一步分析。',quote:excerpt.slice(0,280),basis:'资料摘录'}
 }
 if(style&&!deep&&i===1&&style!==4)return {answer:demo(level,style,false,step),basis:'本地教学示例'}
 if(style===4&&!deep)return {answer:p.exercise,basis:'讲义练习'}
 if((style===1||style===2)&&!deep)return {answer:style===1?p.exercise:'提示 · '+p.condition,basis:'讲义提示'}
 if(format===3&&!deep)return {quote:p.text,answer:[p.steps,p.meaning,p.condition].join(' '),basis:'讲义解读'}
 const math=['F=-kx','ma=-kx\\quad\\Rightarrow\\quad a=-\\frac{k}{m}x','\\omega^2=k/m\\quad\\Rightarrow\\quad T=2\\pi\\sqrt{m/k}'][i]
 const proof=['在弹性限度内，形变量与力的大小成正比。取向右为正，弹簧施力方向与形变方向相反。','水平方向只有弹簧力。将胡克定律代入牛顿第二定律，两边除以质量。','将 $m\\ddot x=-kx$ 与 $\\ddot x+\\omega^2x=0$ 对照，再用 $T=2\\pi/\\omega$。'][i]
 const check=['当位移为负，力为正。','在平衡位置，加速度为零，速度大小达到最大值。','质量变为四倍时，周期变为两倍。'][i]
 const parts=[]
 if(format===2)parts.push('**已知与目标**　'+['由位移 $x$ 和劲度系数 $k$ 求回复力。','由 $m,k,x$ 求加速度。','由 $m,k$ 求周期。'][i])
 if(level===0)parts.push('把平衡位置看成零点。$x$ 表示偏移，$m$ 是质量，$k$ 表示弹簧的软硬程度。')
 parts.push(proof,'$$'+math+'$$',p.text)
 if(format===1||level===2||deep)parts.push('**适用条件**　'+p.condition+' '+p.meaning)
 if(format===2||deep||level===2)parts.push('**检验**　'+check)
 if(deep&&i===1)parts.push(demo(level,0,true,step))
 return {answer:parts.join('\n\n'),basis:'示例讲义推导'}
}
