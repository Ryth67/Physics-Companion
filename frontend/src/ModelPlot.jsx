import React,{useEffect,useMemo,useState} from 'react'
import {Rich} from './Rich'
import {models} from './models'
export {intensity,squareWave} from './models'

export function sampleModel(model,values,count=512){
 const [start,end]=model.domain??model.x.domain
 return Array.from({length:count+1},(_,i)=>{
  const t=start+(end-start)*i/count
  const value=model.evaluate(t,values)
  return model.parametric?value:[t,value]
 })
}

function Plot({model}){
 const [values,Values]=useState(()=>Object.fromEntries(model.parameters.map(p=>[p.id,p.initial])))
 const [playing,Play]=useState(false)
 const time=model.parameters.find(parameter=>parameter.id==='t')
 useEffect(()=>{
  if(!playing||!time)return
  const id=setInterval(()=>{
   Values(old=>{
    const next=old.t+time.step
    return {...old,t:next>time.max?time.min:Number(next.toFixed(4))}
   })
  },25)
  return ()=>clearInterval(id)
 },[playing,time])
 const points=useMemo(()=>sampleModel(model,values),[model,values])
 const [left,right]=model.x.domain,[bottom,top]=model.y.domain
 const width=model.parametric?210:510
 const plotX=x=>46+width*(x-left)/(right-left)
 const plotY=y=>224-200*(y-bottom)/(top-bottom)
 const line=points.map(([x,y])=>plotX(x).toFixed(2)+','+plotY(y).toFixed(2)).join(' ')
 const zeroX=plotX(Math.min(right,Math.max(left,0)))
 const zeroY=plotY(Math.min(top,Math.max(bottom,0)))
 return <>
  <h4>{model.name}</h4>
  <Rich>{'$$\n'+model.formula+'\n$$'}</Rich>
  <p className="note">{model.assumptions} {model.initial} {model.method}。{values.n&&model===models.eigenfunction?' Eₙ/E₁ = '+values.n**2+'。':''}</p>
  <svg viewBox={'0 0 '+(width+95)+' 268'} role="img" aria-label={model.name+' · '+model.x.label+'、'+model.y.label}>
   <path d={'M46 24V224H'+(46+width)+' M46 '+zeroY+'H'+(46+width)+' M'+zeroX+' 24V224'} fill="none" stroke="currentColor" opacity=".28"/>
   <text x="3" y="16" fill="currentColor">{model.y.label}</text>
   <text x="46" y="245" fill="currentColor">{Number(left.toFixed(2))}</text>
   <text x={34+width} y="245" fill="currentColor">{Number(right.toFixed(2))}</text>
   <text x={width/2} y="264" fill="currentColor">{model.x.label}</text>
   <polyline points={line} fill="none" stroke="var(--blue)" strokeWidth="2"/>
  </svg>
  {model.parameters.map(p=><label key={p.id}>{p.label} · {values[p.id]}
   <input type="range" min={p.min} max={p.max} step={p.step} value={values[p.id]} onChange={e=>{
    const value=+e.target.value
    Values(old=>({...old,[p.id]:value}))
   }}/></label>)}
  <div className="row">
   {time&&<button aria-pressed={playing} onClick={()=>Play(v=>!v)}>{playing?'暂停':'播放传播'}</button>}
   <button onClick={()=>{Play(false);Values(Object.fromEntries(model.parameters.map(p=>[p.id,p.initial])))}}>恢复初值</button>
  </div>
 </>
}
export function ModelPlot({model}){
 const [open,Open]=useState(false)
 if(!Object.hasOwn(models,model))return null
 return <details className="modelPlot" onToggle={e=>Open(e.currentTarget.open)}><summary>动态模型 · {models[model].name}</summary>
  {open&&<Plot key={model} model={models[model]}/>}</details>
}
