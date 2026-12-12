import {retrieve,prerequisites,documentVersion,norm} from './search'
import {chunksFor} from './chunks'
import {courses} from './data'

const fingerprint=text=>text.normalize('NFC').replace(/\s+/g,'')
const weight=hit=>hit.score*(hit.p.corrected?1.25:hit.p.ocr?0.8:1)

export function sourceFor(docs,chat,q){
 const empty={fragments:[]}
 const pinned=docs.find(d=>d.id===chat.attachment)
 if(chat.attachment&&!pinned)return empty
 const selected=chat.pinned?.length?chat.pinned:Number.isInteger(chat.page)?[chat.page]:[]
 const complex=chat.deep||selected.length>1||q.length>60||/推导|证明|比较|联系|边界|联立|跨页|对比|derive|prove|compare/i.test(q)
 const limit=complex?8:4
 const eligible=docs.filter(d=>!d.src||d===pinned||!pinned)
 function rank(text){
  const all=retrieve(eligible,text,{allChunks:true}).filter(h=>h.score>1&&h.p.text.trim())
  return (all.some(h=>!h.d.src)?all.filter(h=>!h.d.src||h.d===pinned):all).sort((a,b)=>Number(b.exact)-Number(a.exact)||weight(b)-weight(a))
 }
 const ranked=rank(q)
 // Collect each explicit technical phrase separately so the most frequent term
 // cannot consume the entire context budget.
 const phrases=complex?(q.match(/[A-Za-z]+(?:[ ’'-]+[A-Za-z]+){1,4}/g)||[]).slice(0,3):[]
 const technical=phrases.flatMap(phrase=>rank(phrase).filter(h=>h.exact&&h.score>20).slice(0,10))
 const strength=h=>weight(h)+Math.min(40,(h.chunk?.excerpt.match(/[∇∂=⇒]/g)||[]).length*5)
 technical.sort((a,b)=>strength(b)-strength(a))
 const chosen=[],seen=new Set()
 function include(d,chunk,reason){
  if(!chunk||chosen.length>=limit)return
  const key=fingerprint(chunk.excerpt)
  if(!key||seen.has(key)||chosen.some(c=>fingerprint(c.fragment.excerpt).includes(key)))return
  seen.add(key)
  const p=d.pages[chunk.i]
  chosen.push({d,chunk,fragment:{
   docId:d.id,revision:documentVersion(d),page:chunk.i+1,offset:chunk.offset,fragmentId:chunk.fragmentId,
   excerpt:chunk.excerpt,chapter:String(chunk.chapter||courses[d.course]?.chapters[d.chapter]||'').slice(0,160),
   kind:d.type||'',reason,origin:p.corrected?'校对文本':p.ocr?'OCR 待核对':'原文'
  }})
 }
 function pageChunk(d,i){
  return ranked.find(h=>h.d===d&&h.i===i)?.chunk||chunksFor(d).find(c=>c.i===i)
 }
 if(pinned){
  const indices=selected.length?selected:[ranked.find(h=>h.d===pinned)?.i??pinned.pages.findIndex(p=>p.text.trim())]
  if(indices.length>8)return empty
  for(const i of indices){
   const p=pinned.pages[i]
   if(!p?.text.trim())return empty
   if(chat.selection&&i===indices[0]){
    const {offset,length}=chat.selection,raw=p.raw??p.text
    if(!Number.isInteger(offset)||offset<0||!Number.isInteger(length)||length<1||length>550||offset+length>raw.length)return empty
    include(pinned,{i,offset,excerpt:raw.slice(offset,offset+length),
     fragmentId:[pinned.id,documentVersion(pinned),i+1,offset,length,'selection'].join(':')},'选段')
   }else include(pinned,pageChunk(pinned,i),'指定页')
  }
  if(!chosen.length)return empty
 }
 function add(hit,why){
  if(!hit||chosen.length>=limit)return
  const {d,i,chunk,adjacent}=hit
  if(chat.selection&&d===pinned&&i===selected[0]&&chunk&&chunk.offset<=chat.selection.offset&&chunk.offset+chunk.excerpt.length>chat.selection.offset)return
  include(d,chunk||pageChunk(d,i),why)
  if(adjacent!=null)include(d,pageChunk(d,adjacent),'跨页续文')
 }
 const candidates=ranked.filter(h=>weight(h)>=Math.min(16,weight(ranked[0])*.4))
 add(technical[0]||candidates[0],'直接匹配')
 for(const phrase of phrases){
  const key=norm(phrase)
  if(!chosen.some(c=>norm(c.fragment.excerpt).includes(key)))add(technical.find(h=>norm(h.term)===key),'问题子项')
 }
 if(!chosen.length)return empty
 for(const hit of [...technical,...candidates]){
  if(!chosen.some(a=>a.d===hit.d))add(hit,'联合资料')
  if(chosen.length>=Math.ceil(limit/2))break
 }
 if(complex){
  for(const d of new Set(chosen.map(c=>c.d))){
   if(chosen.length>=5)break
   const related=technical.find(h=>h.d===d&&!chosen.some(c=>c.d===d&&c.chunk.i===h.i))
   if(related)add(related,'相关定理')
  }
  for(const term of prerequisites(q).slice(0,2)){
   const other=rank(term).find(h=>!chosen.some(c=>c.fragment.fragmentId===h.chunk?.fragmentId))
   if(other)add(other,'前置知识')
  }
 }
 const seeds=chosen.slice(0,2)
 for(const hit of candidates){
  if(chosen.length>=limit-(complex?2:1))break
  add(hit,'相关片段')
 }
 for(const {d,chunk} of seeds){
  const chunks=chunksFor(d)
  const n=chunks.findIndex(c=>c.i===chunk.i&&c.offset<=chunk.offset&&c.offset+c.excerpt.length>chunk.offset)
  if(n<0)continue
  for(const k of [n+1,n-1]){
   const c=chunks[k]
   if(!c||Math.abs(c.i-chunk.i)>1)continue
   if(c.i!==chunk.i&&(c.i===0||/^(recommended books|references|bibliography|contents|参考文献|目录)/i.test(c.excerpt.trim())))continue
   if(complex||c.i===chunk.i||/[,，：:＝=]$/.test(chunk.excerpt.trim()))include(d,c,'相邻上下文')
  }
 }
 for(const hit of candidates){
  if(chosen.length>=limit)break
  add(hit,'相关片段')
 }
 const fragments=chosen.map(c=>c.fragment)
 const {d,chunk:{i}}=chosen[0]
 return {d,i,p:d.pages[i],fragments,excerpt:fragments[0].excerpt}
}
