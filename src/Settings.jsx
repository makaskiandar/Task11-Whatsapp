import {useState} from 'react'
import {ArrowLeft,Pencil,Check,LogOut} from 'lucide-react'
import {db,D,upload,Permission as P,Role} from './api'
import {Avatar} from './ui'
export default function Settings({me,theme,setTheme,close,onLogout}){
  const [name,setName]=useState(me.name), [edit,setEdit]=useState(false)
  const save=data=>db.updateRow({databaseId:D,tableId:'users',rowId:me.$id,data}).catch(e=>alert(e.message))
  async function photo(e){
    const f=e.target.files[0]; if(!f)return
    try{await save({avatar:await upload(f,[P.read(Role.users())])})}catch(x){alert(x.message)}
  }
  return <>
    <header className="flex items-center gap-3 p-3"><button className="ib" onClick={close} aria-label="Back"><ArrowLeft/></button><b className="text-xl">Settings</b></header>
    <div className="flex-1 overflow-y-auto px-5 space-y-6">
      <label className="relative block w-fit mx-auto cursor-pointer"><Avatar user={me} size={140}/>
        <span className="absolute bottom-1 right-1 bg-[#00a884] text-white rounded-full p-2"><Pencil size={16}/></span><input type="file" accept="image/*" hidden onChange={photo}/></label>
      <div><p className="text-sm text-[#00a884]">Your name</p>
        <div className="flex items-center gap-2 border-b border-[var(--bd)]">
          <input value={name} maxLength={64} readOnly={!edit} onChange={e=>setName(e.target.value)} className="flex-1 bg-transparent py-2 outline-none"/>
          <button className="ib" aria-label="Edit name" onClick={()=>{if(edit&&name.trim())save({name:name.trim()});setEdit(!edit)}}>{edit?<Check size={18}/>:<Pencil size={18}/>}</button></div>
        <p className="text-sm text-[var(--sub)] mt-2">{me.phone}</p></div>
      <div><p className="text-sm text-[#00a884] mb-2">Theme</p>
        {['light','dark'].map(t=><label key={t} className="flex gap-3 py-2 capitalize"><input type="radio" checked={theme===t} onChange={()=>setTheme(t)}/>{t}</label>)}</div>
      <button onClick={onLogout} className="flex gap-3 text-red-500 py-2"><LogOut size={20}/>Log out</button>
    </div></>
}
