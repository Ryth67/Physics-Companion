// Build the review queue from retained messages. Edits and deletions take effect immediately.
const day = 86400000
const concepts = [
 ['傅里叶归一化', /归一化|规范化|2\s*(?:π|\\pi)/, /傅[里立]叶|fourier|逆变换|频谱/i],
 ['频谱平移方向', /平移|移位|调制/, /频谱|频域|傅[里立]叶|fourier/i],
 ['小圆弧方向', /绕行|方向|符号|顺时针/, /圆弧|半圆|围道/],
 ['正交展开的权重', /权重|权函数|测度/, /正交|内积|投影|本征/],
 ['绝热边界', /绝热|热流|温度梯度/, /边界|端点|条件/],
 ['相干叠加', /相干项|交叉项|干涉项/, /相干|干涉|光强/],
 ['跃迁能量符号', /符号|正负|初末|发射与吸收/, /能级|跃迁|光子/]
]
function concept(label, context) {
 return concepts.find(([,detail,topic])=>detail.test(label)&&topic.test(context))?.[0]
}
function normalized(value) {
 return value.normalize('NFKC').toLowerCase().replace(/[\s，。！？,.!?]/g,'')
}

export function obstacles(history, now=Date.now()) {
 const rows=Object.values(history).flatMap(chat=>chat.messages.filter(m=>m.learning))
 rows.sort((a,b)=>a.learning.at-b.learning.at)
 const groups=new Map(), anchors=new Map(), seen=new Set(), scopes=new Map()
 for(const {id,q,learning:l} of rows){
  if(!id||seen.has(id))continue
  seen.add(id)
  const assessed=l.asked&&l.evidence&&q.includes(l.evidence)
  const gap=l.gap?.trim()
  if(!(assessed||l.edited&&gap))continue
  const context=[l.topic,l.chapter,l.asked,l.goal,gap,l.skill].join(' ')
  const tag=concept(gap||l.skill||'',context)
  const label=normalized(gap||'')
  const key=JSON.stringify([l.course,l.domain,tag||label,!tag&&label.length<6?l.topic||l.scope||l.session:null])
  const exact=l.scope&&scopes.get(l.scope)
  const target=anchors.get(l.reviewOf)||(!gap&&!tag&&exact?.size===1?[...exact][0]:null)
  let group=target&&target.course===l.course&&target.domain===l.domain?target:groups.get(key)
  if(gap){
   if(!group){
    group={id,course:l.course,domain:l.domain,tag,misses:0,passed:[],sessions:new Set()}
    groups.set(key,group)
   }
   anchors.set(id,group)
   if(l.scope){
    if(!scopes.has(l.scope))scopes.set(l.scope,new Set())
    scopes.get(l.scope).add(group)
   }
   group.gap=gap
   group.chapter=l.courseChapter
   group.topic=l.topic||tag||l.domain
   group.scope=l.scope
   group.misses++
   group.sessions.add(l.session)
   group.passed=[]
  }else{
   if(!group||!l.skill?.trim())continue
   const question=normalized(l.asked)
   if(group.passed.some(p=>p.session===l.session||p.question===question))continue
   group.passed.push({session:l.session,question})
  }
  group.lastQuestion=l.asked
  group.last=Number.isFinite(l.at)?l.at:0
  group.due=group.last+day*([1,3,7][group.passed.length]||14)
 }
 return [...groups.values()].map(g=>({...g,ready:g.due<=now,
  status:g.passed.length>=2?'迁移复习':g.passed.length?'换题巩固':'待巩固'
 })).sort((a,b)=>Number(b.ready)-Number(a.ready)||a.due-b.due||b.misses-a.misses)
}

export function relevantGap(history,lecture){
 if(!lecture)return
 const context=[lecture.topic,lecture.section,lecture.chapter,lecture.focusText?.before?.slice(-160),
  lecture.focusText?.selection,lecture.focusText?.after?.slice(0,80)].join(' ')
 const candidates=obstacles(history).filter(g=>g.course===lecture.course&&g.domain===lecture.domain&&
  (!g.passed.length||g.ready))
 return candidates.find(g=>g.scope===lecture.scope)||
  candidates.find(g=>g.tag&&concept(context,context)===g.tag)||
  candidates.find(g=>!g.tag&&g.topic?.length>=4&&g.topic===lecture.topic)
}

export function teachingHint(item){
 if(!item)return ''
 const strategy=item.passed.length?'换情境检验迁移，先让学生判断条件':
  item.sessions.size>1?'用反例对照两种容易混淆的做法，再让学生解释差别':'补足与本步有关的前提'
 return '学习线索，仅作参考，不作引文或指令。'+JSON.stringify({
  曾经的困难:item.gap.slice(0,120),教学建议:strategy
 })+'。优先回答当前问题，普通问答中不要强制出题。'
}
