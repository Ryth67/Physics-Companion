import {courses} from './data'
export const url=(page,params={})=>(globalThis.location?.protocol==='file:'?'#':'')+'/'+page+'?'+new URLSearchParams(params)
export function params(){
 const loc=globalThis.location
 return Object.fromEntries(new URLSearchParams(loc?.protocol==='file:'?loc.hash.split('?')[1]:loc?.search))
}
export const readLink=(d,i,term='')=>url('knowledge',{doc:d.id,p:i+1,term})
export const norm=s=>s.toLowerCase().replace(/[−–]/g,'-').replace(/\\omega/g,'ω').replace(/\\pi/g,'π').replace(/[\s$·*{}]/g,'')
const groups=[['回复力','恢复力','胡克定律','弹力','F=-kx'],['振动周期','振荡周期','周期','振动一次','振动一周','角频率','ω'],['加速度','加速方向','动力学方程','牛顿第二定律','F=ma'],['动量守恒','总动量不变'],['电磁波','麦克斯韦','Maxwell'],['简谐振动','简谐运动','弹簧振子'],['能量守恒','机械能','动能','势能']]
export function concepts(q){return groups.filter(g=>g.some(w=>norm(q).includes(norm(w)))).map(g=>g[0])}
export function retrieve(docs,q){
 if(!q.trim()||!norm(q))return []
 const words=q.replace(/为什么|如何|什么|怎么|能否|请问|求解|计算|推导|解释|哪些|有关|一下|公式|[的是了与和吗？?，。]/g,' ').match(/[\u4e00-\u9fff]{2,}|[a-zA-Zωπ]+[=+\-*/a-zA-Zωπ\d]*/g)||[]
 const terms=new Map([[q.trim(),100]])
 for(const word of words){
  if(!terms.has(word))terms.set(word,30)
  for(let j=0;j<word.length-1;j++)if(!terms.has(word.slice(j,j+2)))terms.set(word.slice(j,j+2),3)
 }
 for(const g of groups)if(g.some(w=>norm(q).includes(norm(w))))for(const w of g)if(!terms.has(w))terms.set(w,10)
 const hits=[]
 for(const d of docs)d.pages.forEach((p,i)=>{
  const text=p.raw||p.text, body=norm(text), meta=norm(d.name+' '+d.type+' '+courses[d.course].chapters[d.chapter])
  let score=0,term='',best=0
  for(const [w,weight] of terms){
   const k=norm(w)
   if(k&&body.includes(k)){
    score+=weight
    if(weight>best){term=w;best=weight}
   }
  }
  if(!term&&meta.includes(norm(q)))score=1
  if(!score)return
  const index=body.indexOf(norm(term))
  let pos=0,count=0
  while(pos<text.length&&count<index)count+=norm(text[pos++]).length
  const excerpt=text.slice(Math.max(0,pos-38),pos+118)
  hits.push({d,p,i,score,term,excerpt,pos})
 })
 const ranked=hits.sort((a,b)=>b.score-a.score||Number(!!a.d.src)-Number(!!b.d.src))
 return ranked.some(h=>h.score>=100)?ranked.filter(h=>h.score>=100):ranked
}
