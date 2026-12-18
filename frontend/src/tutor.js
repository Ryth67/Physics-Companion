import {consent} from './access'
import {concepts,documentVersion} from './search'
import {demo,modes} from './data'
export const formats=['简洁解答','深入理解','习题推导','讲义学习']
const rules=['给出原理、关键推导和结论，避免扩展。','说明原理、数学依据、适用条件及概念联系。','区分已知量、求解目标、定律、推导和结果检查。','优先解释指定资料的原文和推论，说明缺少的依据。']
export function resolveCitations(result,source,live){
 const references=result.citations??[]
 if(!Array.isArray(references))throw Error('引用格式错误')
 const checked=references.map(({fragmentId,quote,anchor})=>{
  const fragment=source.fragments.find(f=>f.fragmentId===fragmentId)
  if(!fragment||typeof quote!=='string'||!quote.trim()||!fragment.excerpt.includes(quote))
   throw Error('引用与本次提供的片段不符')
  return {...fragment,quote,...(typeof anchor==='string'&&anchor.trim()&&result.answer?.includes(anchor)?{anchor}:{})}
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
 if(!page||documentVersion(doc)!==ref.revision&&!doc.ocrAncestors?.includes(ref.revision))return null
 const raw=page.raw??page.text
 if(raw.slice(ref.offset,ref.offset+ref.excerpt.length)!==ref.excerpt)return null
 return doc
}

export {sourceFor} from './contextBuilder'

export function quotePosition(ref){
 const index=ref.quote?ref.excerpt.indexOf(ref.quote):-1
 return index<0?undefined:ref.offset+index
}

const strategies=[
 'Beginner：从讲义中的现象和基本定义入手，先说明符号与直觉，再拆开最难的变换。用一个简单情形检验理解，避免跳步和引入高阶工具。',
 'Standard：沿讲义原有顺序，从定义与假设逐步推出目标式。写全关键中间式，每步交代所用定律，最后说明物理意义。',
 'Expert：保持讲义路线，明确变量域、边界条件、近似阶次和必要的数学前提，论证关键操作的合法性，检查极限或反例并指出理论联系。'
]
export function buildInstruction({format,style,level,deep}){
 return [format===0&&deep?'多路径分析':formats[format],format===0&&deep?'':rules[format],modes[style],
 deep?'深度分析：先完成讲义主证明，再在确有独立方法时给出第二条推导路径，比较二者的假设、等价条件与跨理论联系。逐项检查符号、量纲和极限。':strategies[level],
 ['','只提引导性问题，不揭示答案。','只提供下一层提示。','完整作答。','先给训练题，等待用户作答。'][style]].join(' ')
}
export async function requestAI(payload, onPreview,signal){
 const grant=consent('tutor')
 let res
 try {
  res=await fetch('/api/tutor',{
   method:'POST',signal,
   headers:{...grant,'Content-Type':'application/json','X-Physics-Client':'workspace'},
   body:JSON.stringify({...payload,model:payload.model?.trim()||undefined,stream:!!onPreview})
  })
 } catch (error) {
  if(signal?.aborted)throw error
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
   try{packet=await reader.read()}catch(error){if(signal?.aborted)throw error;throw Error('连接中断，请重试')}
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
  const core=p.formula&&excerpt.includes(p.formula)?'$$'+p.formula+'$$':''
  const facts=[p.steps,p.meaning,p.condition].filter(t=>t&&excerpt.includes(t))
  if(core||facts.length){
   const body=level===0&&!deep?[p.meaning&&excerpt.includes(p.meaning)?p.meaning:excerpt.slice(0,180),core]:[core,...facts]
   if(level===2||deep)body.push('**自检**　逐项核对符号定义、适用条件和量纲。')
   if(deep){
    const other=src.fragments?.find(f=>f.docId!==d.id)
    if(other)body.push('**对照阅读**　可从相关资料检查是否采用相同假设。')
   }
   return {answer:body.filter(Boolean).join('\n\n'),quote:excerpt.slice(0,550),basis:'资料摘录'}
  }
  return {answer:excerpt.slice(0,280),quote:excerpt.slice(0,280),basis:'资料摘录'}
 }
 if(style&&!deep&&i===1&&style!==4)return {answer:demo(level,style,false,step),basis:'本地教学示例'}
 if(style===4&&!deep)return {answer:p.exercise,basis:'讲义练习'}
 if((style===1||style===2)&&!deep)return {answer:style===1?p.exercise:'提示 · '+p.condition,basis:'讲义提示'}
 if(format===3&&!deep&&level===1)return {quote:p.text,answer:[p.steps,p.meaning,p.condition].join(' '),basis:'讲义解读'}
 const math=['F=-kx','ma=-kx\\quad\\Rightarrow\\quad a=-\\frac{k}{m}x','\\omega^2=k/m\\quad\\Rightarrow\\quad T=2\\pi\\sqrt{m/k}'][i]
 const proof=['在弹性限度内，形变量与力的大小成正比。取向右为正，弹簧施力方向与形变方向相反。','水平方向只有弹簧力。将胡克定律代入牛顿第二定律，两边除以质量。','将 $m\\ddot x=-kx$ 与 $\\ddot x+\\omega^2x=0$ 对照，再用 $T=2\\pi/\\omega$。'][i]
 const check=['当位移为负，力为正。','在平衡位置，加速度为零，速度大小达到最大值。','质量变为四倍时，周期变为两倍。'][i]
 const parts=[]
 if(format===2)parts.push('**已知与目标**　'+['由位移 $x$ 和劲度系数 $k$ 求回复力。','由 $m,k,x$ 求加速度。','由 $m,k$ 求周期。'][i])
 if(level===0)parts.push('把平衡位置看成零点。$x$ 表示偏移，$m$ 是质量，$k$ 表示弹簧的软硬程度。')
 parts.push(proof,'$$'+math+'$$',p.text)
 if(format===1||level===2||deep)parts.push('**适用条件**　'+p.condition+' '+p.meaning)
 if(format===2||deep||level===2)parts.push('**检验**　'+check)
 if(deep){
  parts.push('**拓展 · 能量路径**','$$U(x)=\\frac12 kx^2,\\qquad F=-\\frac{dU}{dx}=-kx$$',
   '势能在平衡点的曲率为 $k$，故小振动的角频率为 $\\sqrt{k/m}$。同样的线性方程也出现于理想 LC 电路，其中 $1/(LC)$ 对应 $k/m$。')
  if(i===1)parts.push(demo(level,0,true,step))
 }
 return {answer:parts.join('\n\n'),quote:excerpt.includes(p.text)?p.text:'',basis:'示例讲义推导'}
}
