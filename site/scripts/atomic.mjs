import {preview} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try {
 const p=await browser.newPage()
 p.setDefaultTimeout(10000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(server.resolvedUrls.local[0]+'playground.html')
 await p.locator('a[href="./atomic-lab/index.html"]').click()
 const url=p.url()
 await p.locator('video').evaluate(async v=>{v.muted=true;await v.play()})
 await p.waitForFunction(()=>document.querySelector('video').currentTime>0.4)
 await p.locator('video').evaluate(v=>v.pause())
 for(const name of ['report.pdf','source.zip']){
   const file=p.waitForEvent('download')
   await p.locator('a[download][href="assets/'+name+'"]').click()
   assert.deepEqual(readFileSync(await (await file).path()),readFileSync('public/atomic-lab/assets/'+name))
 }
 await p.click('a[href="source.html"]')
 await p.selectOption('select','src/scene.ts')
 await p.locator('pre:visible').getByText(/WebGLRenderer/).count()
 assert.match(await p.innerText('pre:visible'),/WebGLRenderer/)
 await p.goto(url+'#video')
 await p.click('a[href="report.html"]')
 assert.match(await p.innerText('article:last-of-type'),/1844.98/)
 await p.goto(url)
 await p.click('.go')
 await p.click('#m1')
 await p.click('#n5')
 await p.getByText('100,000',{exact:true}).first().waitFor()
 await p.click('#teach')
 await p.click('#next')
 assert.deepEqual(errors,[])
 console.log('Playground, video, both downloads, source, report, worker and teaching passed')
} finally {
 await browser.close()
 server.httpServer.close()
}
