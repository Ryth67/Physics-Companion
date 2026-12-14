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
 let setting,requests=0
 globalThis.window={localStorage:{getItem:()=>setting}}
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
