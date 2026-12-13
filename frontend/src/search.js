import {graphEmbedding} from './physicsEmbedding'
import {chunksFor,documentVersion} from './chunks'
export {documentVersion}
import {courses} from './data'
export const url=(page,params={})=>(globalThis.location?.protocol==='file:'?'#':'')+'/'+page+'?'+new URLSearchParams(params)
export function params(){
 const loc=globalThis.location
 return Object.fromEntries(new URLSearchParams(loc?.protocol==='file:'?loc.hash.split('?')[1]:loc?.search))
}
export function readLink(d,i,term='',pos){
 const raw=d.pages[i]?.raw??d.pages[i]?.text??''
 const start=pos??raw.indexOf(term)
 const ref=term&&start>=0&&raw.startsWith(term,start)?{at:start,len:term.length}:{term,at:Math.max(0,start)}
 return url('knowledge',{doc:d.id,p:i+1,...ref,revision:documentVersion(d)})
}
const symbols={psi:'ψ',chi:'χ',eta:'η',xi:'ξ',kappa:'κ',varepsilon:'ε',varphi:'φ',infty:'∞',sum:'∑',approx:'≈',propto:'∝',omega:'ω',pi:'π',alpha:'α',beta:'β',gamma:'γ',theta:'θ',lambda:'λ',mu:'μ',nu:'ν',rho:'ρ',sigma:'σ',epsilon:'ε',delta:'δ',phi:'φ',tau:'τ',hbar:'ħ',partial:'∂',nabla:'∇',sqrt:'√',int:'∫',cdot:'',times:''}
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

// Terms identify related material, not mathematical equivalence.
const topics=[
 [['波动方程','wave equation','波动微分方程'],['麦克斯韦方程组','旋度','高斯定律']],
 [['坡印廷矢量','Poynting vector','能流密度'],['麦克斯韦方程组','能量守恒']],
 [['麦克斯韦方程组','麦克斯韦方程','Maxwell equations',"Maxwell’s equations"],['高斯定律','法拉第定律']],
 [['洛伦兹力','Lorentz force'],['磁场','电场']],
 [['傅里叶变换','傅立叶变换','Fourier transform','频谱'],['正交性','复指数','欧拉公式']],
 [['傅里叶级数','傅立叶级数','Fourier series'],['正交性','周期函数','狄利克雷条件']],
 [['分离变量法','变量分离法','separation of variables'],['边界条件','本征值','正交性']],
 [['拉普拉斯方程','Laplace equation','∇²φ=0'],['拉普拉斯算符','边界条件','分离变量法']],
 [['格林函数','Green function'],['狄拉克','边界条件','线性算符']],
 [['贝塞尔函数','Bessel function'],['柱坐标','分离变量法','正交性']],
 [['勒让德多项式','Legendre polynomial'],['球坐标','正交性']],
 [['留数定理','残数定理','residue theorem'],['洛朗级数','孤立奇点']],
 [['夫琅禾费衍射','远场衍射','Fraunhofer'],['惠更斯','光程差','傅里叶变换']],
 [['菲涅耳衍射','近场衍射','Fresnel diffraction'],['惠更斯','波前','光程差']],
 [['单缝衍射','single slit','衍射极小'],['相位差','夫琅禾费衍射','光程差']],
 [['双缝干涉','杨氏双缝','double slit','干涉条纹'],['光程差','相位差','相干性']],
 [['光栅方程','衍射光栅','diffraction grating'],['多缝干涉','光程差']],
 [['偏振','布儒斯特角','马吕斯定律','polarization'],['电场','反射定律']],
 [['折射定律','斯涅尔定律','Snell'],['折射率','费马原理']],
 [['薛定谔方程','Schrödinger','Schrodinger','定态方程'],['哈密顿算符','波函数','边界条件']],
 [['氢原子','氢光谱','hydrogen atom','玻尔模型'],['库仑势','角动量','能级','薛定谔方程']],
 [['无限深势阱','方势阱','potential well'],['薛定谔方程','归一化','边界条件']],
 [['不确定性原理','测不准关系','不确定关系'],['对易关系','标准差']],
 [['光电效应','photoelectric effect'],['光子','逸出功','能量守恒']],
 [['塞曼效应','Zeeman'],['自旋','磁矩','角动量']],
 [['德布罗意','物质波','λ=h/p'],['动量','普朗克常量']]
]
const graph=graphEmbedding(topics)
export const knowledgeLinks=graph.related
groups.push(...topics.map(([names])=>names))
export function prerequisites(q){
 const query=norm(q)
 return [...new Set([...graph.related(q).parents,...topics.filter(([names])=>names.some(name=>query.includes(norm(name)))).flatMap(([,terms])=>terms)])]
}
export function concepts(q){return groups.filter(g=>g.some(w=>norm(q).includes(norm(w)))).map(g=>g[0])}
const cache=new WeakMap()
function pageIndex(page){
 if(!cache.has(page)){
  const raw=page.raw??page.text
  const body=page.status?page.text:raw
  const index=normalized(raw)
  const clean=normalized(body)
  const start=index.value.indexOf(clean.value)
  // A table of contents is a useful navigation match but poor Tutor evidence.
  const contents=/^(?:table\s+of\s+)?(?:contents\b|目\s*录)/i.test(page.title||'')||
   /(?:^|\n)\s*(?:table\s+of\s+)?(?:contents\b|目\s*录)/i.test(body.slice(0,220))||
   (body.match(/(?:\.\s*){3,}\d+/g)||[]).length>=3||
   (body.match(/(?:^|\n)\s*\d+(?:\.\d+)+[^\n]{3,90}\s\d+\s*(?=\n|$)/g)||[]).length>=5
  cache.set(page,{...clean,body,contents,rawPositions:index.positions,start:Math.max(0,start)})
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
  if(/^(the|and|from|for|with|what|are|how|can|derive|show|compare|explain|that|why|does|into|this|is|of|to|in|on|an|by|as|or|be|at|we|it|if|use|using)$/i.test(word))continue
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
const grouped=new WeakMap()
function byPageFor(doc){
 const chunks=chunksFor(doc)
 if(grouped.has(chunks))return grouped.get(chunks)
 const pages=doc.pages.map(()=>[])
 for(const chunk of chunks)pages[chunk.i].push(chunk)
 grouped.set(chunks,pages)
 return pages
}
function locateChunk(chunks,pos){
 let lo=0,hi=chunks.length
 while(lo+1<hi){
  const mid=(lo+hi)>>1
  if(chunks[mid].offset<=pos)lo=mid
  else hi=mid
 }
 return chunks[lo]
}
function hitAt(d,i,term,offset,score,exact=false){
 const p=d.pages[i]
 const index=pageIndex(p)
 const raw=p.raw??p.text
 const pos=index.rawPositions[index.start+offset]??0
 const chunk=locateChunk(byPageFor(d)[i],pos)
 const relevance=exact?'精确匹配':score>=44?'高度相关':score>=8?'相关':score>1?'弱相关':'章节匹配'
 if(index.contents&&score>1)score=Math.max(2,score*.08)
 const method=exact?(/[=∇∂ωψλħ\\]/i.test(term)?'公式精确':'原文精确'):score===1?'章节':'关键词与术语'
 return {d,p,i,score,term,pos,chunk,relevance,exact,method,excerpt:raw.slice(Math.max(0,pos-38),pos+Math.max(118,term.length))}
}
export function retrieve(docs,q,{allChunks=false,hybrid=true}={}){
 const query=norm(q.trim())
 if(!query)return []
 const terms=termsFor(q.trim())
 const embedding=hybrid?graph.encode(q):null
 const hits=[]
 for(const d of docs){
  const meta=norm([d.name,d.type,courses[d.course]?.chapters[d.chapter],d.classification?.primary,...(d.classification?.fields||[]),...(d.classification?.terms||[])].join(' '))
  const results=new Map()
  const sections=byPageFor(d)
  function record(hit){
   const key=allChunks&&hit.chunk?hit.chunk.fragmentId:hit.i
   const previous=results.get(key)
   if(!previous||hit.score>previous.score)results.set(key,hit)
  }
  d.pages.forEach((p,i)=>{
   const {value,body,positions,start,rawPositions}=pageIndex(p)
   const scores=new Map()
   for(const [k,{word,weight}] of terms){
    // Match over a whole page, even when a formula crosses a chunk boundary.
    let at=value.indexOf(k)
    while(at>=0){
     if(k.length===1&&/[a-z]/.test(k)&&(/[a-z]/i.test(body[positions[at]-1]||'')||/[a-z]/i.test(body[positions[at]+1]||''))){
      at=value.indexOf(k,at+1)
      continue
     }
     const chunk=locateChunk(sections[i],rawPositions[start+at])
     if(!chunk)break
     const item=scores.get(chunk)??{score:0,best:0}
     item.score+=weight
     if(weight>item.best)Object.assign(item,{term:word,best:weight,offset:at})
     scores.set(chunk,item)
     if(sections[i].length===1)break
     let next=at+1
     while(next<value.length&&rawPositions[start+next]<chunk.offset+chunk.excerpt.length)next++
     at=value.indexOf(k,next)
    }
   }
   if(embedding?.terms.size){
    for(const chunk of sections[i]){
     const match=graph.score(embedding,chunk)
     if(!match)continue
     let item=scores.get(chunk)
     if(!item){
      const at=norm(chunk.excerpt).indexOf(norm(match.term))
      if(at<0)continue
      const rawAt=chunk.offset+normalized(chunk.excerpt).positions[at]
      const offset=rawPositions.indexOf(rawAt)-start
      if(offset<0||!value.startsWith(norm(match.term),offset))continue
      item={score:0,best:0,offset,term:match.term}
      scores.set(chunk,item)
     }
     item.cosine=match.cosine
    }
   }
   for(const item of scores.values()){
    const exact=item.best===120
    const score=(exact?120:0)+Math.min(110,item.score-(exact?120:0))+(p.corrected?2:0)
    const hit=hitAt(d,i,item.term,item.offset,score+Math.round((item.cosine||0)*45),exact)
    if(item.cosine&&!exact)hit.method=item.score?'术语 + 本地概念向量':'本地概念向量'
    record(hit)
   }
   if(!scores.size&&query.length>1&&(meta.includes(query)||norm(sections[i][0]?.chapter||'').includes(query)))record(hitAt(d,i,'',0,1))
   if(!i||query.length<2||query.length>160||!value)return
   const prev=pageIndex(d.pages[i-1])
   const tail=prev.value.slice(1-query.length)
   const at=(tail+value.slice(0,query.length-1)).indexOf(query)
   if(at<0)return
   const split=tail.length-at
   record({...hitAt(d,i-1,query.slice(0,split),prev.value.length-split,180,true),adjacent:i,method:'跨页精确'})
   record({...hitAt(d,i,query.slice(split),0,180,true),adjacent:i-1,method:'跨页精确'})
  })
  hits.push(...results.values())
 }
 return hits.sort((a,b)=>Number(b.exact)-Number(a.exact)||b.score-a.score||Number(!!a.d.src)-Number(!!b.d.src))
}
