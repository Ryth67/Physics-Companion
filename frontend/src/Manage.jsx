import React,{useEffect,useRef} from 'react'

export function SortMenu({value,onChange,label}){
 return <select value={value} aria-label={label} onChange={e=>onChange(e.target.value)}>
  <option value="frequent">最常使用</option><option value="recent">最近使用</option>
  <option value="added">最近添加</option><option value="name">名称排序</option>
 </select>
}

export function ConfirmRemoval({title,names,detail,confirmLabel='确认删除',onClose,onConfirm,busy}){
 const modal=useRef(null)
 const cancel=useRef(null)
 useEffect(()=>{
  const previous=document.activeElement
  const dialog=modal.current
  if(typeof dialog.showModal==='function')dialog.showModal()
  else dialog.setAttribute('open','')
  cancel.current?.focus()
  return ()=>{if(dialog.open&&typeof dialog.close==='function')dialog.close();previous?.focus?.()}
 },[])
 return <dialog className="removeDialog" ref={modal} aria-label={title} onCancel={e=>{e.preventDefault();if(!busy)onClose()}}>
  <h3>{title}</h3>
  {!!names.length&&<ul>{names.map((name,i)=><li key={i}>{name}</li>)}</ul>}
  <p>{detail}</p>
  <div className="row">
   <button ref={cancel} disabled={busy} onClick={onClose}>取消</button>
   <button className="confirmRemoval" disabled={busy} onClick={onConfirm}>{confirmLabel}</button>
  </div>
 </dialog>
}
