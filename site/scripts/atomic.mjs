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
 assert.equal(await p.locator('video').count(),3)
 for(const video of await p.locator('video').all()){
   await video.evaluate(async v=>{v.muted=true;await v.play()})
   await p.waitForFunction(v=>v.currentTime>0.4,await video.elementHandle())
   await video.evaluate(v=>v.pause())
 }
 for(const name of ['report.pdf','source.zip','Atomic-Lab-0.3.0.zip']){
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
 assert.match(await p.innerText('section:nth-of-type(3)'),/1845 keV/)
 await p.goto(url)
 await p.click('.go')
 await p.click('#m1')
 await p.click('#n5')
 await p.getByText('100,000',{exact:true}).first().waitFor()
 await p.click('#fullLesson')
 await p.selectOption('.apHead select','375')
 await p.waitForFunction(()=>document.querySelector('.apBar input').valueAsNumber>375.3)
 await p.goto(new URL('experiment.html?course=1',url).href)
 await p.click('#teach')
 await p.click('#next')
 assert.deepEqual(errors,[])
 console.log('Playground, video, all downloads, source, report, worker and teaching passed')
} finally {
 await browser.close()
 server.httpServer.close()
}
