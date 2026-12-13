import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const {models,intensity,sinc,jones}=await server.ssrLoadModule('/src/models.js')
 const {sampleModel}=await server.ssrLoadModule('/src/ModelPlot.jsx')
 const {relationNetwork}=await server.ssrLoadModule('/src/DerivationNetwork.jsx')
 const eps=1e-8
 const near=(value,want,tolerance=eps)=>assert.ok(Math.abs(value-want)<tolerance,[value,want])
 const defaults=m=>Object.fromEntries(m.parameters.map(p=>[p.id,p.initial]))
 const evalAt=(name,x,params={})=>models[name].evaluate(x,{...defaults(models[name]),...params})
 near(sinc(0),1)
 near(intensity(0,.5,10,2,12),1)
 near(intensity(Math.asin(.05),.5,10,2,12),sinc(Math.PI*.2)**2)
 near(intensity(Math.asin(.5/(10*6)),.5,10,2,6),0)
 near(intensity(Math.asin(.5/2),.5,10,2,1),0)
 near(intensity(.022,.55,16,0,2),Math.cos(Math.PI*16*Math.sin(.022)/.55)**2)
 near(evalAt('single_slit',1),evalAt('multi_slit',1,{n:1}))
 near(evalAt('multi_slit',1,{n:2}),evalAt('double_slit',1))
 assert.ok(evalAt('multi_slit',1,{n:6})!==evalAt('multi_slit',1,{n:1}))
 near(evalAt('wave',2.1,{t:1.1}),evalAt('wave',1,{t:0}))
 near(evalAt('superposition',.7,{delta:180}),0)
 near(evalAt('superposition',0,{delta:0}),2)
 for(const t of [0,.5,1,1.4])near(Math.hypot(...jones(t,45,0,Math.PI/2)),Math.SQRT1_2)
 for(const t of [0,.37,1,1.7]){
  const [x,y]=jones(t,65,20,Math.PI)
  near(y*Math.cos(-25*Math.PI/180)-x*Math.sin(-25*Math.PI/180),0)
  const [a,b]=jones(t,35,35,Math.PI/2)
  near(b*Math.cos(35*Math.PI/180)-a*Math.sin(35*Math.PI/180),0)
 }
 near(evalAt('polarization',0,{inc:0,axis:0,delta:0})[1],0)
 near(evalAt('square_wave',0),0)
 near(evalAt('square_wave',Math.PI/2,{n:1}),4/Math.PI)
 near(evalAt('fourier_transform',0),1)
 near(evalAt('fourier_transform',Math.PI,{a:2}),0)
 near(evalAt('wave_packet',1.3,{t:1.3}),1)
 near(evalAt('wave_packet',2.4,{t:1.4}),evalAt('wave_packet',1))
 near(evalAt('ode',0),1)
 near((evalAt('ode',1e-5)-evalAt('ode',-1e-5))/2e-5,0)
 near(evalAt('ode',.7,{g:0}),Math.cos(.7))
 near(evalAt('eigenfunction',0),0)
 near(evalAt('eigenfunction',1,{n:12}),0)
 let norm=0
 for(let i=0;i<1000;i++)norm+=evalAt('eigenfunction',(i+.5)/1000,{n:9})**2/1000
 near(norm,1)
 for(const m of Object.values(models)){
  for(const end of ['min','max','initial']){
   const input=Object.fromEntries(m.parameters.map(p=>[p.id,p[end]]))
   assert.ok(sampleModel(m,input).every(pair=>pair.every(Number.isFinite)),m.name)
  }
 }
 const plan={paths:[
  {steps:[{goal:'前提 A'},{goal:'结论'}],relations:[{start:1,end:2,kind:'推导得到'}]},
  {steps:[{goal:'前提 B'}],relations:[]}
 ],cross_relations:[{start_path:2,start:1,end_path:1,end:2,kind:'推导得到'}]}
 assert.equal(relationNetwork(plan).edges.filter(e=>e.to.id==='0:1').length,2)
 const values=Object.values(models).map(m=>[m,defaults(m)])
 const start=performance.now()
 for(let i=0;i<100;i++)for(const [m,p] of values)sampleModel(m,p)
 console.log('13 models, valid parameter endpoints, 2 graph inputs; mean ms per 513 samples '+((performance.now()-start)/1300).toFixed(3))
}finally{await server.close()}
