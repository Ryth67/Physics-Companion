import assert from 'node:assert/strict'
import {learningPlan,recordTurn,updateRecords} from './src/adaptive.js'

const sessions={}
for(const [course,goal,question,q,gap,follow] of [
 [0,'进行10分钟光学干涉训练','同偏振等幅相干光反相时强度如何？','两束光强直接相加','忽略了相干项','反相时两个电场之和是多少？'],
 [1,'给我进行10分钟数理方法解题思路训练','正交投影时积分用什么测度？','直接用 dx','遗漏权函数','题中的权函数是什么？'],
 [2,'检查我是否真正理解了原子物理的能级跃迁','氢原子从第二能级跃迁到基态，发射光子能量是多少？','负10.2 eV','混淆能级变化与光子能量','发射时原子能量怎样改变？']
]){
 let turns=[]
 const plan=text=>learningPlan(text,turns,sessions,course,0,course+'-'+turns.length)
 const reply=(text,action,answer,coaching={})=>{
  const p=plan(text)
  assert.equal(p.action,action)
  const learning=recordTurn(p,{answer,coaching},text)
  turns.push({id:course+'-'+turns.length,q:text,content:answer,learning})
  return learning
 }
 assert.equal(plan('请推导公式'),null)
 const start=reply(goal,'start',question,{question})
 assert.equal(start.remaining,course===2?3:4)
 assert.ok(plan(q).instruction.includes(question))
 const assessment=reply(q,'assess',follow,{evidence:q,gap,question:follow,next:'重看定义'})
 assert.equal(assessment.asked,question)
 assert.equal(assessment.gap,gap)
 assert.equal(plan('暂停训练').action,'pause')
 const pause=reply('我不明白，为什么？','pause','先看定义')
 assert.equal(pause.remaining,assessment.remaining)
 turns=JSON.parse(JSON.stringify(turns))
 assert.equal(reply('继续训练','resume',follow,{question:follow}).question,follow)
 assert.ok(plan('结束训练').instruction.includes(gap))
 assert.equal(plan('直接给答案').action,'direct')
 assert.equal(reply('结束训练','summary','再练一次').done,true)
 sessions[course]={messages:turns}
 const personalized=learningPlan('针对我容易出错的地方出一道题',[],sessions,course,0,'new')
 assert.equal(personalized.focus,gap)
 assert.equal(personalized.remaining,1)
 assert.equal(learningPlan('正确答案',[{learning:recordTurn(personalized,{answer:question,coaching:{question}},'')}],{},course,0,'next').action,'finish')
}
const early=recordTurn({action:'assess',remaining:5,question:'电场如何叠加？'},
 {answer:'已能判断。',coaching:{complete:true,skill:'考虑相位差',evidence:'反相'}},'反相')
assert.ok(early.done&&early.remaining>0)
assert.equal(learningPlan('20分钟训练',[],{},0,0,'t').remaining,7)
const edited=updateRecords(sessions,'0-1',{gap:'修正'})
assert.equal(edited[0].messages[1].learning.gap,'修正')
assert.equal(edited[1],sessions[1])
const cleared=updateRecords(edited)
assert.ok(Object.values(cleared).every(c=>c.messages.every(m=>!m.learning&&m.content&&m.q)))
const ask=q=>learningPlan(q,[],sessions,1,4,'test')
assert.equal(ask('帮我复习这一章，不要求完整计算').mode,'复习')
assert.equal(ask('从物理直觉出发解释这一段推导').action,'explain')
assert.equal(ask('十分钟复习').remaining,4)
assert.equal(ask('直接给我出一道题').action,'start')
assert.equal(ask('直接告诉我答案').action,'direct')
assert.equal(ask('原子物理易错题').focus,undefined)
assert.equal(recordTurn({action:'assess'},{answer:'无',coaching:{gap:'未知',evidence:'编造'}},'不会').gap,undefined)
console.log('Adaptive learning scenarios passed (simulated feedback)')
