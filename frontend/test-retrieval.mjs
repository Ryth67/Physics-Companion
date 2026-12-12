import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try {
 const {chunksFor}=await vite.ssrLoadModule('/src/chunks.js')
 const {retrieve,prerequisites}=await vite.ssrLoadModule('/src/search.js')
 const doc={id:'a',revision:'v1',course:0,chapter:0,pages:[
  {title:'第一章 波动',text:'单缝衍射'+'光'.repeat(544)+'光程差'+'波'.repeat(200)+'单缝衍射'},
  {text:'氢原子 薛定谔',corrected:true,originalRaw:'未校对'},
  {title:'第二章 原子',text:'方程 λ=h/p 角动量'}
 ]}
 const chunks=chunksFor(doc)
 assert.ok(chunks.every(c=>c.excerpt.length<=550&&doc.pages[c.i].text.slice(c.offset,c.offset+c.excerpt.length)===c.excerpt))
 assert.equal(chunks[2].chapter,'第一章 波动')
 assert.equal(chunks[3].chapter,'第二章 原子')
 assert.equal(chunks[2].correctedText,doc.pages[1].text)
 assert.equal(chunks[2].originalPageText,'未校对')
 assert.equal(retrieve([doc],'单缝衍射',{allChunks:true}).length,2)
 assert.equal(retrieve([doc],'光程差')[0].pos,548)
 assert.equal(retrieve([doc],'薛定谔方程').filter(h=>h.adjacent!=null).length,2)
 assert.equal(retrieve([doc],'\\lambda=h/p')[0].relevance,'精确匹配')
 assert.equal(retrieve([doc],'如何推导氢原子的能级？')[0].i,1)
 assert.ok(prerequisites('推导氢原子能级').includes('库仑势'))
 assert.equal(retrieve([doc,{...doc,id:'b',pages:[{text:'氢原子'}]}],'氢原子')[0].d.id,'a')
 assert.ok(chunksFor({...doc,revision:'v2'})[0].fragmentId!==chunks[0].fragmentId)
 assert.equal(retrieve([{...doc,pages:[{text:'Contents\n1.1 Magnetic field 38'},{text:'Magnetic field'}]}],'magnetic field')[0].i,1)
 console.log('Chunk boundaries, chapter metadata, source versions, OCR corrections, formula and physics search passed')
}finally{await vite.close()}
