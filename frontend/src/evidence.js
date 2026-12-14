import {chunksFor} from './chunks'
import {assessOcr} from './batch'

// Bibliographic signals, never proof of authorship. Do not use the filename.
export function provenance(doc){
 if(doc.sourceType==='Pasted Text')return {kind:'用户粘贴资料',scope:'来源自述，尚未认证',rank:0,evidence:[doc.sourceNote].filter(Boolean)}
 const front=doc.pages.slice(0,3).filter(p=>!p.ocr||p.corrected||!uncertain(p)).map(p=>p.text).join('\n').slice(0,4500).split(/参考文献|References\b/i)[0]
 const author=front.match(/(?:作者|主编|授课教师|主讲|Author)\s*[:：]\s*([^\n，；]{2,60})/i)?.[1]||doc.documentAuthor
 const publisher=front.match(/[一-鿿]{2,20}出版社|[A-Z][a-z]+ University Press/)?.[0]
 const institution=front.match(/[一-鿿]{2,12}大学|[A-Z][a-z]+ University/)?.[0]
 const isbn=front.match(/\bISBN[:： \-]*[\dX][\dX -]{8,19}/i)?.[0]
 const doi=front.match(/\b10\.\d{4,9}\/[\w./-]+/i)?.[0]
 const notes=/个人笔记|学习笔记|我的笔记/.test(front.slice(0,180))
 let kind='来源未知',scope='仅作线索',rank=0
 if(notes)kind='个人笔记'
 else if(publisher&&(isbn||author)){kind='出版物';scope='基础理论';rank=3}
 else if(doi&&author){kind='学术论文';scope='论文研究范围';rank=3}
 else if(institution&&/课程官网|官方课程|公开课|\.edu\.cn\//i.test(front)){kind='高校课程资料';scope='课程内容';rank=2}
 else if(author&&/教师讲义|授课教师|主讲|课程讲义/.test(front)){kind='教师讲义';scope='课程要求';rank=1}
 const evidence=[author,publisher,institution,isbn,doi].filter(x=>typeof x==='string')
 return {kind,scope,rank,evidence,author,identifier:doi||isbn?.replace(/\D/g,''),title:doc.documentTitle}
}
function uncertain(p){
 return !p.corrected&&(p.quality==='疑似乱码'||p.quality==='识别存疑'||p.status==='failed'||
  (p.ocr&&assessOcr(p.text,p.ocrConfidence).length>0))
}
const compact=s=>s.replace(/\s/g,'').replaceAll('−','-')
function claims(chunk){
 const out=[]
 const raw=chunk.excerpt
 // Only compare explicit scopes. Unknown notation or assumptions stay unresolved.
 const scope=Array.from(raw.matchAll(/(?:适用条件|条件|定义|假设|约定|前提|模型|专题)\s*[:：]\s*[^\n。；]{1,100}/g),m=>compact(m[0])).sort().join('|')
 const add=(quote,at,lhs,rhs,math)=>{
  if(out.length>=12)return
  out.push({quote,offset:chunk.offset+at,key:scope&&scope+'|'+compact(lhs),rhs:compact(rhs),math,
   fragmentId:chunk.fragmentId,page:chunk.page,revision:chunk.revision,docId:chunk.docId})
 }
 for(const m of raw.matchAll(/(?:\$\$?|\\\[|\\\()([^$\n]{1,240}?)(?:\$\$?|\\\]|\\\))|(?:^|[：:，。；\n])\s*([a-zA-Zα-ωΑ-Ω\\(][^\n。；，$]{0,239})/gm)){
  const expr=(m[1]||m[2]).trim()
  const parts=expr.split(/[=≡]/)
  if(parts.length===2&&parts.every(x=>x.trim())&&!/[一-鿿]/.test(expr))
   add(expr,m.index+m[0].indexOf(expr),parts[0],parts[1],expr)
 }
 for(const m of raw.matchAll(/(?:结论|定理|规律)[：:]\s*([^\n。；]{4,160})/g)){
  const sentence=m[1]
  if(sentence.includes('='))continue
  const key=sentence.replace(/不守恒|守恒|增加|减小|增大|降低|不变|改变/g,'#')
  add(sentence,m.index+m[0].indexOf(sentence),key,sentence,null)
 }
 return out
}
function incompatible(a,b){
 const x=a.rhs,y=b.rhs
 if(!a.math)return x!==y&&/守恒|增加|减小|增大|降低|不变|改变/.test(x)
 return x==='-'+y||y==='-'+x||(/^-?\d+(\.\d+)?$/.test(x)&&/^-?\d+(\.\d+)?$/.test(y)&&Number(x)!==Number(y))
}
function distinct(a,b){
 if(!a.rank||!b.rank||a.title&&a.title===b.title||a.identifier&&a.identifier===b.identifier)return false
 return !!(a.author&&b.author&&compact(a.author)!==compact(b.author))
}
export function evidenceIndex(docs,checks=new Map()){
 const groups=new Map(),index=new Map(),expressions=new Set()
 for(const doc of docs){
  if(doc.src)continue
  const source=provenance(doc)
  const pages=doc.pages.map(p=>({source,claims:[],status:uncertain(p)?'识别存疑':'尚未验证'}))
  index.set(doc.id,pages)
  for(const chunk of chunksFor(doc)){
   const page=pages[chunk.i]
   if(page.status==='识别存疑')continue
   for(const claim of claims(chunk)){
    claim.source=source
    page.claims.push(claim)
    if(claim.math)expressions.add(claim.math)
    if(!claim.key)continue
    if(!groups.has(claim.key))groups.set(claim.key,[])
    groups.get(claim.key).push(claim)
   }
  }
 }
 for(const entries of groups.values())entries.sort((a,b)=>b.source.rank-a.source.rank)
 for(const pages of index.values())for(const page of pages){
  if(!page.claims.length)continue
  for(const c of page.claims){
   const check=checks.get(c.math)
   c.check=check
   c.links=[]
   let conflict=check?.status==='存在不一致',support=false
   for(const peer of groups.get(c.key)||[]){
    if(peer.docId===c.docId)continue
    const clash=incompatible(c,peer)
    if(!clash&&c.rhs!==peer.rhs)continue
    const independent=distinct(c.source,peer.source)
    conflict||=clash
    support||=independent&&!clash
    if(c.links.length<5||clash&&!c.links.some(x=>x.clash)){
     const {docId,page,revision,fragmentId,quote,offset,source}=peer
     c.links.push({docId,page,revision,fragmentId,quote,offset,source,clash,independent})
    }
   }
   c.status=conflict?'存在争议':check?.status==='已通过符号验证'?'已验证':support?'多源支持':'尚未验证'
  }
  const states=page.claims.map(c=>c.status)
  page.status=states.includes('存在争议')?'存在争议':states.includes('尚未验证')?'尚未验证':states.includes('多源支持')?'多源支持':'已验证'
 }
 return {index,expressions}
}
