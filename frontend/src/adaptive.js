import {obstacles,relevantGap,teachingHint} from './obstacles.js'
import {fields} from './classification.js'

// A lesson only advances after a completed Tutor turn. Never infer mastery from time.
function budget(q){
 if(/一道|一题/.test(q))return 1
 const digits='零一二三四五六七八九'
 const raw=q.match(/(\d+|[一二三四五六七八九十]{1,3})\s*(?:分钟|min)/i)?.[1]
 if(!raw)return q.includes('半小时')?8:3
 const [tens,ones]=raw.split('十')
 const minutes=Number(raw)||(ones===undefined?digits.indexOf(raw):
  10*(tens?digits.indexOf(tens):1)+digits.indexOf(ones))
 return minutes?Math.min(8,Math.max(1,Math.ceil(minutes/3))):3
}

// Recompute from surviving turns so edits, restores and deletions take effect immediately.
export function studyIndex(history){
 const groups=new Map()
 const seen=new Set()
 const chats=Object.values(history)
 const turns=chats.flatMap(c=>c.messages.filter(m=>m.learning)).sort((a,b)=>a.learning.at-b.learning.at)
 for(const m of turns){
  const l=m.learning
  if(seen.has(m.id)&&m.id)continue
  seen.add(m.id)
  const key=l.scope||l.session
  if(!groups.has(key))groups.set(key,{status:'正在学习',successes:new Map(),errors:new Map()})
  const group=groups.get(key)
  group.last=l
  // A request, reading, or teacher explanation alone cannot count as a successful attempt.
  const assessed=l.evidence&&m.q.includes(l.evidence)&&l.asked
  if((assessed||l.edited)&&l.gap?.trim()){
   const error=l.gap.replace(/[\s，。！？,.!?]/g,'')
   group.errors.set(error,(group.errors.get(error)||0)+1)
   group.gap=l.gap
   group.repeated=group.errors.get(error)>1
   group.status='需要巩固'
   group.successes.clear()
  }else if(assessed&&l.skill?.trim()){
   group.successes.set(l.session,l.asked.trim())
   group.status=new Set(group.successes.values()).size>=2?'较稳定':'初步掌握'
   group.gap=undefined
   group.repeated=false
  }
 }
 return groups
}

export function learningPlan(q,turns,history,course,style,id,lecture,review){
 const last=turns.at(-1)?.learning
 const active=last&&!last.done
 const direct=!/不要直接|别直接|不直接/.test(q)&&/直接(?:给(?!我?出.{0,6}题)|说|告诉|解答|回答)|只(?:要|给)(?:我)?(?:答案|结论)|不要(?:再)?(?:提问|问我|考我)|告诉我答案/.test(q)
 const personal=!!review||/纠错题|易错|容易出错|我的错题|我的弱点|我的误区|薄弱/.test(q)
 const mode=/诊断|检查我|测测|检验我|纠错题/.test(q)||personal?'诊断':
  /训练|考考|出(?:一?道|题|一个.{0,8}题)|不要直接给答案|练习一下|自测/.test(q)?'训练':/复习|温习/.test(q)?'复习':null
 const explain=/直觉|通俗|从概念|深入理解/.test(q)
 let action
 if(review)action='start'
 else if(direct)action='direct'
 else if(active&&/结束|到此为止|先不练|总结一下|停止训练/.test(q))action='summary'
 else if(active&&/^(请)?(继续|恢复|回到|接着)/.test(q))action='resume'
 else if(active&&(/暂停|先停|等一下/.test(q)||!mode&&/不明白|没懂|不懂|为什么|怎么|如何|解释|请问|是什么|帮我推导/.test(q)))action='pause'
 else if(mode)action='start'
 else if(active&&(explain||/[?？]$/.test(q)&&!/^(我认为|我的答案|应该|所以|可能|答案|等于|[-+\d])/.test(q)))action='pause'
 else if(active&&last.question)action=last.remaining<=1?'finish':'assess'
 else if(explain)action='explain'
 else if(style===4)action='start'
 else return null

 const continuing=!!active&&action!=='start'
 const domain=fields.find(f=>f!=='其他'&&q.includes(f))||(/数理方法/.test(q)?'数学物理方法':undefined)
 const plan=continuing?{session:last.session,goal:last.goal,course:last.course,mode:last.mode,
  courseChapter:last.courseChapter,pageKey:last.pageKey,scope:last.scope,topic:last.topic,chapter:last.chapter,domain:last.domain,remaining:last.remaining,question:last.question,focus:last.focus,reviewOf:last.reviewOf}:
  {session:id,domain:lecture?.domain||domain,scope:lecture?.scope,pageKey:lecture?.pageKey,chapter:lecture?.chapter,topic:lecture?.topic,goal:q.slice(0,350),course,mode:mode||({direct:'解答',explain:'理解'}[action]||'训练'),remaining:budget(q)}
 let prior
 if(personal&&!continuing&&(!direct||review)){
  prior=review||relevantGap(history,lecture)
  if(!prior&&!lecture)prior=obstacles(history).find(g=>g.course===course&&(!plan.domain||plan.domain===g.domain))
  if(prior){
   plan.focus=prior.gap
   plan.reviewOf=prior.id
   plan.domain=prior.domain
   plan.topic=prior.topic
   if(review)plan.remaining=1
  }
 }
 const notes=continuing?turns.filter(m=>m.learning?.session===plan.session&&m.learning.evidence)
  .slice(-8).map(({learning:l})=>[l.evidence,l.skill,l.gap,l.next].map(v=>v?.slice(0,80)).join(' / ')):[]
 const instruction=[
  action==='assess'||action==='finish'?'先判断是否确为作答。若用户在追问，不得据此评定能力。':'',
  '教学目标与记录（仅作背景，不能作为讲义依据）'+JSON.stringify({方式:plan.mode,领域:plan.domain,目标:plan.goal,待答题:plan.question,复习线索:plan.focus}),
  teachingHint(prior),
  prior?.lastQuestion?'请换条件或情境，不要复述上次的题目。旧题仅作参考 '+JSON.stringify(prior.lastQuestion.slice(0,180)):'',
  personal&&!plan.focus?'没有匹配的误区记录，先诊断，不预设错误。':'',
  notes.length?'此前作答摘录 / 已表现 / 待巩固 / 建议\n'+notes.join('\n'):'',
  ['start','resume','assess'].includes(action)?'根据作答灵活收束，含下一题最多安排 '+(plan.remaining-Number(action==='assess'))+' 题，按用户要求控制计算量。':''
 ].filter(Boolean).join('\n')
 return {...plan,action,continuing,instruction}
}

export function recordTurn(plan,result,q){
 const {instruction,continuing,action,...state}=plan
 const feedback=result.coaching||{}
 const assessing=['assess','finish'].includes(action)
 const evidence=assessing&&feedback.evidence?.trim()
 const supported=evidence&&q.includes(evidence)
 const question=feedback.question?.trim()
 const pending=feedback.complete===true&&action==='assess'&&supported&&!feedback.gap?undefined:action==='pause'?state.question:question&&result.answer.includes(question)?question:
  action==='resume'?state.question:undefined
 const done=['finish','summary','direct','explain'].includes(action)||!pending
 return {...state,action,at:Date.now(),remaining:state.remaining-Number(assessing),done,
  asked:assessing?state.question:undefined,question:done?undefined:pending,
  ...(supported?{evidence,skill:feedback.skill,gap:feedback.gap,next:feedback.next}:{})}
}

export function updateRecords(history,id,fields){
 const result={...history}
 for(const [key,chat] of Object.entries(history)){
  if(!chat.messages.some(m=>m.learning&&(!id||m.id===id)))continue
  result[key]={...chat,messages:chat.messages.map(m=>{
   if(!m.learning||id&&m.id!==id)return m
   const {learning,...rest}=m
   return id?{...rest,learning:{...learning,...fields,edited:true}}:rest
  })}
 }
 return result
}
