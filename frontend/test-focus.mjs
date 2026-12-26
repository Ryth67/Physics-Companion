import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {neighborhood,localQuestions} from './src/focus.js'

const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const {sourceFor}=await vite.ssrLoadModule('/src/contextBuilder.js')
 const {currentSource}=await vite.ssrLoadModule('/src/tutor.js')
 const {lectureAt,promptChoices}=await vite.ssrLoadModule('/src/lecture.js')
 for(const [before,selection,after,expected] of [
  ['小角近似','sin α ≈ α','故可线性化',/误差/],
  ['弦张力为 T','Tu_{xx} dx','为合力',/二阶/],
  ['傅里叶逆变换','1/(2π)','指数约定',/归一化/],
  ['频域平移','G(k)=F(k-a)','调制',/方向/],
  ['双缝干涉','I=4I_0','亮纹',/交叉项/],
  ['自发发射','hf=E_i-E_f','跃迁',/符号/],
  ['积分路径','小圆弧','极点',/绕行/],
  ['绝热端','u_x(0,t)=0','温度',/梯度/],
  ['散射','E_c','靶核',/反冲/]
 ]){
  const raw=before+selection+after
  const doc={id:'id',name:'test',course:0,chapter:0,revision:'r',pages:[{raw,text:raw}]}
  const loc={attachment:'id',revision:'r',page:0,selection:{offset:before.length,length:selection.length}}
  const lecture=lectureAt([doc],loc)
  assert.deepEqual(lecture.focusText,{before,selection,after})
  const choices=promptChoices({lecture,history:{},course:0,chapter:0,live:true})
  assert.match(choices[0],expected)
  assert.ok(choices.length<=3)
  const {fragments}=sourceFor([doc],loc,'这里呢')
  assert.deepEqual(fragments.map(f=>f.excerpt),[selection,before,after])
  assert.ok(fragments.every(f=>currentSource([doc],f)))
  doc.revision='changed'
  assert.equal(lectureAt([doc],loc),undefined)
  assert.ok(!fragments.some(f=>currentSource([doc],f)))
 }
 const raw='😀'+'前'.repeat(399)+'x'+'后'.repeat(239)+'😀'
 const focus=neighborhood(raw,{offset:401,length:1})
 assert.ok(focus.before.isWellFormed()&&focus.after.isWellFormed())
 assert.deepEqual(localQuestions(focus),[])
 console.log('Nine physics prompts, exact focus neighborhoods, stale versions and UTF-16 boundaries passed')
}finally{await vite.close()}
