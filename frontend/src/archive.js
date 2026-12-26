import {validClassification} from './classification'
import {validateUsage} from './usage'
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
import {chunksFor} from './chunks'
import {courses} from './data'

export const keys=['pc-reading','pc-usage','pc-derivation-notes','pc-conversations','pc-past','pc-questions','pc-global',...courses.map((_,i)=>'pc-course'+i)]
const maxBytes=256*1024*1024
const json=value=>strToU8(JSON.stringify(value))
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))
const check=(value,message='备份不完整或已损坏')=>{if(!value)throw Error(message)}
function validLesson(m){
 const l=m.learning
 return l===undefined||(
  typeof m.id==='string'&&m.id.length>0&&typeof l?.goal==='string'&&typeof l.mode==='string'&&
  typeof l.session==='string'&&Number.isInteger(l.remaining)&&l.remaining>=0&&l.remaining<=8&&
  ['asked','question','skill','gap','next','evidence','domain','reviewOf','focus','topic','chapter','scope','pageKey'].every(k=>l[k]===undefined||typeof l[k]==='string')&&
  (!l.evidence||m.q.includes(l.evidence)))
}
function validateLearning(data){
 check(data&&typeof data==='object'&&!Array.isArray(data))
 for(const [key,value] of Object.entries(data)){
  check(keys.includes(key))
  if(key==='pc-reading')check(typeof value?.attachment==='string'&&typeof value.revision==='string'&&
   Number.isInteger(value.page)&&value.page>=0&&Number.isFinite(value.fraction)&&value.fraction>=0&&value.fraction<=1)
  else if(key==='pc-usage')check(validateUsage(value))
  else if(key==='pc-questions'){
   check(Array.isArray(value)&&value.every(m=>typeof m?.q==='string'&&typeof m.id==='string'&&
    (!m.sources||Array.isArray(m.sources)&&m.sources.every(s=>typeof s?.docId==='string'&&Number.isInteger(s.i)))))
  }else if(key==='pc-conversations'||key==='pc-past'){
   const validate=chat=>chat&&typeof chat.draft==='string'&&Array.isArray(chat.messages)&&chat.messages.every(m=>
    typeof m?.q==='string'&&validLesson(m)&&typeof m.content==='string'&&Array.isArray(m.references)&&
    m.references.every(r=>typeof r?.docId==='string'&&Number.isInteger(r.page)&&typeof r.excerpt==='string'&&typeof r.fragmentId==='string')&&
    (!m.suggestions||Array.isArray(m.suggestions)&&m.suggestions.every(s=>typeof s==='string'))&&
    (!m.checks||Array.isArray(m.checks)&&m.checks.every(c=>typeof c?.status==='string'&&typeof c.expression==='string'&&typeof c.detail==='string'&&typeof c.kind==='string')))
   if(key==='pc-conversations')check(value&&typeof value==='object'&&!Array.isArray(value)&&Object.values(value).every(validate))
   else check(Array.isArray(value)&&value.every(record=>courses[record?.course]?.chapters[record.chapter]&&validate(record.chat)))
  }else check(typeof value==='string')
 }
}

export async function archive({docs,learning}){
 validateLearning(learning)
 const files={'learning.json':json(learning)}
 let size=0
 for(const [n,{file,...doc}] of docs.entries()){
  check(file&&file.size+size<maxBytes,'备份过大，单个 ZIP 上限为 256 MiB')
  const prefix='docs/'+n+'/'
  const index=chunksFor(doc).map(({fragmentId,page,offset,excerpt,chapter,sourceKind,formulas})=>
   ({fragmentId,page,offset,excerpt,chapter,sourceKind,formulas}))
  files[prefix+'document.json']=json({...doc,mime:file.type,modified:file.lastModified})
  files[prefix+'index.json']=json(index)
  files[prefix+'original']=new Uint8Array(await file.arrayBuffer())
  size+=file.size+files[prefix+'document.json'].length+files[prefix+'index.json'].length
  check(size<maxBytes,'备份过大，单个 ZIP 上限为 256 MiB')
 }
 const checksums={}
 for(const [path,bytes] of Object.entries(files))checksums[path]=await hash(bytes)
 files['manifest.json']=json({application:'Physics Companion',schema:1,version:'0.11.0',createdAt:Date.now(),count:docs.length,checksums})
 files['manifest.sha256']=json(await hash(files['manifest.json']))
 // STORE avoids compressing PDFs twice and permits a bounded restore.
 const bytes=zipSync(files,{level:0})
 check(bytes.length<=maxBytes,'备份超过 256 MiB')
 return new Blob([bytes],{type:'application/zip'})
}

export async function inspectArchive(blob){
 check(blob.size<=maxBytes,'备份超过 256 MiB')
 const seen=new Set()
 let total=0
 const files=unzipSync(new Uint8Array(await blob.arrayBuffer()),{filter(entry){
  total+=entry.originalSize
  check(entry.compression===0&&entry.size===entry.originalSize&&total<=blob.size&&
   /^(manifest\.json|manifest\.sha256|learning\.json|docs\/\d+\/(document\.json|original|index\.json))$/.test(entry.name)&&!seen.has(entry.name))
  seen.add(entry.name)
  return true
 }})
 const parse=path=>JSON.parse(strFromU8(files[path]))
 check(files['manifest.json']&&files['manifest.sha256'])
 check(JSON.stringify(await hash(files['manifest.json']))===JSON.stringify(parse('manifest.sha256')))
 const manifest=parse('manifest.json')
 check(manifest.application==='Physics Companion'&&manifest.schema===1,'不支持此备份格式版本')
 const {count,checksums}=manifest
 check(Number.isInteger(count)&&count>=0&&seen.size===count*3+3)
 for(const [name,bytes] of Object.entries(files)){
  if(name.startsWith('manifest.'))continue
  check(JSON.stringify(await hash(bytes))===JSON.stringify(checksums[name]))
 }
 const learning=parse('learning.json'),docs=[],ids=new Set()
 validateLearning(learning)
 for(let i=0;i<count;i++){
  const prefix='docs/'+i+'/'
  const {mime,modified,...doc}=parse(prefix+'document.json')
  const bytes=files[prefix+'original']
  check(bytes&&typeof doc.name==='string'&&/\.(pdf|docx|md|markdown|txt)$/i.test(doc.name)&&
   !doc.src&&!doc.temporary&&typeof doc.type==='string'&&Number.isInteger(doc.course)&&Number.isInteger(doc.chapter)&&
   courses[doc.course]?.chapters[doc.chapter]&&(!doc.revision||typeof doc.revision==='string'))
  check(doc.classification==null||validClassification(doc.classification),'讲义分类数据无效')
  check(!ids.has(doc.id)&&doc.id===[doc.course,doc.chapter,doc.type,...await hash(bytes)].join('-'),'文档重复或原件与 ID 不符')
  ids.add(doc.id)
  check(Array.isArray(doc.pages)&&doc.pages.length&&doc.pages.every(p=>typeof p?.text==='string'&&
   ['raw','originalRaw','formula','title','quality','condition','exercise','meaning','steps'].every(k=>p[k]==null||typeof p[k]==='string')&&
   (!p.corrections||Array.isArray(p.corrections)&&p.corrections.every(r=>typeof r?.text==='string'&&(r.ocr==null||typeof r.ocr==='string')&&(r.at==null||Number.isFinite(r.at))))&&
   (!p.formulas||Array.isArray(p.formulas)&&p.formulas.every(f=>typeof f==='string'))))
  const index=parse(prefix+'index.json')
  check(Array.isArray(index)&&index.length===chunksFor(doc).length&&index.every(c=>{
   const p=doc.pages[c.page-1]
   return p&&Number.isInteger(c.offset)&&c.offset>=0&&typeof c.excerpt==='string'&&
    (p.raw??p.text).slice(c.offset,c.offset+c.excerpt.length)===c.excerpt
  }))
  // Rebuild the derived search index locally, never trust imported scoring data.
  doc.file=new File([bytes],doc.name,{type:mime,lastModified:modified})
  docs.push(doc)
 }
 return {docs,learning,manifest}
}
