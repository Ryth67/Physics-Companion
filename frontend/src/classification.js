const profiles={
 '光学':['干涉|interference','衍射|diffraction|fraunhofer','偏振|polarization|polarisation','波片|wave plate|waveplate|retardation','折射|refraction','惠更斯|huygens','光栅|grating','相干|coherence','折射率|refractive index','光程|optical path','sinc|sinθ','爱里斑|爱里圆|airy disk','单缝|single slit','波前|wavefront','菲涅耳|菲涅尔|fresnel'],
 '数学物理方法':['傅里叶|傅立叶|fourier','正交|orthogonality','积分变换|频域|空间频率|integral transform|spatial frequency','格林函数|green function','留数|residue','贝塞尔|bessel','勒让德|legendre','分离变量|separation of variables','边值问题|boundary value','斯特姆|sturm','本征函数|eigenfunction','展开系数|频谱|fourier coefficient|frequency spectrum'],
 '原子物理':['氢原子|hydrogen atom','原子光谱|atomic spectra|spectral line','塞曼|zeeman','斯塔克|stark effect','精细结构|fine structure','自旋轨道|spin-orbit','玻尔|bohr','核外电子|atomic orbitals','跃迁|transition selection rules','里德伯|rydberg','束缚态|bound state'],
 '电磁学':['麦克斯韦|maxwell','高斯定律|gauss law|gauss’s law','静电场|electrostatics','电磁感应|electromagnetic induction','洛伦兹力|lorentz force','坡印廷|poynting','矢势|vector potential','电通量|electric flux','磁感应|magnetic field','磁场|magnetostatics','电磁波|electromagnetic wave','法拉第|faraday','∇×'],
 '经典力学':['拉格朗日|lagrangian','哈密顿|hamiltonian','正则变换|canonical transformation','广义坐标|generalized coordinates','泊松括号|poisson bracket','最小作用量|least action','刚体|rigid body','中心力|central force','广义动量|generalized momentum'],
 '热力学与统计物理':['熵|entropy','配分函数|partition function','系综|ensemble','玻尔兹曼|boltzmann','热力学|thermodynamics','自由能|free energy','卡诺|carnot','内能|internal energy','化学势|chemical potential','吉布斯|gibbs'],
 '量子力学':['薛定谔|schrödinger|schrodinger','波函数|wavefunction|wave function','对易|commutator','希尔伯特|hilbert','不确定性|uncertainty principle','量子态|quantum state','测量算符|operator eigenvalues','纠缠|entanglement','简并|degenerate states','微扰|perturbation theory','ħ'],
 '普通物理':['质点|particle motion','牛顿定律|牛顿第二定律|newton’s laws','动量守恒|conservation of momentum','能量守恒|conservation of energy','简谐振动|harmonic oscillator','胡克定律|hooke','速度|velocity','加速度|acceleration','重力|gravity','万有引力|gravitation']
}
const formulaEvidence={
 '光学': /sinc|sin\s*θ|\\sin\s*\\theta/,
 '数学物理方法': /\\mathcal\{f\}|\\exp\s*\(?\s*-i\s*[kxω]/i,
 '原子物理': /rydberg|1\s*\/\s*n[²2^]/,
 '电磁学': /∇\s*[×·]\s*[ebdh]|\\nabla\s*\\(?:times|cdot)\s*[ebdh]/,
 '经典力学': /\\frac\{\\partial\s*l\}|\\dot\{q\}/i,
 '热力学与统计物理': /e\s*\^\s*\{?\s*[-−]\s*(?:β|\\beta)/,
 '量子力学': /ħ|\\hbar/
}
export const fields=[...Object.keys(profiles),'其他']
const clean=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[’']/g,'').replace(/[\u00ad\u0000-\u0008]/g,'')
const definitions=Object.entries(profiles).map(([name,groups])=>[name,groups.map(group=>{
 const aliases=group.split('|')
 return [aliases[0],aliases.map(alias=>{
  const normalized=clean(alias).replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+')
  return new RegExp(/^[a-z]/i.test(alias)?'\\b'+normalized+'\\b':normalized,'i')
 })]
})])
const heading=/^(?:第[一二三四五六七八九十百\d]+[章节]|(?:chapter|section|lecture)\s+\d+|§\s*\d|\d+(?:\.\d+)+(?:[.)])?\s+|#{1,4}\s+)/i
const match=(patterns,text)=>patterns.some(pattern=>pattern.test(text))

export function classify(doc){
 const pages=doc.pages.map((page,p)=>({p,text:clean(page.quality==='疑似乱码'&&!page.ocr&&!page.corrected?'':page.text??page.raw),lines:(page.quality==='疑似乱码'&&!page.ocr&&!page.corrected?'':page.raw??page.text??'').split('\n')}))
 const length=pages.reduce((total,page)=>total+page.text.replace(/\s/g,'').length,0)
 const titles=pages.flatMap(({p,lines})=>lines.filter(line=>heading.test(line.trim())).map(line=>({page:p+1,title:line.trim().replace(/^#+\s*/, '').slice(0,120)})))
 const candidates=[...(doc.outline||[]),...titles]
 const headings=candidates.filter((item,i)=>candidates.findIndex(earlier=>earlier.title===item.title)===i).slice(0,32).sort((a,b)=>a.page-b.page)
 const front=clean(doc.documentTitle||pages[0]?.lines.slice(0,8).join(' '))
 const outline=clean(headings.map(item=>item.title).join(' '))
 const formulas=clean(doc.pages.flatMap(page=>page.formulas??(page.formula?[page.formula]:[])).join('\n'))
 const ranks=definitions.map(([name,groups])=>{
  const terms=[]
  let score=0,body=0
  const coverage=new Set()
  for(const [term,patterns] of groups){
   const hits=pages.filter(page=>match(patterns,page.text))
   if(hits.length){
    body++
    terms.push(term)
    hits.forEach(hit=>coverage.add(hit.p))
    score+=3+Math.min(3,hits.length-1)
   }
   if(match(patterns,front)||match(patterns,outline))score+=1.5
   if(match(patterns,formulas))score+=1.5
   if(match(patterns,clean(doc.name)))score+=.5
  }
  if(formulaEvidence[name]?.test(formulas))score+=2
  return {name,score,body,coverage:coverage.size,terms}
 }).filter(rank=>rank.body>=3).sort((a,b)=>b.score-a.score||b.body-a.body)
 const [top,second]=ranks
 const known=length>=100&&top
 const confidence=known?(top.body>=5&&top.score>=16&&(!second||top.score-second.score>=4)?'high':'medium'):'low'
 const related=known?ranks.filter(rank=>rank.score>=top.score*.53).slice(0,4):[]
 return {schema:1,primary:known?top.name:'其他',fields:related.map(rank=>rank.name),confidence,
  status:confidence==='high'?'auto':'pending',method:'local',ocrRemaining:doc.pages.filter(p=>p.ocrCandidate&&!p.ocr&&!p.corrected).length,headings,terms:[...new Set(related.flatMap(rank=>rank.terms))].slice(0,24)}
}

export function chapterAt(doc,index){
 return doc.classification?.chapter||doc.classification?.headings?.findLast(item=>item.page<=index+1)?.title
}

export function validClassification(value){
 return value?.schema===1&&fields.includes(value.primary)&&Array.isArray(value.fields)&&value.fields.every(field=>fields.includes(field))&&
  ['high','medium','low'].includes(value.confidence)&&['auto','pending','confirmed','manual'].includes(value.status)&&
  ['local','ai','manual'].includes(value.method)&&Array.isArray(value.headings)&&value.headings.every(h=>Number.isInteger(h?.page)&&h.page>=1&&typeof h.title==='string')&&
  Array.isArray(value.terms)&&value.terms.every(term=>typeof term==='string')&&(value.chapter==null||typeof value.chapter==='string')
}

export const reviewKey='pc-auto-classification'
export function reviewEnabled(){
 try{return window.localStorage.getItem(reviewKey)!=='off'}catch{return false}
}
export async function automaticReview(doc,enabled=reviewEnabled()){
 const local=doc.classification
 if(!enabled||local?.method!=='local'||!['pending','auto'].includes(local.status))return local
 try{return await refineClassification(doc,local)}catch{return local}
}
function excerpt(text){
 return text.slice(0,420).replace(/[\w.+-]+@[\w.-]+|(?:\+?86[- ]?)?1[3-9]\d{9}|(?:姓名|学号|电话|邮箱|地址|身份证)[：: ]+\S+/g,'…')
}
export async function refineClassification(doc,local){
 const readable=doc.pages.filter(page=>(page.text??'').trim()&&page.quality!=='识别存疑'&&(page.quality!=='疑似乱码'||page.corrected))
 if(readable.reduce((size,page)=>size+page.text.replace(/\s/g,'').length,0)<1)return local
 const count=Math.min(12,readable.length)
 if(!count)return local
 const excerpts=Array.from({length:count},(_,i)=>excerpt(readable[Math.round(i*(readable.length-1)/Math.max(1,count-1))].text))
 const result=await fetch('/api/classify',{method:'POST',headers:{'Content-Type':'application/json','X-Physics-Client':'workspace'},
  signal:AbortSignal.timeout(25000),body:JSON.stringify({title:excerpt(doc.documentTitle||doc.name).slice(0,160),headings:local.headings.slice(0,20).map(h=>excerpt(h.title).slice(0,120)),excerpts})})
 if(!result.ok)throw Error('在线复核不可用，已保留本地分类')
 const ai=await result.json()
 if(!fields.includes(ai.primary)||!Array.isArray(ai.fields)||!ai.fields.every(f=>fields.includes(f))||!['high','medium','low'].includes(ai.confidence))
  throw Error('在线分类格式无效，已保留本地分类')
 const agreed=local.primary===ai.primary&&local.confidence!=='low'
 const primary=ai.confidence==='low'?local.primary:ai.primary
 // A model disagreement is a candidate for review, never a high-confidence decision.
 return {...local,primary,fields:[...new Set([primary,...local.fields,...ai.fields])].filter(f=>f!=='其他').slice(0,5),
  confidence:agreed?local.confidence:ai.confidence==='low'?local.confidence:'medium',
  status:agreed&&local.confidence==='high'?'auto':'pending',method:'ai'}
}
