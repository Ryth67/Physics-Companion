import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {zipSync,unzipSync,strFromU8,strToU8} from 'fflate'
import {fixtures} from './pdf-fixtures.mjs'
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const {archive,inspectArchive}=await vite.ssrLoadModule('/src/archive.js')
 const {mergeLearning}=await vite.ssrLoadModule('/src/backup.js')
 const bytes=fixtures().mixed
 const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))
 const id=[0,0,'讲义',...await digest(bytes)].join('-')
 const doc={id,type:'讲义',course:0,chapter:0,name:'混合讲义.pdf',revision:'v4',
  file:new File([bytes],'混合讲义.pdf'),pages:[
   {text:'质量',originalRaw:'乱码',corrected:true},{raw:'波动',text:'波动',ocr:true},{text:''},{text:'F=ma',formula:'F=ma'}]}
 const learning={'pc-questions':[{id:'a',q:'问题',sources:[{docId:id,i:3}]}],'pc-course0':'保留'}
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
