import {chapterAt} from './classification'
import {courses} from './data'

export function documentVersion(doc){
 return doc.revision|| (doc.src?'sample-v1':'legacy-'+doc.id)
}

const cached=new WeakMap()
function limitFor(raw,start){
 const end=start+550
 if(end>=raw.length)return raw.length
 // Prefer a paragraph, then a sentence, and avoid splitting a surrogate pair.
 const window=raw.slice(start+285,end)
 const paragraph=window.lastIndexOf('\n')
 if(paragraph>=0)return start+286+paragraph
 const stop=Math.max(...['。','！','？','；','. '].map(mark=>window.lastIndexOf(mark)))
 if(stop>=0)return start+286+stop
 return /[\uD800-\uDBFF]/.test(raw[end-1])?end-1:end
}

// Derived only. Existing IndexedDB records need no migration. Edited page
// offsets address the verified transcript, never the unaligned PDF text.
export function chunksFor(d){
 const revision=documentVersion(d)
 const entry=cached.get(d)
 if(entry?.revision===revision&&entry.pages===d.pages)return entry.chunks
 const chunks=[]
 let chapter=courses[d.course]?.chapters[d.chapter]||'未分类'
 d.pages.forEach((p,i)=>{
  const raw=p.raw??p.text??''
  if(p.title&&/^(第[一二三四五六七八九十百\d]+章|chapter\s+\d+)/i.test(p.title))chapter=p.title
  const sourceKind=p.corrected?'corrected':p.ocr?'ocr':'original'
  const formulas=p.formulas??(p.formula?[p.formula]:[])
  for(let offset=0,end;offset<raw.length;offset=end){
   end=limitFor(raw,offset)
   const excerpt=raw.slice(offset,end)
   if(!excerpt.trim())continue
   chunks.push({
    docId:d.id,revision,fragmentId:[d.id,revision,i+1,offset,excerpt.length].join(':'),
    chapter:chapterAt(d,i)||chapter,title:p.title,page:i+1,i,offset,excerpt,ordinal:chunks.length,sourceKind,
    originalText:sourceKind==='original'?excerpt:null,
    originalPageText:p.originalRaw??raw,
    correctedText:p.corrected?excerpt:null,
    formulas:formulas.filter(f=>raw.length<=550||excerpt.includes(f))
   })
  }
 })
 cached.set(d,{revision,pages:d.pages,chunks})
 return chunks
}
