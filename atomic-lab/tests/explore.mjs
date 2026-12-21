import {chromium} from "playwright-core"
import assert from "node:assert/strict"
const b=await chromium.launch({channel:"msedge",timeout:15000,args:["--enable-unsafe-swiftshader"]})
try{
 const p=await b.newPage()
 const errors=[]
 p.on("pageerror",e=>errors.push(e.message))
 await p.goto(new URL("../Atomic-Lab.html",import.meta.url).href)
 await p.click("#m2")
 for(const [width,height] of [[1440,900],[1366,768],[1280,720],[1920,1080],[390,844]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(180)
   const sizes=await p.evaluate(()=>["#left","#right","#overlay","#spectrumBox","body"].map(sel=>{
     const el=document.querySelector(sel)
     return [sel,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]
   }))
   console.log(width,sizes)
   if(width>1000) for(const [,x,y] of sizes)assert.ok(x<=2&&y<=2)
   await p.locator("#probeRange").press("ArrowRight")
   await p.click("#isolate")
   await p.locator("[data-plot=spec]").click()
 }
 await p.click("#why");await p.click("#dismiss")
 await p.click("#m3");await p.click("#m1");await p.click("#derive");await p.click("#m0")
 assert.deepEqual(errors,[])
}finally{await b.close()}
