import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const {retrieve}=await vite.ssrLoadModule('/src/search.js')
 const doc=(id,texts)=>({id,name:id+'.pdf',course:0,chapter:0,type:'教材',pages:texts.map(text=>({raw:text,text,title:text.split('\n')[0]}))})
 const lesson=doc('p',[
  '第一章 波动\n群速度 group velocity 是包络传播速率。v_g=dω/dk',
  '相位速度 phase velocity 是等相面移动速度。v_p=ω/k',
  '傅里叶级数 Fourier series 展开周期函数。',
  '傅里叶变换 Fourier transform 将函数映至频域。',
  '第二章 量子力学\n含时薛定谔方程 描述量子态的演化。',
  '定态薛定谔方程 Hψ=Eψ',
  '第三章 电磁学\n散度 divergence 描述源强。',
  '旋度 curl 描述矢量场的局部旋转。',
  '第四章 光学\n双缝干涉 interference 源于相干叠加。',
  '单缝衍射 diffraction 的中央极大。',
  '第五章 力学\n回复力 F = -kx','牛顿第二定律 F=ma',
  '德布罗意 λ=h/p','物质的波动性与波函数相关。'
 ])
 const optics=doc('o',['叠加 coherent interference','单狭缝远场光强分布 single slit diffraction'])
 const lab=[
  ...['群速度','相位速度','傅里叶级数','傅里叶变换','含时薛定谔方程','定态薛定谔方程','散度','旋度','干涉','单缝衍射','F=−kx','F=ma','\\lambda=h/p'].map((q,i)=>[q,['p:'+ (i+1)]]),
  ['波包包络以什么速度前进',['p:1']],['等相面传播的速率',['p:2']],['矢量场从一点向外发散的程度',['p:7']],['怎样描述场的局部旋转',['p:8']],
  ['Hψ=Eψ',['p:6']],['比较傅里叶变换和单缝衍射',['p:4','p:10','o:2']],['推导单缝衍射的远场光强',['p:10','o:2']]
 ]
 const benchmark=(docs,queries)=>{
  for(const hybrid of [false,true]){
   const start=performance.now()
   const run=()=>queries.map(([q])=>retrieve(docs,q,{hybrid}).slice(0,5).map(h=>h.d.id+':'+(h.i+1)))
   const first=run(),warm=performance.now()
   for(let i=0;i<5;i++)run()
   const ms=(performance.now()-warm)/5/queries.length
   let top=0,found=0,total=0
   queries.forEach(([q,gold],i)=>{
    const ok=gold.includes(first[i][0]);top+=Number(ok)
    if(!ok)console.log('Miss',q,first[i])
    found+=gold.filter(g=>first[i].includes(g)).length
    total+=gold.length
    if(docs[0]===lesson&&i<13)assert.ok(ok,q)
   })
   if(docs[0]===lesson&&hybrid){assert.equal(top,queries.length);assert.equal(found,total)}
   console.log({hybrid,top,count:queries.length,found,total,warmMeanMs:ms,firstBatchMs:warm-start})
  }
 }
 benchmark([lesson,optics],lab)
 if(process.argv.includes('--public')){
  const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs')
  const {pdfOptions,pageText}=await vite.ssrLoadModule('/src/documents.js')
  const books=[]
  for(const id of ['em','qft']){
   const pdf=await getDocument({...pdfOptions,data:new Uint8Array(readFileSync('../output/pdf/pc04-'+id+'.pdf'))}).promise
   const texts=[]
   for(let i=1;i<=pdf.numPages;i++)texts.push(await pageText(await pdf.getPage(i)))
   books.push(doc(id,texts));await pdf.destroy()
  }
  // Independently check English terms in original pages, excluding contents/front matter.
  const cases=[
   ['Poynting vector','poynting vector'],['推导电磁波的能量流密度','poynting vector'],['磁单极子存在吗','magnetic monopole'],
   ['电势如何定义','electric potential'],['洛伦兹力','lorentz force'],['矢量场的散度','divergence'],['求场的旋度','curl'],
   ['电磁学与量子场论中的规范变换','gauge transformation'],['库仑作用','coulomb'],['傅里叶变换','fourier transform'],
   ['推导真空波动方程','wave equation'],['Compton scattering','compton scattering'],['康普顿散射','compton scattering'],
   ['Hamiltonian','hamiltonian'],['拉格朗日量','lagrangian'],['什么是传播子','propagator']
  ]
  const queries=cases.map(([q,term])=>{
   const gold=books.flatMap(d=>d.pages.flatMap((p,i)=>i>=7&&p.text.toLowerCase().replace(/\s+/g,' ').includes(term)?[d.id+':'+(i+1)]:[]))
   assert.ok(gold.length,term)
   return [q,gold]
  })
  benchmark(books,queries)
 }
}finally{await vite.close()}
