import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'

const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const {classify,validClassification,refineClassification}=await vite.ssrLoadModule('/src/classification.js')
 const {chunksFor}=await vite.ssrLoadModule('/src/chunks.js')
 const {retrieve}=await vite.ssrLoadModule('/src/search.js')
 const optics='第一章 光的衍射\n用相干光照射光栅，观察干涉条纹与夫琅禾费衍射。改变入射光偏振，通过波片分析光程变化。使用惠更斯原理说明相位条件，并对比不同实验装置的结果。'
 const math='第二章 傅立叶变换\n通过正交函数和分离变量处理边值问题，分析积分变换后信号的频域与频谱，比较贝塞尔本征函数和格林函数的数学性质。'
 const atomic='第一章 原子结构\n氢原子和里德伯谱线描述原子光谱。玻尔模型解释跃迁，精细结构包含自旋轨道耦合，外场产生塞曼和斯塔克效应。'
 const doc=(lines,name='notes.pdf')=>({id:'test',revision:'v1',name,course:0,chapter:0,type:'教师讲义',pages:lines.map(text=>({text,raw:text}))})
 for(const [primary,body] of [['光学',optics],['数学物理方法',math],['原子物理',atomic]]){
  const result=classify(doc([body,body],'其他领域量子力学.pdf'))
  assert.equal(result.primary,primary)
  assert(validClassification(result))
 }
 const mixed=doc([optics,math,optics,math])
 const classified=classify(mixed)
 assert(classified.fields.includes('光学')&&classified.fields.includes('数学物理方法'))
 assert.equal(classified.headings[1].page,2)
 const scan=classify({...mixed,pages:[{raw:'',status:'scan',ocrCandidate:true}]})
 assert.equal(scan.ocrRemaining,1)
 assert.equal(scan.status,'pending')
 assert.equal(classify(doc(['傅里叶变换'],'光学 干涉 衍射 偏振 光栅 波片.pdf')).primary,'其他')
 const reclassified={...mixed,classification:{...classified,primary:'光学',chapter:'人工章节',status:'manual',method:'manual'}}
 assert.deepEqual(chunksFor(reclassified).map(c=>c.fragmentId),chunksFor(mixed).map(c=>c.fragmentId))
 assert.equal(chunksFor(reclassified)[0].chapter,'人工章节')
 assert(retrieve([reclassified],'数学物理方法').length>0)
 const originalFetch=globalThis.fetch
 let payload
 try{
  globalThis.fetch=async (_,options)=>{
   payload=JSON.parse(options.body)
   return {ok:true,json:async()=>({primary:'量子力学',fields:['量子力学'],confidence:'high'})}
  }
  const {bindService}=await vite.ssrLoadModule('/src/access.js')
  globalThis.window={location:{protocol:'http:'},localStorage:{getItem:()=> 'demo'}}
  bindService({configured:true,destination:'demo'})
  const result=await refineClassification(mixed,classified)
  assert.deepEqual(result.status,'pending')
  assert(payload.excerpts.length<=12&&payload.excerpts.every(excerpt=>excerpt.length<=420))
 }finally{globalThis.fetch=originalFetch}
 console.log('Classification evidence, mixed fields, weak evidence, OCR candidates, index, stable citations and AI disagreement passed')
 if(process.argv.length>2){
  const {DOMMatrix,Path2D,ImageData,createCanvas}=await import('@napi-rs/canvas')
  Object.assign(globalThis,{DOMMatrix,Path2D,ImageData,document:{createElement:()=>createCanvas(1,1)}})
  const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs')
  const {parsePages}=await vite.ssrLoadModule('/src/documents.js')
  for(const path of process.argv.slice(2)){
   if(path.endsWith('.json')){
    const doc=JSON.parse(await readFile(path,'utf8'))
    const result=classify(doc)
    console.log(path,doc.pages.length,result.primary,result.fields,result.confidence)
    continue
   }
   const pdf=await getDocument({data:new Uint8Array(await readFile(path)),cMapUrl:'./node_modules/pdfjs-dist/cmaps/',cMapPacked:true,
    standardFontDataUrl:'./node_modules/pdfjs-dist/standard_fonts/'}).promise
   try{
    const pages=await parsePages(pdf)
    const result=classify({name:'unnamed.pdf',pages})
    console.log(path, pages.length, result.primary, result.fields, result.confidence, 'OCR pages',result.ocrRemaining)
   }finally{await pdf.destroy()}
  }
 }
}finally{await vite.close()}
