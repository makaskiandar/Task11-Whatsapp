import {useState} from 'react'
import {MoreVertical} from 'lucide-react'
export default function Menu({items}){
  const [open,set]=useState(false)
  return <div className="relative">
    <button className="ib" aria-label="Menu" onClick={()=>set(!open)}><MoreVertical size={20}/></button>
    {open&&<><div className="fixed inset-0 z-10" onClick={()=>set(false)}/>
      <div className="absolute right-0 z-20 w-44 py-2 rounded-lg shadow-lg bg-[var(--bg)] border border-[var(--bd)]">
        {items.map(([label,fn])=><button key={label} onClick={()=>{set(false);fn()}} className="block w-full text-left px-4 py-2 text-sm hover:bg-[var(--hover)]">{label}</button>)}
      </div></>}
  </div>
}
