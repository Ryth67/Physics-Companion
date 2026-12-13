// Explicit sparse graph embeddings: a dimension per physics concept, shared
// by Chinese terms, English terms and unambiguous formula patterns.
// No network, neural runtime or model files. Never infer evidence without
// a term on the page. A relation alone is insufficient to cite a source.
const extra=[
 [['群速度','group velocity','包络','波包速度','dω/dk'],['色散关系','波包']],
 [['相位速度','相速度','phase velocity','等相面','ω/k'],['波动方程','色散关系']],
 [['散度','divergence','向外发散','∇·'],['矢量场','高斯定律']],
 [['旋度','curl','局部旋转','∇×'],['矢量场','斯托克斯定理']],
 [['干涉','interference','相干叠加'],['相位差','光程差']],
 [['衍射','diffraction','绕射'],['波动方程','惠更斯']],
 [['定态薛定谔方程','time-independent schrödinger','stationary schrödinger','hψ=eψ'],['哈密顿算符','能量本征值']],
 [['含时薛定谔方程','time-dependent schrödinger','量子态演化'],['哈密顿算符','波函数']],
 [['磁单极子','磁荷','magnetic monopole'],['高斯定律','磁场']],
 [['电势','电位','electric potential'],['电场','库仑定律']],
 [['规范变换','gauge transformation','规范自由度'],['电势','矢势']],
 [['库仑定律','库仑','coulomb'],['电荷','电场']],
 [['康普顿散射','compton scattering'],['能量守恒','动量守恒','光子']],
 [['哈密顿量','哈密顿算符','hamiltonian'],['能量守恒','拉格朗日量']],
 [['拉格朗日量','拉氏量','lagrangian'],['变分法','作用量']],
 [['传播子','propagator'],['格林函数','傅里叶变换']],
 [['高斯定律','gauss’s law',"gauss' law",'gauss law'],['电通量','散度']],
 [['法拉第定律','faraday','电磁感应'],['磁通量','旋度']],
 [['牛顿第二定律','f=ma','newton’s second law'],['合力','加速度']],
 [['胡克定律','hooke','f=-kx'],['弹力','位移']],
 [['能量守恒','conservation of energy','energy conservation'],['动能','势能']],
 [['动量守恒','conservation of momentum'],['冲量','动量']],
 [['欧姆定律','ohm’s law','u=ir'],['电阻','电流']],
 [['质能关系','e=mc²','e=mc^2'],['狭义相对论']],
 [['电磁波','electromagnetic wave'],['波动方程','麦克斯韦方程组']]
]
export function graphEmbedding(topics){
 const nodes=[...extra,...topics]
 const vocabulary=new Map(),incoming=new Map(),cache=new WeakMap()
 for(const [[name,...aliases],parents] of nodes){
  const terms=[name,...aliases]
  if(name==='坡印廷矢量')terms.push('能量流密度','电磁能流')
  for(const term of terms)vocabulary.set(term.toLowerCase().replace(/\s/g,''),name)
  for(const p of parents){
   if(!incoming.has(p))incoming.set(p,[])
   incoming.get(p).push(name)
  }
 }
 const escape=t=>t.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
 const pattern=new RegExp([...vocabulary.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|'),'gu')
 const byName=new Map(nodes.map(([names,parents])=>[names[0],parents]))
 function encode(text){
  const terms=new Map(),vector=new Map()
  for(const match of text.toLowerCase().replace(/\s/g,'').matchAll(pattern)){
   const name=vocabulary.get(match[0])
   if(!terms.has(name))terms.set(name,match[0])
   vector.set(name,Math.min(2,(vector.get(name)||0)+1))
  }
  for(const key of terms.keys()){
   for(const p of byName.get(key))if(!terms.has(p))vector.set(p,.2)
  }
  const length=Math.sqrt([...vector.values()].reduce((a,b)=>a+b*b,0))
  for(const [k,v] of vector)vector.set(k,v/length)
  return {terms,vector}
 }
 function related(text){
  const names=[...encode(text).terms.keys()]
  const parents=new Set(names.flatMap(n=>byName.get(n)))
  const next=new Set(names.flatMap(n=>incoming.get(n)||[]))
  return {names,parents:[...parents],next:[...next].filter(n=>!names.includes(n))}
 }
 function score(query,chunk){
  if(!query.terms.size)return
  if(!cache.has(chunk))cache.set(chunk,encode(chunk.excerpt))
  const doc=cache.get(chunk)
  let cosine=0,term
  for(const [k,v] of query.vector){
   cosine+=v*(doc.vector.get(k)||0)
   if(query.terms.has(k)&&doc.terms.has(k))term??=doc.terms.get(k)
  }
  if(term)return {term,cosine}
 }
 return {encode,related,score}
}
