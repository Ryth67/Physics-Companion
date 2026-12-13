const storageKey='pc-usage'
const revision=1
const day=86400000
const weights={open:1,search:2,cite:3,turn:2}

export function readUsage(){
 try{
  const data=JSON.parse(window.localStorage.getItem(storageKey))
  if(validateUsage(data))return data
 }catch{}
 return {version:revision,documents:{},conversations:{}}
}
function persist(data){
 try{window.localStorage.setItem(storageKey,JSON.stringify(data));return true}catch{return false}
}
export function savedSort(kind){
 const mode=readUsage().sort?.[kind]
 return ['recent','added','name','frequent'].includes(mode)?mode:'frequent'
}
export function saveSort(kind,mode){
 const data=readUsage()
 data.sort={...data.sort,[kind]:mode}
 persist(data)
}
export function useEvent(kind,id,event,added=0,now=Date.now()){
 const data=readUsage()
 const stats=data[kind][id]??{added:added||now,recent:0,events:{}}
 if(event==='added'){
  if(data[kind][id])return data
 }else if(weights[event]){
  const old=stats.events[event]??{count:0,weight:0,time:now}
  // Exponential decay preserves repeated use while an isolated click fades.
  const weight=old.weight*2**(-Math.max(0,now-old.time)/(30*day))+1
  stats.events[event]={count:old.count+1,weight,time:now}
  stats.recent=now
 }
 data[kind][id]=stats
 persist(data)
 return data
}
export function clearUsage(kind,ids){
 const data=readUsage()
 ids.forEach(id=>delete data[kind][id])
 persist(data)
 return data
}
function score(stats,now){
 if(!stats)return 0
 return Object.entries(stats.events).reduce((sum,[event,record])=>
  sum+(weights[event]||0)*record.weight*2**(-Math.max(0,now-record.time)/(30*day)),0)
}
export function sorted(items,stats,mode='frequent',now=Date.now()){
 function name(a,b){return a.name.localeCompare(b.name,'zh-CN',{numeric:true})||a.id.localeCompare(b.id)}
 function added(a){return stats[a.id]?.added??a.added??0}
 function recent(a){return stats[a.id]?.recent??0}
 return [...items].sort((a,b)=>{
  if(mode==='name')return name(a,b)
  if(mode==='added')return added(b)-added(a)||name(a,b)
  if(mode==='recent')return recent(b)-recent(a)||added(b)-added(a)||name(a,b)
  return score(stats[b.id],now)-score(stats[a.id],now)||recent(b)-recent(a)||added(b)-added(a)||name(a,b)
 })
}
export function validateUsage(data){
 return data?.version===revision&&['documents','conversations'].every(k=>
  data[k]&&typeof data[k]==='object'&&!Array.isArray(data[k])&&Object.values(data[k]).every(stat=>
   Number.isFinite(stat?.added)&&Number.isFinite(stat?.recent)&&stat.events&&typeof stat.events==='object'&&
   Object.values(stat.events).every(e=>Number.isFinite(e?.count)&&Number.isFinite(e?.weight)&&Number.isFinite(e?.time))))
}
