import {courses} from './data'
export const url=(page,params={})=>(globalThis.location?.protocol==='file:'?'#':'')+'/'+page+'?'+new URLSearchParams(params)
export function params(){
 const loc=globalThis.location
 return Object.fromEntries(new URLSearchParams(loc?.protocol==='file:'?loc.hash.split('?')[1]:loc?.search))
}
export function documentVersion(doc){
 return doc.revision|| (doc.src?'sample-v1':'legacy-'+doc.id)
}

export const readLink=(d,i,term='')=>url('knowledge',{doc:d.id,p:i+1,term,revision:documentVersion(d)})
const symbols={omega:'ω',pi:'π',alpha:'α',beta:'β',gamma:'γ',theta:'θ',lambda:'λ',mu:'μ',nu:'ν',rho:'ρ',sigma:'σ',epsilon:'ε',delta:'δ',phi:'φ',tau:'τ',hbar:'ℏ',partial:'∂',nabla:'∇',sqrt:'√',int:'∫',cdot:'',times:''}
const tokenPattern=/\\[a-zA-Z]+|[\s$·*×{}^_]|./gu
export function normalized(text){
 let value=''
 const positions=[]
 for(const match of text.matchAll(tokenPattern)){
  const token=match[0].normalize('NFKC').toLowerCase()
  const part=token.startsWith('\\')?(symbols[token.slice(1)]??token):token.replace(/[−–]/g,'-').replace(/[\s$·*×{}^_]/g,'')
  value+=part
  for(let j=0;j<part.length;j++)positions.push(match.index)
 }
 return {value,positions}
}
export const norm=s=>normalized(s).value
const groups=[['回复力','恢复力','胡克定律','弹力','F=-kx'],['振动周期','振荡周期','周期','振动一次','振动一周','角频率','ω'],['加速度','加速方向','动力学方程','牛顿第二定律','F=ma'],['动量守恒','总动量不变'],['电磁波','麦克斯韦','Maxwell'],['简谐振动','简谐运动','弹簧振子'],['能量守恒','机械能','动能','势能']]
export function concepts(q){return groups.filter(g=>g.some(w=>norm(q).includes(norm(w)))).map(g=>g[0])}
const cache=new WeakMap()
function pageIndex(page){
 if(!cache.has(page)){
  const raw=page.raw??page.text
  const body=page.status?page.text:raw
  const index=normalized(raw)
  const clean=normalized(body)
  const start=index.value.indexOf(clean.value)
  cache.set(page,{...clean,body,rawPositions:index.positions,start:Math.max(0,start)})
 }
 return cache.get(page)
}

function termsFor(q){
 const terms=new Map()
 function add(word,weight){
  const key=norm(word)
  if(key&&(!terms.has(key)||terms.get(key).weight<weight))terms.set(key,{word,weight})
 }
 add(q,120)
 if(norm(q).length<=1)return terms
 const words=q.replace(/为什么|如何|什么|怎么|能否|请问|求解|计算|推导|解释|哪些|有关|一下|公式|[的是了与和吗？?，。]/g,' ').match(/[\u4e00-\u9fff]{2,}|[a-zA-Zωπ]+[=+\-*/a-zA-Zωπ\d]*/g)||[]
 for(const word of words){
  if(word.length<2)continue
  add(word,word.length>=3?34:14)
  if(!/[\u4e00-\u9fff]/.test(word))continue
  for(let j=0;j<word.length-1;j++)add(word.slice(j,j+2),3)
 }
 const query=norm(q)
 for(const group of groups){
  const present=group.filter(w=>query.includes(norm(w)))
  if(!present.length)continue
  for(const w of present)add(w,44)
  for(const w of group)if(norm(w).length>1)add(w,8)
 }
 return terms
}
function hitAt(d,i,term,offset,score){
 const p=d.pages[i]
 const index=pageIndex(p)
 const raw=p.raw??p.text
 const pos=index.rawPositions[index.start+offset]??0
 return {d,p,i,score,term,pos,excerpt:raw.slice(Math.max(0,pos-38),pos+Math.max(118,term.length))}
}
export function retrieve(docs,q){
 const query=norm(q.trim())
 if(!query)return []
 const terms=termsFor(q.trim())
 const hits=[]
 for(const d of docs){
  const meta=norm(d.name+' '+d.type+' '+courses[d.course].chapters[d.chapter])
  const byPage=new Map()
  function record(hit){
   if(!byPage.has(hit.i)||hit.score>byPage.get(hit.i).score)byPage.set(hit.i,hit)
  }
  d.pages.forEach((p,i)=>{
   const {value,body,positions}=pageIndex(p)
   let score=0,term='',best=0,offset=0
   for(const [k,{word,weight}] of terms){
    let at=value.indexOf(k)
    if(k.length===1&&/[a-z]/.test(k)){
     while(at>=0&&(/[a-z]/i.test(body[positions[at]-1]||'')||/[a-z]/i.test(body[positions[at]+1]||'')))at=value.indexOf(k,at+1)
    }
    if(at<0)continue
    score+=weight
    if(weight>best){term=word;best=weight;offset=at}
   }
   if(!score&&meta.includes(query)&&query.length>1)score=1
   if(score)record(hitAt(d,i,term,offset,score))
   if(!i||query.length<2||query.length>160||!value) return
   const prev=pageIndex(d.pages[i-1])
   const tail=prev.value.slice(1-query.length)
   const at=(tail+value.slice(0,query.length-1)).indexOf(query)
   if(at<0)return
   const split=tail.length-at
   record({...hitAt(d,i-1,query.slice(0,split),prev.value.length-split,180),adjacent:i})
   record({...hitAt(d,i,query.slice(split),0,180),adjacent:i-1})
  })
  hits.push(...byPage.values())
 }
 return hits.sort((a,b)=>b.score-a.score||Number(!!a.d.src)-Number(!!b.d.src))
}
