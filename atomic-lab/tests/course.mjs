
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
 const real=requestAnimationFrame
 let time=performance.now()
 window.requestAnimationFrame=fn=>real.call(window,ts=>{if(fn.name==='loop'||window.fast)time+=1000;fn(window.fast?time:ts)})
 })
 await p.goto(new URL('../Atomic-Lab.html?course=1',import.meta.url).href)
 await p.locator('#teach').evaluate(b=>b.click())
 await p.locator('#pause').evaluate(b=>b.click())
 assert.equal(await p.innerText('#pause'),'播放')
 await p.selectOption('#reading','study')
 assert.equal(await p.innerText('#advance'),'逐幕')
 await p.keyboard.press('c')
 assert.equal(await p.isVisible('#caption'),false)
 await p.selectOption('#reading','show')
 for(const [t,id] of [[24,'0-2'],[210,'3-0'],[540,'7-0'],[0,'0-0']]){
   await p.locator('#seek').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t)
   assert.equal(await p.getAttribute('#lab','data-step'),id)
 }
 for(let j=0;j<8;j++){
 await p.selectOption('#chapter',String(j),{force:true})
 assert.equal(await p.getAttribute('#lab','data-step'),j+'-0')
 }
 await p.selectOption('#chapter','0')
 await p.selectOption('#rate','2×')
 await p.evaluate(()=>window.fast=true)
 await p.keyboard.press('r')
 await p.waitForFunction(()=>document.querySelector('#lab').dataset.step==='7-3'&&document.querySelector('#pause').textContent==='播放',null,{timeout:90000})
 console.log('virtual clock OK',await p.innerText('#stamp'),errors)
 assert.deepEqual(errors,[])
}finally{await b.close()}

