import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {zipSync,unzipSync,strFromU8,strToU8} from 'fflate'
import {fixtures} from './pdf-fixtures.mjs'
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const {archive,inspectArchive}=await vite.ssrLoadModule('/src/archive.js')
 const {readUsage,useEvent,sorted}=await vite.ssrLoadModule('/src/usage.js')
 const {mergeLearning}=await vite.ssrLoadModule('/src/backup.js')
 const bytes=fixtures().mixed
 const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))
 const id=[0,0,'讲义',...await digest(bytes)].join('-')
 const doc={id,type:'讲义',course:0,chapter:0,name:'混合讲义.pdf',revision:'v4',
  file:new File([bytes],'混合讲义.pdf'),pages:[
   {text:'质量',originalRaw:'乱码',corrected:true},{raw:'波动',text:'波动',ocr:true},{text:''},{text:'F=ma',formula:'F=ma'}]}
 const {classify}=await vite.ssrLoadModule('/src/classification.js')
 const classification={...classify(doc),primary:'普通物理',chapter:'人工章节',method:'manual',status:'manual'}
 const classified={...doc,classification,classificationUpdated:'classification-v1'}
 const restored=(await inspectArchive(await archive({docs:[classified],learning:{}}))).docs[0]
 assert.deepEqual(restored.classification,classification)
 assert.equal(restored.revision,doc.revision)
 assert.equal(restored.classificationUpdated,'classification-v1')
 const values=new Map()
 globalThis.window={localStorage:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}}
 const now=Date.now()
 for(let i=0;i<5;i++)useEvent('documents',id,'open',now-90*86400000,now-60*86400000)
 useEvent('documents','other','search',now,now)
 useEvent('conversations','active','turn',now,now)
 const stats=readUsage()
 assert.equal(stats.documents[id].events.open.count,5)
 assert.equal(stats.conversations.active.events.turn.count,1)
 const order=[{id,name:'Z'},{id:'other',name:'B'},{id:'legacy',name:'A'}]
 assert.equal(sorted(order,stats.documents,'frequent',now)[0].id,'other')
 assert.equal(sorted(order,stats.documents,'recent',now)[0].id,'other')
 assert.equal(sorted(order,stats.documents,'added',now)[0].id,'other')
 assert.equal(sorted(order,stats.documents,'name',now)[0].id,'legacy')
 const learning={'pc-questions':[{id:'a',q:'问题',sources:[{docId:id,i:3}]}],'pc-course0':'保留','pc-usage':stats}
 const lesson={session:'training',goal:'光学',mode:'诊断',remaining:1,evidence:'反相',skill:'识别相位'}
 learning['pc-conversations']={'0-1':{draft:'',messages:[{id:'m',q:'反相',content:'继续',references:[],learning:lesson}]}}
 learning['pc-reading']={attachment:doc.id,revision:doc.revision,page:1,fraction:.4}
 const blob=await archive({docs:[doc],learning})
 const verified=await inspectArchive(blob)
 assert.deepEqual(verified.learning,learning)
 assert.deepEqual(verified.docs[0].pages,doc.pages)
 assert.deepEqual(new Uint8Array(await verified.docs[0].file.arrayBuffer()),bytes)
 const files=unzipSync(new Uint8Array(await blob.arrayBuffer()))
 const rebuild=()=>new Blob([zipSync(files,{level:0})])
 files['docs/0/original'][0]^=1
 await assert.rejects(inspectArchive(rebuild()))
 files['docs/0/original'][0]^=1
 const manifest=JSON.parse(strFromU8(files['manifest.json']))
 manifest.schema=22
 files['manifest.json']=strToU8(JSON.stringify(manifest))
 files['manifest.sha256']=strToU8(JSON.stringify(await digest(files['manifest.json'])))
 await assert.rejects(inspectArchive(rebuild()),/版本/)
 await assert.rejects(inspectArchive(blob.slice(0,50)))
 await assert.rejects(inspectArchive(await archive({docs:[doc,doc],learning})))
 assert.deepEqual(mergeLearning(learning,{'pc-questions':[{id:'a',q:'覆盖'}],'pc-course0':'改'}),learning)
 console.log('Backup ZIP, original bytes, OCR, correction, history merge, corruption, duplicate and version checks passed')
}finally{await vite.close()}
