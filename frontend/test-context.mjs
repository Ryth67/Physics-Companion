import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const load=file=>vite.ssrLoadModule('/src/'+file)
 const {questionContext}=await load('contextBuilder.js')
 const {chunksFor}=await load('chunks.js')
 const {autoRead,autoPlan,batchTask}=await load('batch.js')
 const {automaticReview,reviewEnabled,classify}=await load('classification.js')
 const {pastedMaterial}=await load('Library.jsx')
 const {indexFile}=await load('documents.js')
 const {archive,inspectArchive}=await load('archive.js')
 const {provenance}=await load('evidence.js')
 const {currentSource}=await load('tutor.js')
 const a={id:'a',revision:'1',name:'A.pdf',type:'讲义',course:0,chapter:0,pages:[{text:'简谐振动的振动周期'},{text:'由回复力得到周期'}]}
 const b={...a,id:'b',course:1,pages:[{text:'电磁感应和磁通量的变化'}]}
 const ask=(options,q,focus)=>questionContext([a,b],options,q,focus)
 const page={attachment:'a',revision:'1',page:0}
 const ref=ask({...page,selection:{offset:0,length:4}},'解释').source.fragments[0]
 assert.equal(ref.excerpt,'简谐振动')
 assert.equal(ask(page,'解释').source.i,0)
 assert.deepEqual(ask({...page,pinned:[0,1]},'跨页').source.fragments.slice(0,2).map(f=>f.page),[1,2])
 assert.equal(ask({...page,revision:'old'},'解释').invalid,true)
 assert.equal(ask({...page,hit:'missing'},'解释').invalid,true)
 assert.equal(ask({course:0},'跨课程解释电磁感应').source.d.id,'b')
 assert.equal(ask({messages:[{q:'周期',references:[ref]}]},'它为什么成立').source.excerpt,ref.excerpt)
 const data={topic:'振动',recommended:1,paths:[{title:'动力学',steps:['F=-kx','ma=-kx','a=-kx/m'].map(formula=>({formula,goal:'运动方程'})),relations:[{start:1,end:2,kind:'使用',basis:'牛顿第二定律'}]}]}
 const step=ask({},'为什么这里可以这样处理？',{data,path:0,index:1})
 for(const word of ['F=-kx','ma=-kx','a=-kx/m','牛顿第二定律'])assert.ok(step.instruction.includes(word))
 assert.equal(ask({},'解释',{data,path:0,index:1,explicit:true}).intent,'当前步骤追问')
 assert.equal(ask({},'第9步',{data,path:0,index:1}).source.fragments.length,0)
 const {localAnswer,buildInstruction,quotePosition}=await load('tutor.js')
 const {sampleDoc}=await load('data.js')
 const {renderRich}=await load('Rich.jsx')
 const saved=ask({...page,selection:{offset:0,length:4}},'解释')
 const follow=ask({messages:[{q:'周期',location:saved.location,references:[{...ref,page:2}]}]},'这里为什么？')
 assert.equal(follow.source.excerpt,'简谐振动')
 const reading={...page,page:1,selection:{offset:1,length:3}}
 assert.equal(ask({reading,messages:[{q:'周期',references:[ref]}]},'这里的依据呢').source.excerpt,'回复力')
 assert.equal(ask({reading},'跨课程解释电磁感应').source.d.id,'b')
 const cursor=ask({},'为什么这里成立？',{recordId:'topic',data,path:0,index:1}).stepLocation
 const resumed=ask({messages:[{id:'topic',construction:data},{q:'解释',stepLocation:cursor}]},'继续')
 assert.match(resumed.instruction,/ma=-kx/)
 assert.equal(resumed.stepLocation.index,1)
 const lecture={...a,pages:['定义：位移由平衡位置起算','设质量为常量','回复力 F=-kx','条件：小振动'].map(text=>({text}))}
 const context=level=>questionContext([lecture],{...page,page:2,level},'回复力来自哪里').source.fragments
 assert.equal(context(0)[1].reason,'讲义定义')
 assert.equal(context(2)[1].reason,'讲义条件')
 const modes=[0,1,2,3].map(n=>({level:n%3,deep:n===3,format:3,style:0,q:'振动周期'}))
 const src={d:sampleDoc,p:sampleDoc.pages[2],i:2,excerpt:sampleDoc.pages[2].text}
 const answers=modes.map(m=>localAnswer(m,src).answer)
 assert.equal(new Set(answers).size,4)
 assert.match(answers[3],/能量路径/)
 assert.equal(new Set(modes.map(buildInstruction)).size,4)
 assert.equal(quotePosition({offset:550,excerpt:'由回复力得到',quote:'回复力'}),551)
 const html=renderRich('由此得到\n\n$$F=-kx$$\n\n下一个结论',true,[{label:'<教材> · 第 3 页',anchor:'F=-kx'}])
 assert.ok(html.includes('&lt;教材&gt;')&&html.indexOf('data-lecture')<html.indexOf('下一个结论'))
 assert.equal(html.match(/data-lecture/g).length,1)
 const scan={...a,pages:Array.from({length:9},()=>({status:'scan',text:''}))}
 assert.equal(autoPlan(scan).length,6)
 let calls=0
 const read=async()=>++calls===1?{text:'F=(',confidence:0.4}:{text:'由牛顿第二定律可以得到运动方程 F=ma',confidence:0.93}
 const run=await batchTask(scan,()=>{},[0],async()=>({destroy(){}}),(...args)=>autoRead(...args,read)).run()
 assert.equal(run.pages[0].ocrAttempts[0].text,'F=(')
 assert.equal(run.pages[0].ocrAttempts.length,2)
 assert.equal(run.pages[0].quality,'已识别')
 assert.equal(autoPlan({...scan,pages:run.pages},{status:'Partial',revision:'1'}).length,8)
 const poor=await autoRead(null,0,new AbortController().signal,async()=>({text:'公式 F=(质量与加速度的乘积'}))
 assert.ok(poor.issues.includes('公式可能不完整'))
 assert.throws(()=>pastedMaterial('  \n'))
 const text='波动笔记\n原文\n\n机械波的波速关系 \\[v=\\lambda f\\]'
 const {file,metadata}=pastedMaterial(text,'','个人摘录')
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))
 const doc={...a,...metadata,file,name:file.name,id:[0,0,'讲义',...hash].join('-'),pages:await indexFile({file,name:file.name})}
 doc.classification=classify(doc)
 assert.equal(doc.pages.length,2)
 assert.ok(doc.pages[1].formulas.includes('v=\\lambda f'))
 assert.equal(provenance(doc).rank,0)
 const restored=(await inspectArchive(await archive({docs:[{...doc,name:'新标题.md'}],learning:{}}))).docs[0]
 assert.equal(await restored.file.text(),text)
 assert.equal(currentSource([restored],chunksFor(doc)[1]),restored)
 const {lectureAt,promptChoices,bookmark,studyContext}=await load('lecture.js')
 const {studyIndex,learningPlan,recordTurn}=await load('adaptive.js')
 const cases=[
  ['光学','杨氏双缝干涉','相干叠加','I=4I_0','忽略相干项','直接加强度'],
  ['数学物理方法','傅里叶变换','频域平移','G(k)=F(k-a)','平移方向错误','向左平移'],
  ['原子物理','氢原子','能级跃迁','hf=E_i-E_f','混淆发射和吸收','负能量']
 ]
 for(const [domain,name,unit,formula,gap,answer] of cases){
  const raw=['第一章 '+name,'第一节 '+unit+'\n推导关系 $'+formula+'$','例题 1 '+unit,'本章小结 '+name,'第二章 新的物理问题'].join('\n\n')
  const item={id:name,name:name+'.md',course:0,chapter:0,revision:'r1',pages:await indexFile({name:name+'.md',file:new File([raw],name+'.md')})}
  item.classification={...classify(item),primary:domain}
  const where={attachment:name,revision:'r1',page:1}
  const at=i=>lectureAt([item],{...where,page:i})
  const options=(lecture,history={})=>promptChoices({lecture,history,course:0,chapter:0,live:true})
  assert.ok(options(at(0)).some(q=>q.includes(name)))
  assert.equal(at(1).chapter,'第一章 '+name)
  assert.equal(at(1).section,'第一节 '+unit)
  assert.ok(options(at(1)).some(q=>q.includes(unit)&&q.includes('直觉')))
  assert.ok(options(at(2)).some(q=>q.includes('10分钟')))
  assert.ok(options(at(3)).some(q=>q.includes('20分钟')))
  assert.ok(options(at(4)).every(q=>!q.includes(unit)))
  const span={offset:item.pages[1].text.indexOf(formula),length:formula.length}
  const selected=lectureAt([item],{...where,selection:span})
  assert.ok(options(selected)[0].includes(formula))
  assert.equal(questionContext([item],selected.target,options(selected)[0]).source.excerpt,formula)
  const restored=JSON.parse(JSON.stringify(bookmark({...where,selection:span})))
  assert.equal(restored.selection,undefined)
  assert.deepEqual(at(1),lectureAt([item],restored))
  assert.equal(lectureAt([item],{...where,revision:'r0'}),undefined)
  assert.equal(studyIndex({}).size,0)
  assert.ok(studyContext(at(1)).includes('暂无作答证据'))
  const messages=[],history={test:{messages}}
  const lesson=at(2)
  const q=options(lesson)[0]
  const plan=learningPlan(q,[],history,0,0,'s1',lesson)
  assert.equal(plan.remaining,4)
  const question='你会先用哪个条件？'
  messages.push({id:'q',q,learning:recordTurn(plan,{answer:question,coaching:{question}},q)})
  const status=()=>studyIndex(history).get(lesson.scope).status
  assert.equal(status(),'正在学习')
  assert.ok(!options(lesson,history).includes(q))
  function assess(id,session,gap,asked){
   const follow='请重新解释条件？'
   const prompt=learningPlan(answer,messages,history,0,0,id)
   const result={answer:follow,coaching:{evidence:answer,gap,skill:gap?'':'条件正确',question:follow}}
   messages.push({id,q:answer,learning:recordTurn({...prompt,session,question:asked},result,answer)})
  }
  assess('a','s1',gap,question)
  assess('b','s1',gap,'你如何判断？')
  assert.equal(status(),'需要巩固')
  const prompts=options(lesson,history)
  assert.ok(prompts.length<=3&&prompts[0].includes('反复')&&prompts[0].includes(gap))
  assert.ok(!options(at(4),history).some(q=>q.includes(gap)))
  assess('c','s1','','能否改变一个条件？')
  assert.equal(status(),'初步掌握')
  assess('d','s2','','换一种情况呢？')
  assert.equal(status(),'较稳定')
  assert.ok(!options(lesson,history).some(q=>q.includes(gap)))
 }
 console.log('Optics, mathematical physics and atomic physics lecture prompts, selection, progress and evidence states passed')
 let setting,requests=0
 globalThis.window={location:{protocol:'http:'},localStorage:{getItem:()=>setting}}
 const {bindService}=await load('access.js')
 bindService({configured:true,destination:'demo'})
 assert.equal(reviewEnabled(),false)
 setting='demo'
 globalThis.fetch=async(url,opts)=>{
  requests++
  const body=JSON.parse(opts.body)
  assert.deepEqual(Object.keys(body),['title','headings','excerpts'])
  assert.equal(body.excerpts.length,12)
  assert.ok(body.excerpts.every(s=>s.length<=420))
  return Response.json({primary:'光学',fields:['光学'],confidence:'high'})
 }
 const long={...doc,pages:Array(30).fill({text:'光学'.repeat(300)})}
 assert.ok(reviewEnabled())
 assert.equal((await automaticReview(long)).method,'ai')
 setting='off'
 assert.equal(await automaticReview(long),doc.classification)
 assert.equal(requests,1)
 globalThis.fetch=async()=>{throw Error('offline')}
 assert.equal(await automaticReview(long,true),doc.classification)
 console.log('Context, OCR attempts, paste round trip and mocked classification passed')
}finally{await vite.close()}
