import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {course,total,narration,equation,timecode,notes} from '../src/guide.ts'
import katex from 'katex'
const html=readFileSync('Atomic-Lab.html','utf8')
for(const label of ['自主学习','课堂演示','字幕关','逐幕','连续','从头播放'])assert.ok(html.includes(label),label)
assert.ok(!/\b(?:src|href)="\.\/assets\//.test(html))
let log='# Atomic Lab · 课堂讲稿 · '+timecode(total)+'\n\n时间为播放位置。自学模式在每幕结束时暂停。\n'
for(const [g,s] of course.entries()){
  if(!s.k)log+='\n## '+s.title+'\n\n自学提示　'+notes[s.j]+'\n'
  log+='\n### '+timecode(s.start)+'　'+s.heading+'\n'
  assert.ok(html.includes(s.heading),s.heading)
  let last,expr=''
  for(let f=0;f<s.duration*10;f++){
    const t=f/10, caption=narration(g,t), tex=equation(g,t/s.duration)
    if(last!==caption){
      assert.ok(html.includes(caption),caption)
      log+='\n'+timecode(s.start+t)+'　'+(caption||'（留白，观察金色轨迹）')+'\n'
      last=caption
    }
    if(expr!==tex){
      katex.renderToString(tex,{throwOnError:true})
      log+='\n$$'+tex+'$$\n'
      expr=tex
    }
  }
}
if(process.argv.includes('--write'))writeFileSync('docs/LESSONS.md',log)
else assert.equal(readFileSync('docs/LESSONS.md','utf8'),log)
console.log('Checked offline HTML, captions and formulas across',course.length,'scenes')
